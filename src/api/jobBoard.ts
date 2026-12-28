import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// The same list everywhere: first sign-in, posting a job and the job board filters
export const SKILLS = ["Design", "Writing", "Code", "Video", "Marketing", "Other"] as const;
export type Skill = (typeof SKILLS)[number];

// A job a client has posted for anyone to apply to.
// The parts and their amounts come later, in the application and the offer.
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

const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

// Mock descriptions, by job id. Jobs posted in mock mode add their own.
const mockDescriptions: Record<string, string> = {
  "post-1": "A logo, colours and a menu design for a small bakery. I'll send photos of the shop and our old sign.",
  "post-2": "One page that explains the app, shows prices and has a sign-up form. I have the text and screenshots ready.",
  "post-3": "40 photos of shoes and bags. Clean white background, same size, ready for Instagram and our website.",
  "post-4": "Five posts of about 800 words each, for young people starting to save. Simple language, no jargon.",
  "post-5": "A 30-second video ad for a phone shop, for WhatsApp status and Instagram. I'll send product clips.",
  "post-6": "Some customers can't finish paying on our small online store. Find out why and fix it.",
  "post-8": "A one-page flyer for my phone repair shop, for WhatsApp and printing. Prices list and a map.",
  "post-7": "Post 3 times a week for a month, reply to comments and suggest ideas. We'll send photos each week.",
};

const mockPosts: JobPost[] = [
  // Posted by the mock user, so the client side can be tried on mocks
  { id: "post-8", title: "Flyer for my phone repair shop", skill: "Design", budget: "500.0000000", deadline: daysFromNow(12), postedAt: hoursAgo(20), applicants: 3, client: { username: "tunde", paidJobs: 1 } },
  { id: "post-1", title: "Brand kit for a bakery", skill: "Design", budget: "900.0000000", deadline: daysFromNow(21), postedAt: hoursAgo(2), applicants: 5, client: { username: "ada", paidJobs: 12 } },
  { id: "post-2", title: "Landing page for a tutoring app", skill: "Code", budget: "1500.0000000", deadline: daysFromNow(10), postedAt: hoursAgo(26), applicants: 2, client: { username: "kemi", paidJobs: 4 } },
  { id: "post-3", title: "Edit 40 product photos", skill: "Design", budget: "600.0000000", deadline: daysFromNow(5), postedAt: hoursAgo(50), applicants: 0, client: { username: "segun", paidJobs: 0 } },
  { id: "post-4", title: "Write 5 blog posts about saving money", skill: "Writing", budget: "700.0000000", deadline: daysFromNow(14), postedAt: hoursAgo(60), applicants: 7, client: { username: "funmi", paidJobs: 9 } },
  { id: "post-5", title: "30-second ad for a phone shop", skill: "Video", budget: "1200.0000000", deadline: daysFromNow(8), postedAt: hoursAgo(75), applicants: 3, client: { username: "chidi", paidJobs: 2 } },
  { id: "post-7", title: "Run Instagram for a hair salon for a month", skill: "Marketing", budget: "1000.0000000", deadline: daysFromNow(30), postedAt: hoursAgo(30), applicants: 4, client: { username: "tola", paidJobs: 3 } },
  { id: "post-6", title: "Fix checkout bugs on a small store", skill: "Code", budget: "800.0000000", deadline: daysFromNow(3), postedAt: hoursAgo(96), applicants: 1, client: { username: "bola", paidJobs: 6 } },
];

async function getJobBoard({ skill, q }: JobBoardFilters): Promise<JobPost[]> {
  if (useMocks) {
    await delay();
    const words = q.trim().toLowerCase();
    return mockPosts.filter(
      (p) => (!skill || p.skill === skill) && (!words || p.title.toLowerCase().includes(words)),
    );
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

async function postJob(input: NewJobPost, clientName: string): Promise<JobPost> {
  if (useMocks) {
    await delay();
    const post: JobPost = {
      id: "post-" + Date.now(),
      title: input.title,
      skill: input.skill,
      budget: input.budget,
      deadline: input.deadline,
      postedAt: new Date().toISOString(),
      applicants: 0,
      client: { username: clientName, paidJobs: 0 },
    };
    // Newest first, so it shows at the top of the board straight away
    mockPosts.unshift(post);
    mockDescriptions[post.id] = input.description;
    return post;
  }
  return api<JobPost>("/jobs", { method: "POST", body: input });
}

export function usePostJob(clientName: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewJobPost) => postJob(input, clientName),
    // The board needs to show the new job next time it opens
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["job-board"] }),
  });
}

// ---------- One job, and sending a proposal for it ----------

export interface JobPostDetail extends JobPost {
  description: string;
  clientSince: string; // when the client joined Keppa
  isMine: boolean; // the signed-in person posted it
  myProposalId: string | null; // set once the signed-in person has sent a proposal
}

// One milestone in a proposal. "By project" is sent as a single milestone for the whole bid.
export interface ProposedMilestone {
  title: string;
  amount: string; // 7-decimal string
  dueAt: string;
}

export interface NewProposal {
  coverLetter: string;
  paidBy: "project" | "milestone";
  milestones: ProposedMilestone[];
}

// Mock mode remembers which jobs you've sent proposals to, until the page reloads
const mockProposals: Record<string, string> = {};

async function getJobPost(id: string, me: string | null): Promise<JobPostDetail> {
  if (useMocks) {
    await delay();
    const post = mockPosts.find((p) => p.id === id);
    if (!post) throw new Error("not_found");
    return {
      ...post,
      description: mockDescriptions[id] ?? "",
      clientSince: new Date(Date.now() - 50 * 86_400_000).toISOString(),
      isMine: post.client.username === me,
      myProposalId: mockProposals[id] ?? null,
    };
  }
  return api<JobPostDetail>(`/jobs/${id}`);
}

export function useJobPost(id: string, me: string | null) {
  return useQuery({ queryKey: ["job-post", id, me], queryFn: () => getJobPost(id, me), enabled: Boolean(id), retry: false });
}

async function submitProposal(jobId: string, input: NewProposal): Promise<{ id: string }> {
  if (useMocks) {
    await delay(700);
    const id = "proposal-" + Date.now();
    mockProposals[jobId] = id;
    const post = mockPosts.find((p) => p.id === jobId);
    if (post) post.applicants += 1;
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
    },
  });
}
