import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay, mockDashboard, mockEmptyDashboard } from "./mocks";
import type { Dashboard, Role } from "../types/models";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

async function getDashboard(): Promise<Dashboard> {
  if (useMocks) {
    await delay();
    // VITE_MOCK_USER=new shows the first visit, anything else shows a regular user
    return import.meta.env.VITE_MOCK_USER === "new" ? mockEmptyDashboard : mockDashboard;
  }
  return api<Dashboard>("/jobs");
}

export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboard,
    refetchInterval: 60_000, // keep the countdowns and statuses fresh
  });
}

export interface NewJobInput {
  title: string;
  clientName: string;
  stages: { title: string; amount: string; dueAt: string }[];
}

interface CreatedJob {
  id: string;
  shareSlug: string;
}

async function createJob(input: NewJobInput): Promise<CreatedJob> {
  if (useMocks) {
    await delay();
    return { id: "job-new", shareSlug: "brand-kit" };
  }
  return api<CreatedJob>("/jobs", { method: "POST", body: input });
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createJob,
    // The dashboard should show the new job next time it's opened
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
  });
}

// ---------------------------------------------------------------
// One job: the job page, and every action on it
// ---------------------------------------------------------------

export type StageStatus = "upcoming" | "in_progress" | "delivered" | "paid" | "flagged" | "refunded";
export type JobAction = "deliver" | "approve" | "flag" | "nudge" | "cancel" | "vouch";

export interface JobStage {
  number: number;
  title: string;
  amount: string; // 7-decimal string
  dueAt: string;
  status: StageStatus;
  note?: string; // what the freelancer said they delivered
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
const mockJob: JobDetail = {
  id: "job-1",
  title: "Brand kit for Ada",
  role: mockRole,
  otherPerson: mockRole === "client" ? "Tunde" : "Ada",
  status: "active",
  total: "120.0000000",
  paidOut: "25.0000000",
  held: "95.0000000",
  stages: [
    { number: 1, title: "Logo", amount: "25.0000000", dueAt: days(-3), status: "paid", paidAt: days(-1) },
    mockRole === "client"
      ? {
          number: 2, title: "Brand kit", amount: "40.0000000", dueAt: days(4), status: "delivered",
          note: "Brand kit is done: colours, fonts and logo files. Sent to your email as a Drive folder.",
          deliveredAt: days(-1), releaseAt: days(2),
        }
      : { number: 2, title: "Brand kit", amount: "40.0000000", dueAt: days(4), status: "in_progress" },
    { number: 3, title: "Social pack", amount: "55.0000000", dueAt: days(11), status: "upcoming" },
  ],
  allowedActions: [],
};

// Work out the buttons the same way the backend should, so mock mode behaves like the real thing
function withActions(job: JobDetail): JobDetail {
  const current = job.stages.find((s) => s.status !== "paid" && s.status !== "refunded");
  const actions: JobAction[] = [];
  if (job.role === "freelancer") {
    if (current?.status === "in_progress") actions.push("deliver");
    if (current?.status === "delivered") actions.push("nudge");
    if (job.stages.every((s) => s.status !== "paid")) actions.push("cancel");
  } else if (current?.status === "delivered") {
    actions.push("approve", "flag");
  } else if (job.status === "done" && !mockVouched) {
    actions.push("vouch");
  }
  return { ...job, allowedActions: actions };
}

let mockVouched = false;

async function mockAction(stageNumber: number, action: JobAction, note?: string) {
  await delay(600);
  if (action === "vouch") {
    mockVouched = true;
    return;
  }
  const stage = mockJob.stages.find((s) => s.number === stageNumber);
  if (!stage) return;
  if (action === "deliver") Object.assign(stage, { status: "delivered", note, deliveredAt: days(0), releaseAt: days(3) });
  if (action === "approve") {
    Object.assign(stage, { status: "paid", paidAt: days(0) });
    const next = mockJob.stages.find((s) => s.status === "upcoming");
    if (next) next.status = "in_progress";
    const paid = mockJob.stages.filter((s) => s.status === "paid").reduce((n, s) => n + Number(s.amount), 0);
    mockJob.paidOut = String(paid);
    mockJob.held = String(Number(mockJob.total) - paid);
    if (!next) mockJob.status = "done";
  }
  if (action === "flag") Object.assign(stage, { status: "flagged" });
}
// ---- end of mock mode

async function getJob(id: string): Promise<JobDetail> {
  if (useMocks) {
    await delay();
    return withActions(structuredClone(mockJob));
  }
  return api<JobDetail>(`/jobs/${id}`);
}

export function useJob(id: string) {
  return useQuery({ queryKey: ["job", id], queryFn: () => getJob(id), enabled: Boolean(id), refetchInterval: 30_000 });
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