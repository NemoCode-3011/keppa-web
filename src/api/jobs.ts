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
const HELD: StageStatus[] = ["in_progress", "delivered", "changes_requested", "flagged", "refund_requested"];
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
        : s.status === "in_progress" || s.status === "flagged" || s.status === "changes_requested" ? "send" : null;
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
      onTimeRate: user?.onTimeRate ?? 0, trustCount: user?.reviews.length ?? 0, verified: user?.verified ?? false,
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
// changes_requested: the client wants something fixed. The 3-day timer stops until the fixed version comes in.
// flagged: someone raised a dispute. Shown as "In dispute"; Keppa reviews it after 7 days.
// refund_requested: inside a dispute, the client has asked for the money back.
export type StageStatus =
  | "upcoming"
  | "awaiting_payment"
  | "in_progress"
  | "delivered"
  | "changes_requested"
  | "paid"
  | "flagged"
  | "refund_requested"
  | "refunded";
export type JobAction =
  | "fund"
  | "deliver" // also used to send a fixed version
  | "approve"
  | "request_changes" // the normal back-and-forth: stops the timer, no Keppa involved
  | "dispute" // the serious one: either side, Keppa reviews after 7 days
  | "release" // the client lets a disputed payment go to the freelancer
  | "request_refund"
  | "accept_refund"
  | "decline_refund" // hands it to Keppa to review
  | "nudge"
  | "cancel"
  | "review";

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
  link?: string; // where the work is (Drive, Figma…), sent with the delivery. Keppa uses it in a dispute.
  changeRequest?: string; // what the client asked to be changed
  changeRound?: number; // how many times changes were asked for on this milestone
  holdReason?: string; // the dispute details, in the words of whoever raised it
  disputeReason?: DisputeReason;
  disputedBy?: Role;
  reviewAt?: string; // when Keppa steps in if the two haven't sorted it out
  inReview?: boolean; // the freelancer declined a refund, so Keppa is looking at it
  deliveredAt?: string;
  releaseAt?: string; // when it pays out by itself if the client doesn't reply
  paidAt?: string;
}

export const DISPUTE_REASONS = {
  not_sent: "Work wasn't sent",
  not_agreed: "Not what we agreed",
  no_reply: "They stopped replying",
  other: "Something else",
} as const;
export type DisputeReason = keyof typeof DISPUTE_REASONS;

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

export function toDetail(c: DbContract, me: string): JobDetail {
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
    if (current?.status === "changes_requested") actions.push("deliver", "dispute");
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
    actions.push("approve", "request_changes", "dispute");
  } else if (current?.status === "changes_requested") {
    actions.push("approve", "dispute"); // the client can still approve without waiting for changes
  } else if (job.status === "done" && !reviewed) {
    actions.push("review");
  }
  return { ...job, allowedActions: actions };
}

// After a milestone closes (paid or refunded), the next one waits for the client to fund it
function moveOn(c: DbContract) {
  const next = c.stages.find((s) => s.status === "upcoming");
  if (next) next.status = "awaiting_payment";
  else if (c.stages.every((s) => s.status === "paid" || s.status === "refunded")) c.status = "done";
}

type ActionBody = { note?: string; link?: string; reason?: DisputeReason };

export async function mockAction(jobId: string, stageNumber: number, action: JobAction, body: ActionBody = {}) {
  const { note, link, reason } = body;
  await delay(600);
  const c = db().contracts.find((x) => x.id === jobId);
  const me = currentUser() ?? "";
  if (!c || (c.client !== me && c.freelancer !== me)) throw new Error("not_found");
  // Only the buttons this person is shown can be used, the same rule the backend enforces.
  // Funding is checked by the payment itself, so it skips this.
  if (action !== "fund" && !toDetail(c, me).allowedActions.includes(action)) throw new Error("That can't be done right now.");
  const members: [string, string] = [c.client, c.freelancer];
  const chat = { kind: "contract" as const, id: c.id };
  const say = (text: string, kind: "fund" | "pay" | "pause" | "refund") => addEvent(members, c.title, chat, text, kind);

  if (action === "review" && note) {
    c.reviewed = true;
    const data = db();
    data.users[c.freelancer]?.reviews.unshift({ from: named(c.client), jobsPaid: data.users[c.client]?.clientPaidJobs ?? 0, text: note });
  }
  if (action === "cancel") c.status = "cancelled";
  const stage = c.stages.find((s) => s.number === stageNumber);
  if (stage) {
    const amount = `${formatPi(stage.amount)} Pi`;
    if (action === "fund") {
      stage.status = "in_progress";
      say(`Milestone ${stage.number} funded · ${amount}`, "fund");
    }
    if (action === "deliver") {
      // A new version ends any change request or dispute, and the client gets a fresh 3 days
      Object.assign(stage, {
        status: "delivered", note, link, deliveredAt: days(0), releaseAt: days(3),
        holdReason: undefined, disputeReason: undefined, disputedBy: undefined, reviewAt: undefined, inReview: undefined,
      });
    }
    if (action === "request_changes") {
      Object.assign(stage, { status: "changes_requested", changeRequest: note, changeRound: (stage.changeRound ?? 0) + 1, releaseAt: undefined });
      say(`${named(c.client)} asked for changes on milestone ${stage.number}`, "pause");
    }
    if (action === "approve" || action === "release") {
      Object.assign(stage, { status: "paid", paidAt: days(0) });
      say(`${named(c.client)} paid ${named(c.freelancer)} ${amount} for milestone ${stage.number}`, "pay");
      moveOn(c);
    }
    if (action === "dispute") {
      const by: Role = currentUser() === c.freelancer ? "freelancer" : "client";
      Object.assign(stage, { status: "flagged", holdReason: note, disputeReason: reason, disputedBy: by, reviewAt: days(7), releaseAt: undefined });
      say(`${named(by === "client" ? c.client : c.freelancer)} raised a dispute on milestone ${stage.number}`, "pause");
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
    const me = currentUser() ?? "";
    // Only the two people in a contract can open it
    if (!c || (c.client !== me && c.freelancer !== me)) throw new Error("not_found");
    return toDetail(c, me);
  }
  return api<JobDetail>(`/jobs/${id}`);
}

export function useJob(id: string) {
  return useQuery({ queryKey: ["job", id], queryFn: () => getJob(id), enabled: Boolean(id), refetchInterval: useMocks ? 3000 : 30_000 });
}

type ActionInput = { stage: number; action: JobAction } & ActionBody;

// One mutation for every button on the job page. After it, the job and dashboard refresh.
export function useJobAction(jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ stage, action, ...body }: ActionInput) => {
      if (useMocks) return mockAction(jobId, stage, action, body);
      // Job-wide actions go to /jobs/:id/..., the rest to one part of the job
      const jobWide = action === "nudge" || action === "cancel" || action === "review";
      const path = jobWide ? `/jobs/${jobId}/${action}` : `/jobs/${jobId}/stages/${stage}/${action}`;
      return api(path, { method: "POST", body });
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
