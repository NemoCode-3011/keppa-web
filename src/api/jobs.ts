import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { startPayment } from "../lib/pi";
import { delay } from "./mocks";
import { addEvent, currentUser, db, named, proposalCount, save, type DbContract } from "./mock/db";
import { formatPi } from "../lib/format";
import type { Dashboard, JobSummary, MyProposal, Role, WaitingItem } from "../types/models";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// ---- mock mode: Home, worked out from the demo records for whoever is signed in
const sumAmounts = (stages: JobStage[], statuses: StageStatus[]) =>
  (stages.filter((s) => statuses.includes(s.status)).reduce((n, s) => n + Math.round(Number(s.amount) * 100), 0) / 100).toFixed(7);
const HELD: StageStatus[] = ["in_progress", "delivered", "flagged", "refund_requested"];
const currentStage = (c: DbContract) => c.stages.find((s) => s.status !== "paid" && s.status !== "refunded");

function summary(c: DbContract, me: string): JobSummary {
  const client = c.client === me;
  return {
    id: c.id, title: c.title, total: sumAmounts(c.stages, ["upcoming", "awaiting_payment", ...HELD, "paid"]),
    role: client ? "client" : "freelancer", otherPerson: named(client ? c.freelancer : c.client),
    stagesPaid: c.stages.filter((s) => s.status === "paid").length,
    stagesWaiting: c.stages.filter((s) => s.status === "delivered").length,
    stagesTotal: c.stages.length,
  };
}

function mockDashboard(): Dashboard {
  const data = db();
  const me = currentUser() ?? "";
  const user = data.users[me];
  const type = user?.type ?? "freelancer";
  const mine = data.contracts.filter((c) => (type === "client" ? c.client === me : c.freelancer === me) && c.status !== "cancelled");

  const waitingOnYou: WaitingItem[] = [];
  for (const c of mine) {
    const s = currentStage(c);
    if (!s) continue;
    const action =
      type === "client"
        ? s.status === "awaiting_payment" ? "fund" : s.status === "delivered" ? "check" : null
        : s.status === "in_progress" || s.status === "flagged" ? "send" : null;
    if (!action) continue;
    waitingOnYou.push({
      jobId: c.id, stageNumber: s.number, action, jobTitle: c.title, stageTitle: s.title,
      otherPerson: named(type === "client" ? c.freelancer : c.client), amount: s.amount,
      startedAt: s.deliveredAt ?? new Date().toISOString(), dueAt: action === "check" ? s.releaseAt ?? s.dueAt : s.dueAt,
    });
  }

  const proposalStatus: Record<string, MyProposal["status"]> = { pending: "sent", offered: "offer", hired: "hired", declined: "declined", closed: "closed" };
  const jobTitle = (id: string) => data.posts.find((p) => p.id === id)?.title ?? "";

  return {
    type,
    passport: {
      view: type, count: type === "client" ? user?.clientPaidJobs ?? 0 : user?.jobsPaid ?? 0,
      onTimeRate: user?.onTimeRate ?? 0, trustCount: user?.vouches.length ?? 0, verified: user?.verified ?? false,
    },
    held: (mine.reduce((n, c) => n + Math.round(Number(sumAmounts(c.stages, HELD)) * 100), 0) / 100).toFixed(7),
    waitingOnYou,
    active: mine.filter((c) => c.status === "active").map((c) => summary(c, me)),
    proposals:
      type === "freelancer"
        ? data.proposals
            .filter((p) => p.freelancer === me && p.status !== "hired")
            .map((p) => ({ id: p.id, jobId: p.jobId, jobTitle: jobTitle(p.jobId), total: p.total, status: proposalStatus[p.status] }))
        : [],
    posts:
      type === "client"
        ? data.posts
            .filter((p) => p.client === me && p.status === "open")
            .map((p) => ({ id: p.id, title: p.title, budget: p.budget, postedAt: p.postedAt, proposals: proposalCount(p.id) }))
        : [],
  };
}
// ---- end of mock mode

async function getDashboard(): Promise<Dashboard> {
  if (useMocks) {
    await delay();
    return mockDashboard();
  }
  return api<Dashboard>("/me/dashboard");
}

// Home for the signed-in account
export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboard,
    refetchInterval: useMocks ? 5000 : 60_000, // keep the countdowns and statuses fresh
  });
}

// ---------------------------------------------------------------
// One job: the job page, and every action on it
// ---------------------------------------------------------------

