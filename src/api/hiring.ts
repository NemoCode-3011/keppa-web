import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import type { ProposedMilestone } from "./jobBoard";
import { addEvent, currentUser, db, named, newId, save, type DbOffer, type DbProposal, type OfferVersion } from "./mock/db";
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
  status: "pending" | "declined" | "offered" | "hired" | "closed";
  sentAt: string;
  offerId: string | null; // the offer made from this proposal, if there is one
}

// One round of the offer, as shown in the history
export interface OfferVersionView {
  number: number; // 1, 2, 3…
  by: string;
  milestones: ProposedMilestone[];
  total: string;
  note: string;
  at: string;
  changed: boolean[]; // per milestone: different from the version before
}

// The client sends the first version; then either side can counter until one accepts.
// The fee is worked out in lib/fees.ts.
export interface Offer {
  id: string;
  jobId: string;
  jobTitle: string;
  client: string;
  freelancer: string;
  milestones: ProposedMilestone[]; // the latest version's
  total: string; // what the freelancer gets, latest version
  fee: string; // Keppa's fee on the latest total
  note: string;
  latestBy: string; // whoever sent the latest version; the other person answers it
  versions: OfferVersionView[]; // newest first
  status: "sent" | "accepted" | "declined";
  contractId: string | null; // set once accepted
}

export type OfferTerms = { milestones: ProposedMilestone[]; note: string };

// ---- mock mode: shape stored records for the screens
const jobTitle = (jobId: string) => db().posts.find((p) => p.id === jobId)?.title ?? "";

function toProposal(p: DbProposal): Proposal {
  const data = db();
  const u = data.users[p.freelancer];
  const offer = [...data.offers].reverse().find((o) => o.proposalId === p.id);
  return {
    ...p,
    jobTitle: jobTitle(p.jobId),
    freelancer: { username: p.freelancer, jobsPaid: u?.jobsPaid ?? 0, onTimeRate: u?.onTimeRate ?? 0 },
    offerId: offer?.id ?? null,
  };
}

// Has a milestone changed since the version before? (a new milestone counts as changed)
const sameMilestone = (a: ProposedMilestone | undefined, b: ProposedMilestone) =>
  Boolean(a) && a!.title === b.title && a!.amount === b.amount && a!.dueAt.slice(0, 10) === b.dueAt.slice(0, 10) && (a!.deliverables ?? "") === (b.deliverables ?? "");

function toOffer(o: DbOffer): Offer {
  const views: OfferVersionView[] = o.versions.map((v, i) => ({
    number: i + 1, by: v.by, milestones: v.milestones, total: v.total, note: v.note, at: v.at,
    changed: v.milestones.map((m, j) => i > 0 && !sameMilestone(o.versions[i - 1].milestones[j], m)),
  }));
  const latest = o.versions[o.versions.length - 1];
  return {
    id: o.id, jobId: o.jobId, jobTitle: jobTitle(o.jobId), client: o.client, freelancer: o.freelancer,
    milestones: latest.milestones, total: latest.total, fee: feeOn(latest.total), note: latest.note, latestBy: latest.by,
    versions: views.reverse(), status: o.status, contractId: o.contractId,
  };
}
const sumOf = (list: ProposedMilestone[]) => (list.reduce((n, m) => n + Math.round(Number(m.amount) * 100), 0) / 100).toFixed(7);
// ---- end of mock mode

