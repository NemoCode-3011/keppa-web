import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import { addEvent, currentUser, db, named, newId, proposalCount, save, type DbPost } from "./mock/db";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// The same list everywhere: first sign-in, posting a job and the job board filters
export const SKILLS = ["Design", "Writing", "Code", "Video", "Marketing", "Other"] as const;
export type Skill = (typeof SKILLS)[number];

// A job a client has posted for anyone to apply to.
// The milestones and their amounts come later, in the proposal and the offer.
export interface JobPost {
  id: string;
  title: string;
  skill: Skill;
  budget: string; // 7-decimal string, e.g. "900.0000000"
  deadline: string; // when the client wants it all finished
  postedAt: string;
  applicants: number;
  client: { username: string; paidJobs: number }; // paidJobs = jobs they've paid in full on Keppa
}

export interface JobBoardFilters {
  skill: Skill | null;
  q: string;
}

// ---- mock mode: turn a stored post into what the screens need
function toJobPost(p: DbPost): JobPost {
  const data = db();
  return {
    id: p.id,
    title: p.title,
    skill: p.skill,
    budget: p.budget,
    deadline: p.deadline,
    postedAt: p.postedAt,
    applicants: proposalCount(p.id),
    client: { username: p.client, paidJobs: data.users[p.client]?.clientPaidJobs ?? 0 },
  };
}

async function getJobBoard({ skill, q }: JobBoardFilters): Promise<JobPost[]> {
  if (useMocks) {
    await delay();
    const words = q.trim().toLowerCase();
    return db()
      .posts.filter((p) => p.status === "open")
      .filter((p) => (!skill || p.skill === skill) && (!words || p.title.toLowerCase().includes(words)))
      .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
      .map(toJobPost);
  }
  const params = new URLSearchParams();
  if (skill) params.set("skill", skill);
  if (q.trim()) params.set("q", q.trim());
  return api<JobPost[]>(`/jobs?${params}`);
}

// Open jobs, newest first. Keeps the last list on screen while a new search loads.
export function useJobBoard(filters: JobBoardFilters) {
  return useQuery({
    queryKey: ["job-board", filters.skill, filters.q.trim()],
    queryFn: () => getJobBoard(filters),
    placeholderData: (previous) => previous,
  });
}

// What a client fills in to post a job. The budget is a 7-decimal string, like everywhere else.
export interface NewJobPost {
  title: string;
  description: string;
  skill: Skill;
  budget: string;
  deadline: string;
}

async function postJob(input: NewJobPost): Promise<JobPost> {
  if (useMocks) {
    await delay();
    const p: DbPost = { id: newId("job"), client: currentUser() ?? "", ...input, postedAt: new Date().toISOString(), status: "open" };
    db().posts.unshift(p);
    save();
    return toJobPost(p);
  }
  return api<JobPost>("/jobs", { method: "POST", body: input });
}

export function usePostJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postJob,
    // The board and Home need to show the new job
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-board"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ---------- One job, and sending a proposal for it ----------

export interface JobPostDetail extends JobPost {
  description: string;
  clientSince: string; // when the client joined Keppa
  isMine: boolean; // the signed-in person posted it
  myProposalId: string | null; // set once the signed-in person has sent a proposal
  open: boolean; // false once someone's been hired or the client closed it
  status: "open" | "hired" | "closed";
  invite: { client: string; message: string } | null; // the signed-in freelancer was invited to apply
}

// One milestone in a proposal. "By project" is sent as a single milestone for the whole bid.
export interface ProposedMilestone {
  title: string;
  amount: string; // 7-decimal string
  dueAt: string;
  deliverables?: string; // what the client gets for this payment
}

export interface NewProposal {
  coverLetter: string;
  paidBy: "project" | "milestone";
  milestones: ProposedMilestone[];
}

async function getJobPost(id: string): Promise<JobPostDetail> {
  if (useMocks) {
    await delay();
    const data = db();
    const me = currentUser();
    const p = data.posts.find((x) => x.id === id);
    if (!p) throw new Error("not_found");
    return {
      ...toJobPost(p),
      description: p.description,
      clientSince: data.users[p.client]?.since ?? p.postedAt,
      isMine: p.client === me,
      myProposalId: data.proposals.find((x) => x.jobId === id && x.freelancer === me)?.id ?? null,
      open: p.status === "open",
      status: p.status,
      invite: (() => {
        const i = data.invites.find((x) => x.jobId === id && x.freelancer === me);
        return i ? { client: i.client, message: i.message } : null;
      })(),
    };
  }
  return api<JobPostDetail>(`/jobs/${id}`);
}

// The second argument is kept so the cache is per person
export function useJobPost(id: string, me: string | null) {
  return useQuery({ queryKey: ["job-post", id, me], queryFn: () => getJobPost(id), enabled: Boolean(id), retry: false });
}

async function submitProposal(jobId: string, input: NewProposal): Promise<{ id: string }> {
  if (useMocks) {
    await delay(700);
    const total = input.milestones.reduce((n, m) => n + Math.round(Number(m.amount) * 100), 0) / 100;
    const id = newId("pr");
    // Goes straight into the client's list of proposals for this job
    db().proposals.push({
      id, jobId, freelancer: currentUser() ?? "", coverLetter: input.coverLetter, paidBy: input.paidBy,
      milestones: input.milestones, total: total.toFixed(7), status: "pending", sentAt: new Date().toISOString(),
    });
    save();
    return { id };
  }
  return api<{ id: string }>(`/jobs/${jobId}/applications`, { method: "POST", body: input });
}

export function useSubmitProposal(jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewProposal) => submitProposal(jobId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-post", jobId] });
      queryClient.invalidateQueries({ queryKey: ["job-board"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ---------- The client changes or closes their own job ----------

// Only while it's open: once someone's hired, the offer they accepted is the agreement
export function useUpdateJob(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewJobPost): Promise<JobPost> => {
      if (useMocks) {
        await delay();
        const p = db().posts.find((x) => x.id === id);
        if (!p || p.client !== currentUser()) throw new Error("not_found");
        if (p.status !== "open") throw new Error("not_open");
        Object.assign(p, input);
        save();
        return toJobPost(p);
      }
      return api<JobPost>(`/jobs/${id}`, { method: "PUT", body: input });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-post", id] });
      queryClient.invalidateQueries({ queryKey: ["job-board"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// Takes the job off the board. Anyone who applied is told, and any offer still out is withdrawn.
export function useCloseJob(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<void> => {
      if (useMocks) {
        await delay();
        const data = db();
        const p = data.posts.find((x) => x.id === id);
        if (!p || p.client !== currentUser()) throw new Error("not_found");
        if (p.status !== "open") throw new Error("not_open");
        p.status = "closed";
        for (const o of data.offers) if (o.jobId === id && o.status === "sent") o.status = "declined";
        const applied = data.proposals.filter((x) => x.jobId === id && (x.status === "pending" || x.status === "offered"));
        for (const x of applied) x.status = "closed";
        // Each person who applied sees it in their chat about the proposal
        for (const x of applied) addEvent([p.client, x.freelancer], p.title, { kind: "proposal", id: x.id }, `${named(p.client)} closed this job`, "offer");
        save();
        return;
      }
      await api(`/jobs/${id}/close`, { method: "POST" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-post", id] });
      queryClient.invalidateQueries({ queryKey: ["job-board"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["my-offers"] });
    },
  });
}
