import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import { currentUser, db, named, save } from "./mock/db";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// What anyone can see. No amounts, no job details: only proof.
export interface PublicPassport {
  username: string;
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
}

// Your own view adds your finished jobs (with amounts) and who you could ask for a review
export interface MyPassport extends PublicPassport {
  finishedJobs: { id: string; title: string; otherPerson: string; total: string }[];
  askReview: { jobId: string; jobTitle: string; client: string } | null;
}

// ---- mock mode: passports from the demo users
function publicFor(username: string): PublicPassport {
  const u = db().users[username];
  if (!u) throw new Error("not_found");
  return {
    username, since: u.since, verified: u.verified, jobsCount: u.jobsPaid, onTimeRate: u.onTimeRate,
    clientPaidJobs: u.clientPaidJobs, stamps: u.stamps, reviews: u.reviews, demo: true,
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