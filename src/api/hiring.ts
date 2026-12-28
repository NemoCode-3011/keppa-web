import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import type { ProposedMilestone } from "./jobBoard";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// A freelancer's record, as the client sees it next to a proposal
export interface FreelancerSummary {
  username: string;
  jobsPaid: number;
  onTimeRate: number; // 0 to 100
}

export interface Proposal {
  id: string;
  jobId: string;
  jobTitle: string;
  freelancer: FreelancerSummary;
  coverLetter: string;
  paidBy: "project" | "milestone";
  milestones: ProposedMilestone[];
  total: string;
  status: "pending" | "declined" | "offered";
  sentAt: string;
}

// What the client sends after picking someone. The fee is on top, paid by the client.
export interface Offer {
  id: string;
  jobId: string;
  jobTitle: string;
  client: string;
  freelancer: string;
  milestones: ProposedMilestone[];
  total: string; // what the freelancer gets
  fee: string; // Keppa's fee, paid by the client
  status: "sent" | "accepted" | "declined";
  contractId: string | null; // set once accepted
}

// ---- mock mode: a few proposals for the mock user's own job, and one offer for them

const days = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

const mockProposalList: Proposal[] = [
  {
    id: "prop-1", jobId: "post-8", jobTitle: "Flyer for my phone repair shop",
    freelancer: { username: "kola", jobsPaid: 18, onTimeRate: 94 },
    coverLetter: "I've made flyers for 6 shops in the last year. I'll send two layouts in 2 days, then polish the one you pick. You get print and WhatsApp versions.",
    paidBy: "milestone",
    milestones: [
      { title: "Two layouts", amount: "200.0000000", dueAt: days(3) },
      { title: "Final flyer and print file", amount: "300.0000000", dueAt: days(7) },
    ],
    total: "500.0000000", status: "pending", sentAt: days(-0.4),
  },
  {
    id: "prop-2", jobId: "post-8", jobTitle: "Flyer for my phone repair shop",
    freelancer: { username: "bisi", jobsPaid: 0, onTimeRate: 0 },
    coverLetter: "I'm a designer starting out. I made logos and flyers for friends' shops, and I'd love to do this one well. I can finish in 5 days.",
    paidBy: "project",
    milestones: [{ title: "Flyer for my phone repair shop", amount: "450.0000000", dueAt: days(5) }],
    total: "450.0000000", status: "pending", sentAt: days(-0.8),
  },
  {
    id: "prop-3", jobId: "post-8", jobTitle: "Flyer for my phone repair shop",
    freelancer: { username: "ife", jobsPaid: 7, onTimeRate: 100 },
    coverLetter: "Simple, bold and easy to read on a small screen. I'll include a QR code to your WhatsApp. One round of changes included.",
    paidBy: "project",
    milestones: [{ title: "Flyer for my phone repair shop", amount: "600.0000000", dueAt: days(6) }],
    total: "600.0000000", status: "pending", sentAt: days(-1.2),
  },
];

const mockOffers: Offer[] = [
  {
    id: "offer-1", jobId: "post-1", jobTitle: "Brand kit for a bakery", client: "ada", freelancer: "tunde",
    milestones: [
      { title: "Logo", amount: "300.0000000", dueAt: days(7) },
      { title: "Colours and fonts", amount: "200.0000000", dueAt: days(12) },
      { title: "Menu design", amount: "400.0000000", dueAt: days(19) },
    ],
    total: "900.0000000", fee: "45.0000000", status: "sent", contractId: null,
  },
];

const feeFor = (total: string) => (Math.round(Number(total) * 100 * 0.05) / 100).toFixed(7);
const sumOf = (list: ProposedMilestone[]) => list.reduce((n, m) => n + Math.round(Number(m.amount) * 100), 0) / 100;
// ---- end of mock mode

// The client's view: proposals for one of their jobs (declined ones are left out)
export function useProposals(jobId: string) {
  return useQuery({
    queryKey: ["proposals", jobId],
    queryFn: async () => {
      if (useMocks) {
        await delay();
        return mockProposalList.filter((p) => p.jobId === jobId && p.status !== "declined");
      }
      return api<Proposal[]>(`/jobs/${jobId}/applications`);
    },
  });
}

export function useProposal(id: string) {
  return useQuery({
    queryKey: ["proposal", id],
    queryFn: async () => {
      if (useMocks) {
        await delay();
        const p = mockProposalList.find((x) => x.id === id);
        if (!p) throw new Error("not_found");
        return p;
      }
      return api<Proposal>(`/applications/${id}`);
    },
    retry: false,
  });
}

// Decline a proposal, or bring it back (the undo right after declining)
export function useSetProposalStatus(jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "declined" | "pending" }) => {
      if (useMocks) {
        await delay(200);
        const p = mockProposalList.find((x) => x.id === id);
        if (p) p.status = status;
        return;
      }
      await api(`/applications/${id}/${status === "declined" ? "reject" : "restore"}`, { method: "POST" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["proposals", jobId] }),
  });
}

export function useSendOffer(proposal: Proposal) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (milestones: ProposedMilestone[]): Promise<Offer> => {
      if (useMocks) {
        await delay(700);
        const total = sumOf(milestones).toFixed(7);
        const offer: Offer = {
          id: "offer-" + Date.now(), jobId: proposal.jobId, jobTitle: proposal.jobTitle, client: "you",
          freelancer: proposal.freelancer.username, milestones, total, fee: feeFor(total), status: "sent", contractId: null,
        };
        mockOffers.push(offer);
        const p = mockProposalList.find((x) => x.id === proposal.id);
        if (p) p.status = "offered";
        return offer;
      }
      return api<Offer>("/offers", { method: "POST", body: { jobId: proposal.jobId, applicationId: proposal.id, milestones } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proposals", proposal.jobId] });
      queryClient.invalidateQueries({ queryKey: ["proposal", proposal.id] });
    },
  });
}

// The freelancer's view: offers waiting for an answer
export function useMyOffers() {
  return useQuery({
    queryKey: ["my-offers"],
    queryFn: async () => {
      if (useMocks) {
        await delay(300);
        return mockOffers.filter((o) => o.status === "sent" && o.client !== "you");
      }
      return api<Offer[]>("/me/offers");
    },
  });
}

export function useOffer(id: string) {
  return useQuery({
    queryKey: ["offer", id],
    queryFn: async () => {
      if (useMocks) {
        await delay();
        const o = mockOffers.find((x) => x.id === id);
        if (!o) throw new Error("not_found");
        return { ...o };
      }
      return api<Offer>(`/offers/${id}`);
    },
    retry: false,
  });
}

export function useAnswerOffer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (answer: "accept" | "decline"): Promise<Offer> => {
      if (useMocks) {
        await delay(700);
        const o = mockOffers.find((x) => x.id === id)!;
        o.status = answer === "accept" ? "accepted" : "declined";
        // The mock contract page always shows the same job
        if (answer === "accept") o.contractId = "job-1";
        return { ...o };
      }
      return api<Offer>(`/offers/${id}/${answer}`, { method: "POST" });
    },
    onSuccess: (offer) => {
      queryClient.setQueryData(["offer", id], offer);
      queryClient.invalidateQueries({ queryKey: ["my-offers"] });
    },
  });
}