// awaiting_payment: agreed, but the client hasn't funded it yet, so work shouldn't start
// flagged: the client paused the payment. refund_requested: they've asked for the money back.
export type StageStatus =
  | "upcoming"
  | "awaiting_payment"
  | "in_progress"
  | "delivered"
  | "paid"
  | "flagged"
  | "refund_requested"
  | "refunded";
export type JobAction =
  | "fund"
  | "deliver" // also used to send a fixed version after a pause
  | "approve"
  | "flag" // pause the payment
  | "release" // the client lets a paused payment go to the freelancer
  | "request_refund"
  | "accept_refund"
  | "decline_refund" // hands it to Keppa to review
  | "nudge"
  | "cancel"
  | "vouch";

export interface JobStage {
  id: string; // the milestone's own id, sent with its Pi payment
  number: number;
  title: string;
  amount: string; // 7-decimal string, what the freelancer gets
  fee: string; // Keppa's fee on top, paid by the client when funding
  dueAt: string;
  status: StageStatus;
  deliverables?: string; // what was agreed for this payment, from the accepted offer
  note?: string; // what the freelancer said they delivered
  holdReason?: string; // the client's words when they paused it
  reviewAt?: string; // when Keppa steps in if the two haven't sorted it out
  inReview?: boolean; // the freelancer declined a refund, so Keppa is looking at it
  deliveredAt?: string;
  releaseAt?: string; // when it pays out by itself if the client doesn't reply
  paidAt?: string;
}

export interface JobDetail {
  id: string;
  title: string;
  role: Role; // which side the signed-in person is on
  otherPerson: string;
  status: "awaiting_payment" | "active" | "done" | "cancelled";
  total: string;
  paidOut: string;
  held: string;
  stages: JobStage[];
  // The backend decides what this person can do right now. The screen only shows those buttons.
  allowedActions: JobAction[];
}

// ---- mock mode: contracts from the demo records, seen from whichever side is signed in
const days = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

function toDetail(c: DbContract, me: string): JobDetail {
  const role: Role = c.client === me ? "client" : "freelancer";
  return withActions({
    id: c.id, title: c.title, role, otherPerson: named(role === "client" ? c.freelancer : c.client),
    status: c.status === "done" ? "done" : c.status === "cancelled" ? "cancelled" : "active",
    total: sumAmounts(c.stages, ["upcoming", "awaiting_payment", ...HELD, "paid"]),
    paidOut: sumAmounts(c.stages, ["paid"]), held: sumAmounts(c.stages, HELD),
    stages: structuredClone(c.stages), allowedActions: [],
  }, c.reviewed);
}

// Work out the buttons the same way the backend should, so mock mode behaves like the real thing
function withActions(job: JobDetail, reviewed: boolean): JobDetail {
  const current = job.stages.find((s) => s.status !== "paid" && s.status !== "refunded");
  const actions: JobAction[] = [];
  if (job.role === "freelancer") {
    if (current?.status === "in_progress") actions.push("deliver");
    if (current?.status === "awaiting_payment") actions.push("nudge");
    if (current?.status === "flagged") actions.push("deliver", "accept_refund");
    if (current?.status === "refund_requested" && !current.inReview) actions.push("accept_refund", "decline_refund");
    if (current?.status === "delivered") actions.push("nudge");
    if (job.stages.every((s) => s.status !== "paid")) actions.push("cancel");
  } else if (current?.status === "awaiting_payment") {
    actions.push("fund");
  } else if (current?.status === "flagged") {
    actions.push("release", "request_refund");
  } else if (current?.status === "refund_requested") {
    actions.push("release");
  } else if (current?.status === "delivered") {
    actions.push("approve", "flag");
  } else if (job.status === "done" && !reviewed) {
    actions.push("vouch");
  }
  return { ...job, allowedActions: actions };
}

// After a milestone closes (paid or refunded), the next one waits for the client to fund it
function moveOn(c: DbContract) {
  const next = c.stages.find((s) => s.status === "upcoming");
  if (next) next.status = "awaiting_payment";
  else if (c.stages.every((s) => s.status === "paid" || s.status === "refunded")) c.status = "done";
}