// The client's view: proposals for one of their jobs (declined ones are left out)
export function useProposals(jobId: string) {
  return useQuery({
    queryKey: ["proposals", jobId],
    queryFn: async () => {
      if (useMocks) {
        await delay();
        // Only the client who posted the job sees its proposals
        if (db().posts.find((x) => x.id === jobId)?.client !== currentUser()) throw new Error("not_found");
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
        if (!p || db().posts.find((x) => x.id === p.jobId)?.client !== currentUser()) throw new Error("not_found");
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
        if (!p || db().posts.find((x) => x.id === p.jobId)?.client !== currentUser()) throw new Error("not_found");
        p.status = status;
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
    mutationFn: async ({ milestones, note }: OfferTerms): Promise<Offer> => {
      if (useMocks) {
        await delay(700);
        return sendOfferInMock(proposal.id, { milestones, note });
      }
      return api<Offer>("/offers", { method: "POST", body: { jobId: proposal.jobId, applicationId: proposal.id, milestones, note } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proposals", proposal.jobId] });
      queryClient.invalidateQueries({ queryKey: ["proposal", proposal.id] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// Offers waiting for the signed-in person to answer: a new offer for a freelancer,
// or a counter-offer for either side
export function useMyOffers() {
  return useQuery({
    queryKey: ["my-offers"],
    queryFn: async () => {
      if (useMocks) {
        await delay(300);
        const me = currentUser();
        return db()
          .offers.filter((o) => o.status === "sent" && (o.client === me || o.freelancer === me))
          .filter((o) => o.versions[o.versions.length - 1].by !== me)
          .map(toOffer);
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

// ---- mock mode: the offer rules as plain functions, so tests can run them without React.
// Each one checks the same things the backend must check.

export function sendOfferInMock(proposalId: string, { milestones, note }: OfferTerms): Offer {
  const data = db();
  const client = currentUser() ?? "";
  // Only the job's owner, and only one open offer per proposal
  const proposal = data.proposals.find((x) => x.id === proposalId);
  if (!proposal || data.posts.find((x) => x.id === proposal.jobId)?.client !== client) throw new Error("not_found");
  if (proposal.status !== "pending") throw new Error("An offer has already been sent for this proposal.");
  const offer: DbOffer = {
    id: newId("of"), jobId: proposal.jobId, proposalId, client, freelancer: proposal.freelancer,
    versions: [{ by: client, milestones, total: sumOf(milestones), note, at: new Date().toISOString() }],
    status: "sent", contractId: null,
  };
  data.offers.push(offer);
  proposal.status = "offered";
  addEvent([client, offer.freelancer], jobTitle(proposal.jobId), { kind: "proposal", id: proposalId }, `${named(client)} sent an offer · ${formatPi(sumOf(milestones))} Pi`, "offer");
  save();
  return toOffer(offer);
}

// Only an open offer, only the two people in it, and only the one who didn't send the latest version
function offerToAnswer(id: string): DbOffer {
  const me = currentUser() ?? "";
  const o = db().offers.find((x) => x.id === id);
  if (!o || (o.client !== me && o.freelancer !== me)) throw new Error("not_found");
  if (o.status !== "sent") throw new Error("This offer has already been answered.");
  if (o.versions[o.versions.length - 1].by === me) throw new Error("not_your_turn");
  return o;
}

export function answerOfferInMock(id: string, answer: "accept" | "decline"): Offer {
  const o = offerToAnswer(id);
  if (answer === "accept") acceptInMock(o);
  else {
    o.status = "declined";
    // The client can send a new offer from the same proposal
    const p = db().proposals.find((x) => x.id === o.proposalId);
    if (p) p.status = "pending";
    addEvent([o.client, o.freelancer], jobTitle(o.jobId), { kind: "proposal", id: o.proposalId }, `${named(currentUser() ?? o.freelancer)} declined the offer`, "offer");
  }
  save();
  return toOffer(o);
}

export function counterOfferInMock(id: string, { milestones, note }: OfferTerms): Offer {
  const o = offerToAnswer(id);
  const me = currentUser() ?? "";
  const version: OfferVersion = { by: me, milestones, total: sumOf(milestones), note, at: new Date().toISOString() };
  o.versions.push(version);
  addEvent([o.client, o.freelancer], jobTitle(o.jobId), { kind: "proposal", id: o.proposalId }, `${named(me)} sent a counter-offer · ${formatPi(version.total)} Pi`, "offer");
  save();
  return toOffer(o);
}

// Accepting turns the offer into the contract: its milestones become the agreement.
// The job comes off the board, and the client is asked to fund milestone 1.
function acceptInMock(o: DbOffer) {
  const data = db();
  const contractId = newId("c");
  data.contracts.unshift({
    id: contractId, jobId: o.jobId, title: jobTitle(o.jobId), client: o.client, freelancer: o.freelancer,
    status: "active", reviewed: false,
    // The accepted version is the agreement: its milestones become the contract's
    stages: o.versions[o.versions.length - 1].milestones.map((m, i) => ({
      id: `${contractId}-${i + 1}`, number: i + 1, title: m.title, amount: m.amount, fee: feeOn(m.amount), dueAt: m.dueAt,
      deliverables: m.deliverables, status: i === 0 ? "awaiting_payment" : "upcoming",
    })),
  });
  o.status = "accepted";
  o.contractId = contractId;
  const post = data.posts.find((p) => p.id === o.jobId);
  if (post) post.status = "hired";
  const proposal = data.proposals.find((p) => p.id === o.proposalId);
  if (proposal) proposal.status = "hired";
  // Someone's hired, so everyone else's proposals close and any other offer on this job is withdrawn
  for (const p of data.proposals) if (p.jobId === o.jobId && p.id !== o.proposalId && (p.status === "pending" || p.status === "offered")) p.status = "closed";
  for (const other of data.offers) if (other.jobId === o.jobId && other.id !== o.id && other.status === "sent") other.status = "declined";
  // The conversation moves from the proposal to the contract
  const convo = data.conversations.find((c) => c.link.kind === "proposal" && c.link.id === o.proposalId);
  if (convo) convo.link = { kind: "contract", id: contractId };
  const by = currentUser() ?? o.freelancer;
  addEvent([o.client, o.freelancer], jobTitle(o.jobId), { kind: "contract", id: contractId }, `${named(by)} accepted the offer`, "offer");
}

export function useAnswerOffer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (answer: "accept" | "decline"): Promise<Offer> => {
      if (useMocks) {
        await delay(700);
        return answerOfferInMock(id, answer);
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

// Send back changed terms. Becomes the new latest version; the other person answers it.
export function useCounterOffer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ milestones, note }: OfferTerms): Promise<Offer> => {
      if (useMocks) {
        await delay(700);
        return counterOfferInMock(id, { milestones, note });
      }
      return api<Offer>(`/offers/${id}/counter`, { method: "POST", body: { milestones, note } });
    },
    onSuccess: (offer) => {
      queryClient.setQueryData(["offer", id], offer);
      queryClient.invalidateQueries({ queryKey: ["my-offers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
