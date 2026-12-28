import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import type { ProposedMilestone } from "./jobBoard";
import { addEvent, currentUser, db, named, newId, save, type DbOffer, type DbProposal } from "./mock/db";
import { feeOn } from "../lib/fees";
import { formatPi } from "../lib/format";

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
  status: "pending" | "declined" | "offered" | "hired";
  sentAt: string;
}

// What the client sends after picking someone. The fee is worked out in lib/fees.ts.
export interface Offer {
  id: string;
  jobId: string;
  jobTitle: string;
  client: string;
  freelancer: string;
  milestones: ProposedMilestone[];
  total: string; // what the freelancer gets
  fee: string; // Keppa's fee
  status: "sent" | "accepted" | "declined";
  contractId: string | null; // set once accepted
}

// ---- mock mode: shape stored records for the screens
const jobTitle = (jobId: string) => db().posts.find((p) => p.id === jobId)?.title ?? "";

function toProposal(p: DbProposal): Proposal {
  const u = db().users[p.freelancer];
  return {
    ...p,
    jobTitle: jobTitle(p.jobId),
    freelancer: { username: p.freelancer, jobsPaid: u?.jobsPaid ?? 0, onTimeRate: u?.onTimeRate ?? 0 },
  };
}

const toOffer = (o: DbOffer): Offer => ({ ...o, jobTitle: jobTitle(o.jobId), fee: feeOn(o.total) });
const sumOf = (list: ProposedMilestone[]) => (list.reduce((n, m) => n + Math.round(Number(m.amount) * 100), 0) / 100).toFixed(7);
// ---- end of mock mode

// The client's view: proposals for one of their jobs (declined ones are left out)
export function useProposals(jobId: string) {
  return useQuery({
    queryKey: ["proposals", jobId],
    queryFn: async () => {
      if (useMocks) {
        await delay();
        return db()
          .proposals.filter((p) => p.jobId === jobId && p.status !== "declined")
          .sort((a, b) => b.sentAt.localeCompare(a.sentAt))
          .map(toProposal);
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
        const p = db().proposals.find((x) => x.id === id);
        if (!p) throw new Error("not_found");
        return toProposal(p);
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
        const p = db().proposals.find((x) => x.id === id);
        if (p) p.status = status;
        save();
        return;
      }
      await api(`/applications/${id}/${status === "declined" ? "reject" : "restore"}`, { method: "POST" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proposals", jobId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useSendOffer(proposal: Proposal) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (milestones: ProposedMilestone[]): Promise<Offer> => {
      if (useMocks) {
        await delay(700);
        const data = db();
        const client = currentUser() ?? "";
        const offer: DbOffer = {
          id: newId("of"), jobId: proposal.jobId, proposalId: proposal.id, client, freelancer: proposal.freelancer.username,
          milestones, total: sumOf(milestones), status: "sent", contractId: null, sentAt: new Date().toISOString(),
        };
        data.offers.push(offer);
        const p = data.proposals.find((x) => x.id === proposal.id);
        if (p) p.status = "offered";
        addEvent([client, offer.freelancer], proposal.jobTitle, { kind: "proposal", id: proposal.id }, `${named(client)} sent an offer · ${formatPi(offer.total)} Pi`, "offer");
        save();
        return toOffer(offer);
      }
      return api<Offer>("/offers", { method: "POST", body: { jobId: proposal.jobId, applicationId: proposal.id, milestones } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proposals", proposal.jobId] });
      queryClient.invalidateQueries({ queryKey: ["proposal", proposal.id] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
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
        const me = currentUser();
        return db().offers.filter((o) => o.freelancer === me && o.status === "sent").map(toOffer);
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
        const o = db().offers.find((x) => x.id === id);
        if (!o) throw new Error("not_found");
        return toOffer(o);
      }
      return api<Offer>(`/offers/${id}`);
    },
    retry: false,
  });
}

// Accepting turns the offer into the contract: its milestones become the agreement.
// The job comes off the board, and the client is asked to fund milestone 1.
function acceptInMock(o: DbOffer) {
  const data = db();
  const contractId = newId("c");
  data.contracts.unshift({
    id: contractId, jobId: o.jobId, title: jobTitle(o.jobId), client: o.client, freelancer: o.freelancer,
    status: "active", reviewed: false,
    stages: o.milestones.map((m, i) => ({
      id: `${contractId}-${i + 1}`, number: i + 1, title: m.title, amount: m.amount, fee: feeOn(m.amount), dueAt: m.dueAt,
      status: i === 0 ? "awaiting_payment" : "upcoming",
    })),
  });
  o.status = "accepted";
  o.contractId = contractId;
  const post = data.posts.find((p) => p.id === o.jobId);
  if (post) post.status = "hired";
  const proposal = data.proposals.find((p) => p.id === o.proposalId);
  if (proposal) proposal.status = "hired";
  // The conversation moves from the proposal to the contract
  const convo = data.conversations.find((c) => c.link.kind === "proposal" && c.link.id === o.proposalId);
  if (convo) convo.link = { kind: "contract", id: contractId };
  addEvent([o.client, o.freelancer], jobTitle(o.jobId), { kind: "contract", id: contractId }, `${named(o.freelancer)} accepted the offer`, "offer");
}

export function useAnswerOffer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (answer: "accept" | "decline"): Promise<Offer> => {
      if (useMocks) {
        await delay(700);
        const o = db().offers.find((x) => x.id === id)!;
        if (answer === "accept") acceptInMock(o);
        else {
          o.status = "declined";
          // The client can send a new offer from the same proposal
          const p = db().proposals.find((x) => x.id === o.proposalId);
          if (p) p.status = "pending";
          addEvent([o.client, o.freelancer], jobTitle(o.jobId), { kind: "proposal", id: o.proposalId }, `${named(o.freelancer)} declined the offer`, "offer");
        }
        save();
        return toOffer(o);
      }
      return api<Offer>(`/offers/${id}/${answer}`, { method: "POST" });
    },
    onSuccess: (offer) => {
      queryClient.setQueryData(["offer", id], offer);
      queryClient.invalidateQueries({ queryKey: ["my-offers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
