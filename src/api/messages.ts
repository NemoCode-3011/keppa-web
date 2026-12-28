import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import { currentUser, db, newId, save, type DbConversation } from "./mock/db";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// A money moment the backend writes into the chat, so both people see the same record
export type EventKind = "offer" | "fund" | "pay" | "pause" | "refund";

export interface Message {
  id: string;
  kind: "text" | "event";
  from: string | null; // username for text, null for events
  by?: string; // events only: who caused it
  text: string;
  event?: EventKind;
  at: string;
}

// Every conversation belongs to one job, and links back to the proposal or the contract
export interface Conversation {
  id: string;
  jobTitle: string;
  other: string; // the other person's username
  link: { kind: "proposal" | "contract"; id: string };
  // Where "View …" in the chat header goes, for this person. Proposal pages are for clients,
  // so a freelancer goes to the offer if there is one, otherwise the job post.
  view: { to: string; label: string };
  last: { text: string; at: string; kind: "text" | "event" } | null;
  unread: boolean;
}

export interface ConversationDetail extends Conversation {
  messages: Message[]; // oldest first
}

export type ReportReason = "pay_outside" | "scam" | "abuse" | "other";

// ---- mock mode: conversations from the demo records, for whoever is signed in
function viewFor(c: DbConversation, me: string): Conversation["view"] {
  if (c.link.kind === "contract") return { to: `/contracts/${c.link.id}`, label: "View job" };
  const data = db();
  const proposal = data.proposals.find((p) => p.id === c.link.id);
  if (data.users[me]?.type === "client") return { to: `/proposals/${c.link.id}`, label: "View proposal" };
  const offer = [...data.offers].reverse().find((o) => o.proposalId === c.link.id);
  if (offer?.contractId) return { to: `/contracts/${offer.contractId}`, label: "View job" };
  if (offer) return { to: `/offers/${offer.id}`, label: "View offer" };
  return { to: `/jobs/${proposal?.jobId ?? ""}`, label: "View job post" };
}

function toConversation(c: DbConversation, me: string): ConversationDetail {
  const last = c.messages.at(-1) ?? null;
  const seen = c.readAt[me] ?? "";
  return {
    id: c.id, jobTitle: c.jobTitle, other: c.members.find((m) => m !== me) ?? c.members[0], link: c.link, view: viewFor(c, me),
    last: last ? { text: last.text, at: last.at, kind: last.kind } : null,
    unread: Boolean(last && last.from !== me && last.at > seen),
    messages: c.messages,
  };
}
const mine = (me: string) => db().conversations.filter((c) => c.members.includes(me));
// ---- end of mock mode

export function useConversations() {
  return useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      if (useMocks) {
        await delay(300);
        const me = currentUser() ?? "";
        return mine(me)
          .map((c) => toConversation(c, me) as Conversation)
          .sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? ""));
      }
      return api<Conversation[]>("/conversations");
    },
    refetchInterval: 30_000,
  });
}

// One conversation. Checks for new messages every 10 seconds while it's open.
export function useConversation(id: string) {
  return useQuery({
    queryKey: ["conversation", id],
    queryFn: async () => {
      if (useMocks) {
        await delay(200);
        const me = currentUser() ?? "";
        const c = mine(me).find((x) => x.id === id);
        if (!c) throw new Error("not_found");
        c.readAt[me] = new Date().toISOString();
        save();
        return structuredClone(toConversation(c, me));
      }
      return api<ConversationDetail>(`/conversations/${id}/messages`);
    },
    refetchInterval: 10_000,
    retry: false,
  });
}

export function useSendMessage(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (text: string) => {
      if (useMocks) {
        await delay(250);
        const me = currentUser() ?? "";
        const c = mine(me).find((x) => x.id === id);
        c?.messages.push({ id: newId("m"), kind: "text", from: me, text, at: new Date().toISOString() });
        if (c) c.readAt[me] = new Date().toISOString();
        save();
        return;
      }
      await api(`/conversations/${id}/messages`, { method: "POST", body: { body: text } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversation", id] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

// Open the conversation for a proposal or a contract, creating it the first time
export function useOpenConversation() {
  return useMutation({
    mutationFn: async (input: { kind: "proposal" | "contract"; id: string; other: string; jobTitle: string }): Promise<string> => {
      if (useMocks) {
        await delay(200);
        const me = currentUser() ?? "";
        const found = mine(me).find((c) => c.link.kind === input.kind && c.link.id === input.id);
        if (found) return found.id;
        const c: DbConversation = {
          id: newId("cv"), jobTitle: input.jobTitle, members: [me, input.other],
          link: { kind: input.kind, id: input.id }, messages: [], readAt: {},
        };
        db().conversations.unshift(c);
        save();
        return c.id;
      }
      const res = await api<{ id: string }>("/conversations", { method: "POST", body: { kind: input.kind, id: input.id } });
      return res.id;
    },
  });
}

export function useReport() {
  return useMutation({
    mutationFn: async (input: { username: string; conversationId: string; reason: ReportReason; details: string }) => {
      if (useMocks) {
        await delay(400);
        db().reports.push({
          id: newId("rp"), by: currentUser() ?? "", about: input.username, conversationId: input.conversationId,
          reason: input.reason, details: input.details, at: new Date().toISOString(),
        });
        save();
        return;
      }
      await api("/reports", { method: "POST", body: input });
    },
  });
}
