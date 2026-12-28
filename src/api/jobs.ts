import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { startPayment } from "../lib/pi";
import { delay, mockEmpty, mockHiring, mockWorking } from "./mocks";
import type { Dashboard, Role } from "../types/models";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

async function getDashboard(mode: Dashboard["mode"]): Promise<Dashboard> {
  if (useMocks) {
    await delay();
    // VITE_MOCK_USER=new shows a brand-new user, anything else a regular one
    if (import.meta.env.VITE_MOCK_USER === "new") return mockEmpty(mode);
    return mode === "hiring" ? mockHiring : mockWorking;
  }
  return api<Dashboard>(`/me/dashboard?mode=${mode}`);
}

// Home for one mode. Each mode is cached on its own, so switching back is instant.
export function useDashboard(mode: Dashboard["mode"]) {
  return useQuery({
    queryKey: ["dashboard", mode],
    queryFn: () => getDashboard(mode),
    refetchInterval: 60_000, // keep the countdowns and statuses fresh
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

// ---- Mock mode: one job you can walk through. Set VITE_MOCK_ROLE=client to see the client side.
const mockRole: Role = import.meta.env.VITE_MOCK_ROLE === "client" ? "client" : "freelancer";
const days = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
// The client starts at "fund milestone 1"; the freelancer starts with it already funded,
// so both sides can be walked through on their own.
const mockJob: JobDetail = {
  id: "job-1",
  title: "Brand kit for a bakery",
  role: mockRole,
  otherPerson: mockRole === "client" ? "Tunde" : "Ada",
  status: "active",
  total: "900.0000000",
  paidOut: "0",
  held: mockRole === "client" ? "0" : "300.0000000",
  stages: [
    { id: "ms-1", number: 1, title: "Logo", amount: "300.0000000", fee: "15.0000000", dueAt: days(7), status: mockRole === "client" ? "awaiting_payment" : "in_progress" },
    { id: "ms-2", number: 2, title: "Colours and fonts", amount: "200.0000000", fee: "10.0000000", dueAt: days(12), status: "upcoming" },
    { id: "ms-3", number: 3, title: "Menu design", amount: "400.0000000", fee: "20.0000000", dueAt: days(19), status: "upcoming" },
  ],
  allowedActions: [],
};

// Work out the buttons the same way the backend should, so mock mode behaves like the real thing
function withActions(job: JobDetail): JobDetail {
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
  } else if (job.status === "done" && !mockVouched) {
    actions.push("vouch");
  }
  return { ...job, allowedActions: actions };
}

let mockVouched = false;

// Mock mode plays the other person, a few seconds after you act, so each side can be walked through alone:
// as the client, Tunde sends the logo after you fund it; as the freelancer, Ada pauses it after you send it.
let mockLastMove = 0;
function mockOtherSide() {
  if (Date.now() - mockLastMove < 5000) return;
  const current = mockJob.stages.find((s) => s.status !== "paid" && s.status !== "refunded");
  if (!current) return;
  if (mockRole === "client" && current.status === "in_progress") {
    Object.assign(current, {
      status: "delivered",
      note: "Here's the logo in green and gold, with a white version for dark backgrounds.",
      deliveredAt: days(0),
      releaseAt: days(3),
    });
  }
  if (mockRole === "freelancer" && current.status === "delivered" && !current.holdReason) {
    Object.assign(current, { status: "flagged", holdReason: "The colours are wrong. We asked for green and gold.", reviewAt: days(7) });
  }
}

async function mockAction(stageNumber: number, action: JobAction, note?: string) {
  await delay(600);
  mockLastMove = Date.now();
  if (action === "vouch") {
    mockVouched = true;
    return;
  }
  const stage = mockJob.stages.find((s) => s.number === stageNumber);
  if (!stage) return;
  if (action === "fund") {
    Object.assign(stage, { status: "in_progress" });
    mockJob.held = String(Number(mockJob.held) + Number(stage.amount));
  }
  if (action === "deliver") Object.assign(stage, { status: "delivered", note, deliveredAt: days(0), releaseAt: days(3), holdReason: undefined });
  if (action === "approve" || action === "release") {
    Object.assign(stage, { status: "paid", paidAt: days(0) });
    // The next milestone now waits for the client to fund it
    const next = mockJob.stages.find((s) => s.status === "upcoming");
    if (next) next.status = mockRole === "client" ? "awaiting_payment" : "in_progress";
    const paid = mockJob.stages.filter((s) => s.status === "paid").reduce((n, s) => n + Number(s.amount), 0);
    const held = mockJob.stages.filter((s) => ["in_progress", "delivered", "flagged", "refund_requested"].includes(s.status)).reduce((n, s) => n + Number(s.amount), 0);
    mockJob.paidOut = String(paid);
    mockJob.held = String(held);
    if (!next) mockJob.status = "done";
  }
  if (action === "flag") Object.assign(stage, { status: "flagged", holdReason: note, reviewAt: days(7) });
  if (action === "request_refund") Object.assign(stage, { status: "refund_requested" });
  if (action === "decline_refund") Object.assign(stage, { inReview: true });
  if (action === "accept_refund") {
    Object.assign(stage, { status: "refunded" });
    mockJob.held = String(Number(mockJob.held) - Number(stage.amount));
    // The next milestone goes on as normal
    const next = mockJob.stages.find((s) => s.status === "upcoming");
    if (next) next.status = mockRole === "client" ? "awaiting_payment" : "in_progress";
  }
}
// ---- end of mock mode

async function getJob(id: string): Promise<JobDetail> {
  if (useMocks) {
    await delay();
    mockOtherSide();
    return withActions(structuredClone(mockJob));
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
      if (useMocks) return mockAction(stage, action, note);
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
            mockAction(stage.number, "fund").then(finish);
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
