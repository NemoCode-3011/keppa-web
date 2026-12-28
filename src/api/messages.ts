import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// A money moment the backend writes into the chat, so both people see the same record
export type EventKind = "offer" | "fund" | "pay" | "pause" | "refund";

export interface Message {
  id: string;
  kind: "text" | "event";
  from: string | null; // username for text, null for events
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
  last: { text: string; at: string; kind: "text" | "event" } | null;
  unread: boolean;
}

export interface ConversationDetail extends Conversation {
  messages: Message[]; // oldest first
}

export type ReportReason = "pay_outside" | "scam" | "abuse" | "other";

// ---- mock mode
const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const mockConversations: ConversationDetail[] = [
  {
    id: "conv-1", jobTitle: "Flyer for my phone repair shop", other: "kola", link: { kind: "proposal", id: "prop-1" }, last: null, unread: true,
    messages: [
      { id: "m1", kind: "text", from: "tunde", text: "Hi Kola, can you add a small map to the flyer?", at: minsAgo(30) },
      { id: "m2", kind: "text", from: "kola", text: "Yes, I can add the map. Same price.", at: minsAgo(2) },
    ],
  },
  {
    id: "conv-2", jobTitle: "Brand kit for a bakery", other: "ada", link: { kind: "contract", id: "job-1" }, last: null, unread: false,
    messages: [
      { id: "m3", kind: "event", from: null, text: "Ada sent you an offer · 900 Pi", event: "offer", at: minsAgo(60 * 26) },
      { id: "m4", kind: "text", from: "ada", text: "Happy to have you on this. Green and gold, like the old sign.", at: minsAgo(60 * 25) },
      { id: "m5", kind: "event", from: null, text: "Milestone 1 funded · 300 Pi", event: "fund", at: minsAgo(60 * 24) },
    ],
  },
];

// The list shows the newest message of each conversation
function summary(c: ConversationDetail): Conversation {
  const last = c.messages.at(-1);
  return { ...c, last: last ? { text: last.text, at: last.at, kind: last.kind } : null };
}
// ---- end of mock mode

export function useConversations() {
  return useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      if (useMocks) {
        await delay(300);
        return mockConversations.map(summary).sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? ""));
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
        const c = mockConversations.find((x) => x.id === id);
        if (!c) throw new Error("not_found");
        c.unread = false;
        return structuredClone(summary(c) as ConversationDetail);
      }
      return api<ConversationDetail>(`/conversations/${id}/messages`);
    },
    refetchInterval: 10_000,
    retry: false,
  });
}

export function useSendMessage(id: string, me: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (text: string) => {
      if (useMocks) {
        await delay(250);
        const c = mockConversations.find((x) => x.id === id);
        c?.messages.push({ id: "m" + Date.now(), kind: "text", from: me, text, at: new Date().toISOString() });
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
        const found = mockConversations.find((c) => c.link.kind === input.kind && c.link.id === input.id);
        if (found) return found.id;
        const c: ConversationDetail = {
          id: "conv-" + Date.now(), jobTitle: input.jobTitle, other: input.other,
          link: { kind: input.kind, id: input.id }, last: null, unread: false, messages: [],
        };
        mockConversations.unshift(c);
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
        return;
      }
      await api("/reports", { method: "POST", body: input });
    },
  });
}
