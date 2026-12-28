import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import { currentUser, db, named, newId, save, type DbSample } from "./mock/db";
import type { Skill } from "./jobBoard";
import { cleanLink } from "../lib/links";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// What anyone can see. No amounts, no job details: only proof.
export interface PublicPassport {
  username: string;
  type: "freelancer" | "client" | null;
  headline: string;
  skills: string[];
  openJobs: { id: string; title: string; budget: string }[]; // clients only: what they're hiring for now
  since: string; // ISO date they joined
  verified: boolean; // Pi account (identity) check only. It says nothing about their work.
  jobsCount: number; // jobs they were paid for, as a freelancer
  onTimeRate: number; // 0 to 100
  clientPaidJobs: number; // jobs they paid for in full, as a client
  // The newest few, newest first. verifiedPayment is only ever set by the backend,
  // after it has checked the milestone's Pi transaction. Mock data never sets it.
  stamps: { paidAt: string; onTime: boolean; verifiedPayment?: boolean }[];
  demo?: boolean; // true in mock mode: these are sample records, not real history
  reviews: { from: string; jobsPaid: number; text: string }[];
  samples: WorkSample[];
}

export interface WorkSample {
  id: string;
  title: string;
  about: string;
  skill: Skill;
  link: string;
  contractId: string | null;
  // Worked out by Keppa, never chosen by the freelancer: the sample points at a finished
  // Keppa contract that belongs to them. On its own this is NOT proof of payment.
  linkedJob: boolean;
  // Only ever set by the backend, after it has checked the Pi transaction for every
  // milestone of that contract. Mock data never sets it, the same as stamps' verifiedPayment.
  paidOnKeppa?: boolean;
}

export const MAX_SAMPLES = 6;

// Your own view adds your finished jobs (with amounts) and who you could ask for a review
export interface MyPassport extends PublicPassport {
  finishedJobs: { id: string; title: string; otherPerson: string; total: string }[];
  askReview: { jobId: string; jobTitle: string; client: string } | null;
  linkable: { id: string; title: string }[]; // finished Keppa contracts a sample can point at
}

// ---- mock mode: passports from the demo users
function toSample(s: DbSample, username: string): WorkSample {
  const c = s.contractId ? db().contracts.find((x) => x.id === s.contractId) : undefined;
  // Demo records can link to a finished job, but nothing here checks a real Pi payment
  return { ...s, linkedJob: Boolean(c && c.freelancer === username && c.status === "done") };
}

function publicFor(username: string): PublicPassport {
  const u = db().users[username];
  if (!u) throw new Error("not_found");
  const openJobs = db()
    .posts.filter((p) => p.client === username && p.status === "open")
    .map((p) => ({ id: p.id, title: p.title, budget: p.budget }));
  return {
    username, type: u.type, headline: u.headline, skills: u.skills, openJobs, since: u.since, verified: u.verified, jobsCount: u.jobsPaid, onTimeRate: u.onTimeRate,
    clientPaidJobs: u.clientPaidJobs, stamps: u.stamps, reviews: u.reviews, demo: true,
    samples: u.type === "client" ? [] : u.samples.map((s) => toSample(s, username)),
  };
}
// Review requests already sent in this session
const asked = new Set<string>();
// ---- end of mock mode

export function usePublicPassport(username: string) {
  return useQuery({
    queryKey: ["passport", username],
    queryFn: async (): Promise<PublicPassport> => {
      if (useMocks) {
        await delay();
        return publicFor(username);
      }
      return api<PublicPassport>(`/passports/${username}`);
    },
    enabled: Boolean(username),
  });
}

export function useMyPassport() {
  return useQuery({
    queryKey: ["my-passport"],
    queryFn: async (): Promise<MyPassport> => {
      if (useMocks) {
        await delay();
        const me = currentUser() ?? "";
        const data = db();
        // Finished jobs: the demo history, plus contracts finished during the demo
        const done = data.contracts
          .filter((c) => c.freelancer === me && c.status === "done")
          .map((c) => ({ id: c.id, title: c.title, otherPerson: named(c.client), total: c.stages.reduce((n, s) => n + Number(s.amount), 0).toFixed(7) }));
        const toAsk = data.contracts.find((c) => c.freelancer === me && c.status === "done" && !c.reviewed);
        return {
          ...publicFor(me),
          finishedJobs: [...done, ...(data.users[me]?.finished ?? [])],
          linkable: data.contracts.filter((c) => c.freelancer === me && c.status === "done").map((c) => ({ id: c.id, title: c.title })),
          askReview: toAsk && !asked.has(toAsk.id) ? { jobId: toAsk.id, jobTitle: toAsk.title, client: named(toAsk.client) } : null,
        };
      }
      return api<MyPassport>("/me/passport");
    },
  });
}

// Sends the client a request to write one short line about the job
export function useAskReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (jobId: string) => {
      if (useMocks) {
        await delay(500);
        asked.add(jobId);
        save();
        return;
      }
      return api(`/jobs/${jobId}/review-request`, { method: "POST" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-passport"] }),
  });
}
// ---------- Work samples: added, edited, removed and reordered on My passport ----------

export type SampleInput = Omit<WorkSample, "id" | "linkedJob" | "paidOnKeppa">;

function mySamples() {
  const u = db().users[currentUser() ?? ""];
  if (!u || u.type !== "freelancer") throw new Error("Only freelancer accounts have work samples.");
  return u.samples;
}

function useSampleMutation<T>(mock: (input: T) => void, real: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: T) => {
      if (useMocks) {
        await delay(300);
        mock(input);
        save();
        return;
      }
      await real(input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-passport"] });
      queryClient.invalidateQueries({ queryKey: ["passport"] });
      queryClient.invalidateQueries({ queryKey: ["freelancers"] });
    },
  });
}

// Add when there's no id, edit when there is
export function useSaveSample() {
  return useSampleMutation<SampleInput & { id?: string }>(
    ({ id, ...input }) => {
      const link = cleanLink(input.link);
      if (!link) throw new Error("Paste a full link that starts with https://");
      // A contract can only be linked if it's one of yours; the badge is still worked out when it's shown
      const c = input.contractId ? db().contracts.find((x) => x.id === input.contractId) : undefined;
      const contractId = c && c.freelancer === currentUser() ? c.id : null;
      const list = mySamples();
      const clean = { ...input, title: input.title.trim(), about: input.about.trim(), link, contractId };
      if (id) {
        const s = list.find((x) => x.id === id);
        if (s) Object.assign(s, clean);
      } else {
        if (list.length >= MAX_SAMPLES) throw new Error(`You can show up to ${MAX_SAMPLES} samples.`);
        list.push({ id: newId("smp"), ...clean });
      }
    },
    ({ id, ...input }) => api(id ? `/me/samples/${id}` : "/me/samples", { method: id ? "PUT" : "POST", body: input }),
  );
}

export function useDeleteSample() {
  return useSampleMutation<string>(
    (id) => {
      const list = mySamples();
      const i = list.findIndex((x) => x.id === id);
      if (i >= 0) list.splice(i, 1);
    },
    (id) => api(`/me/samples/${id}`, { method: "DELETE" }),
  );
}

// Moves one sample a place up or down
export function useMoveSample() {
  return useSampleMutation<{ id: string; by: -1 | 1 }>(
    ({ id, by }) => {
      const list = mySamples();
      const i = list.findIndex((x) => x.id === id);
      const j = i + by;
      if (i < 0 || j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
    },
    ({ id, by }) => api(`/me/samples/${id}/move`, { method: "POST", body: { by } }),
  );
}
