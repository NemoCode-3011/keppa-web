import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// What anyone can see. No amounts, no job details: only proof.
export interface PublicPassport {
  username: string;
  since: string; // ISO date they joined
  verified: boolean; // only true if Pi's identity check is real
  jobsCount: number; // jobs they were paid for, as a freelancer
  onTimeRate: number; // 0 to 100
  clientPaidJobs: number; // jobs they paid for in full, as a client
  stamps: { paidAt: string; onTime: boolean }[]; // the newest few, newest first
  vouches: { from: string; jobsPaid: number; text: string }[];
}

// Your own view adds your finished jobs (with amounts) and who you could ask for a vouch
export interface MyPassport extends PublicPassport {
  finishedJobs: { id: string; title: string; otherPerson: string; total: string }[];
  askVouch: { jobId: string; jobTitle: string; client: string } | null;
}

// ---- Mock mode
const months = (m: number) => new Date(Date.now() - m * 30 * 86_400_000).toISOString();
const mockPublic: PublicPassport = {
  username: "tunde",
  since: months(1),
  verified: true,
  jobsCount: 23,
  onTimeRate: 96,
  clientPaidJobs: 1,
  stamps: [
    { paidAt: months(0), onTime: true },
    { paidAt: months(0), onTime: true },
    { paidAt: months(1), onTime: false },
    { paidAt: months(1), onTime: true },
    { paidAt: months(1), onTime: true },
    { paidAt: months(2), onTime: true },
  ],
  vouches: [
    { from: "Ada", jobsPaid: 3, text: "Fast, clear, sent every part on time." },
    { from: "Kemi", jobsPaid: 1, text: "Would hire again." },
  ],
};
// Other people's records in mock mode, so the client side and newcomers look right
const mockPeople: Record<string, Partial<PublicPassport>> = {
  ada: { jobsCount: 3, onTimeRate: 100, clientPaidJobs: 12, stamps: mockPublic.stamps.slice(0, 3), vouches: [] },
  kola: { jobsCount: 18, onTimeRate: 94, clientPaidJobs: 0 },
  ife: { jobsCount: 7, onTimeRate: 100, clientPaidJobs: 0, vouches: [] },
  bisi: { jobsCount: 0, onTimeRate: 0, clientPaidJobs: 0, stamps: [], vouches: [], verified: false },
  segun: { jobsCount: 0, onTimeRate: 0, clientPaidJobs: 0, stamps: [], vouches: [], verified: false },
};
let mockAsked = false;
// ---- end of mock mode

export function usePublicPassport(username: string) {
  return useQuery({
    queryKey: ["passport", username],
    queryFn: async (): Promise<PublicPassport> => {
      if (useMocks) {
        await delay();
        return { ...mockPublic, ...mockPeople[username], username };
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
        return {
          ...mockPublic,
          finishedJobs: [
            { id: "job-1", title: "Brand kit", otherPerson: "Ada", total: "900.0000000" },
            { id: "job-3", title: "Shop flyer", otherPerson: "Kemi", total: "500.0000000" },
            { id: "job-4", title: "App icons", otherPerson: "Musa", total: "600.0000000" },
          ],
          askVouch: mockAsked ? null : { jobId: "job-1", jobTitle: "Brand kit", client: "Ada" },
        };
      }
      return api<MyPassport>("/me/passport");
    },
  });
}

// Sends the client a request to write one short line about the job
export function useAskVouch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (jobId: string) => {
      if (useMocks) {
        await delay(500);
        mockAsked = true;
        return;
      }
      return api(`/jobs/${jobId}/vouch-request`, { method: "POST" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-passport"] }),
  });
}