async function mockAction(jobId: string, stageNumber: number, action: JobAction, note?: string) {
  await delay(600);
  const c = db().contracts.find((x) => x.id === jobId);
  if (!c) throw new Error("not_found");
  const members: [string, string] = [c.client, c.freelancer];
  const link = { kind: "contract" as const, id: c.id };
  const say = (text: string, kind: "fund" | "pay" | "pause" | "refund") => addEvent(members, c.title, link, text, kind);

  if (action === "vouch") c.reviewed = true;
  if (action === "cancel") c.status = "cancelled";
  const stage = c.stages.find((s) => s.number === stageNumber);
  if (stage) {
    const amount = `${formatPi(stage.amount)} Pi`;
    if (action === "fund") {
      stage.status = "in_progress";
      say(`Milestone ${stage.number} funded · ${amount}`, "fund");
    }
    if (action === "deliver") Object.assign(stage, { status: "delivered", note, deliveredAt: days(0), releaseAt: days(3), holdReason: undefined });
    if (action === "approve" || action === "release") {
      Object.assign(stage, { status: "paid", paidAt: days(0) });
      say(`${named(c.client)} paid ${named(c.freelancer)} ${amount} for milestone ${stage.number}`, "pay");
      moveOn(c);
    }
    if (action === "flag") {
      Object.assign(stage, { status: "flagged", holdReason: note, reviewAt: days(7) });
      say(`${named(c.client)} paused milestone ${stage.number}`, "pause");
    }
    if (action === "request_refund") stage.status = "refund_requested";
    if (action === "decline_refund") stage.inReview = true;
    if (action === "accept_refund") {
      stage.status = "refunded";
      say(`${amount} refunded to ${named(c.client)}`, "refund");
      moveOn(c);
    }
  }
  save();
}
// ---- end of mock mode

async function getJob(id: string): Promise<JobDetail> {
  if (useMocks) {
    await delay();
    const c = db().contracts.find((x) => x.id === id);
    if (!c) throw new Error("not_found");
    return toDetail(c, currentUser() ?? "");
  }
  return api<JobDetail>(`/jobs/${id}`);
}

export function useJob(id: string) {
  return useQuery({ queryKey: ["job", id], queryFn: () => getJob(id), enabled: Boolean(id), refetchInterval: useMocks ? 3000 : 30_000 });
}

type ActionInput = { stage: number; action: JobAction; note?: string };

// One mutation for every button on the job page. After it, the job and dashboard refresh.
export function useJobAction(jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ stage, action, note }: ActionInput) => {
      if (useMocks) return mockAction(jobId, stage, action, note);
      // Job-wide actions go to /jobs/:id/..., the rest to one part of the job
      const jobWide = action === "nudge" || action === "cancel" || action === "vouch";
      const path = jobWide ? `/jobs/${jobId}/${action}` : `/jobs/${jobId}/stages/${stage}/${action}`;
      return api(path, { method: "POST", body: note ? { note } : {} });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job", jobId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
// ---------------------------------------------------------------
// Funding a milestone: the client's Pi payment for one milestone
// ---------------------------------------------------------------

export type PayStep = "idle" | "waiting" | "confirming" | "done";

// The full Pi payment as one promise:
// Pi's sheet opens → our backend approves it → the person confirms → our backend completes it.
// Pi may call the approval step more than once, so the backend must treat repeats as fine.
export function fundMilestone(job: JobDetail, stage: JobStage, onStep: (step: PayStep) => void): Promise<void> {
  const amount = (Math.round((Number(stage.amount) + Number(stage.fee)) * 1e7) / 1e7).toFixed(7);
  return new Promise((resolve, reject) => {
    onStep("waiting");
    startPayment(
      { amount, memo: `Keppa: ${job.title}, milestone ${stage.number}`, metadata: { milestoneId: stage.id } },
      {
        onReadyForServerApproval: (paymentId) => {
          if (useMocks) return;
          api("/payments/approve", { method: "POST", body: { paymentId, milestoneId: stage.id } }).catch(reject);
        },
        onReadyForServerCompletion: (paymentId, txid) => {
          onStep("confirming");
          const finish = () => {
            onStep("done");
            resolve();
          };
          if (useMocks) {
            mockAction(job.id, stage.number, "fund").then(finish, reject);
            return;
          }
          // If this fails, the money may already have moved, so the screen must not suggest paying again
          api("/payments/complete", { method: "POST", body: { paymentId, txid } }).then(finish, (err) =>
            reject(Object.assign(err, { afterSigning: true })),
          );
        },
        onCancel: () => reject(Object.assign(new Error("Payment cancelled. Nothing was taken."), { cancelled: true })),
        onError: (err) => reject(err),
      },
    ).catch(reject);
  });
}
