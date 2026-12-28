import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import { currentUser, db, named, newId, save } from "./mock/db";
import type { Skill } from "./jobBoard";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// ---------- Find freelancers ----------

// Only what Keppa has a record of. No "top rated" or anything we can't prove.
export interface FreelancerCard {
  username: string;
  headline: string;
  skills: Skill[];
  verified: boolean;
  jobsPaid: number;
  onTimeRate: number;
  reviews: number;
  samples: number; // how many work samples they show
}

export function useFreelancers(search: string, skill: Skill | "All") {
  return useQuery({
    queryKey: ["freelancers", search, skill],
    queryFn: async (): Promise<FreelancerCard[]> => {
      if (useMocks) {
        await delay();
        const q = search.trim().toLowerCase();
        return Object.values(db().users)
          .filter((u) => u.type === "freelancer" && u.username !== currentUser())
          .filter((u) => skill === "All" || u.skills.includes(skill))
          .filter((u) => !q || u.username.includes(q) || u.headline.toLowerCase().includes(q) || u.skills.some((s) => s.toLowerCase().includes(q)))
          .map((u) => ({
            username: u.username, headline: u.headline, skills: u.skills, verified: u.verified,
            jobsPaid: u.jobsPaid, onTimeRate: u.onTimeRate, reviews: u.reviews.length, samples: u.samples.length,
          }))
          // Most paid jobs first, so new people still show, just lower down
          .sort((a, b) => b.jobsPaid - a.jobsPaid);
      }
      const params = new URLSearchParams({ q: search, skill });
      return api<FreelancerCard[]>(`/freelancers?${params}`);
    },
  });
}

// ---------- Invitations ----------

export interface Invite {
  id: string;
  jobId: string;
  jobTitle: string;
  budget: string;
  client: string;
  message: string;
  at: string;
}

// The freelancer's invitations for jobs that are still open and they haven't applied to yet
export function useMyInvites() {
  return useQuery({
    queryKey: ["my-invites"],
    queryFn: async (): Promise<Invite[]> => {
      if (useMocks) {
        await delay(200);
        const data = db();
        const me = currentUser();
        return data.invites
          .filter((i) => i.freelancer === me)
          .filter((i) => data.posts.find((p) => p.id === i.jobId)?.status === "open")
          .filter((i) => !data.proposals.some((p) => p.jobId === i.jobId && p.freelancer === me))
          .map((i) => {
            const post = data.posts.find((p) => p.id === i.jobId)!;
            return { id: i.id, jobId: i.jobId, jobTitle: post.title, budget: post.budget, client: i.client, message: i.message, at: i.at };
          });
      }
      return api<Invite[]>("/me/invites");
    },
  });
}

// The client's open jobs, for the invite sheet. Marks the ones this freelancer is already invited to or applied for.
export function useInvitableJobs(freelancer: string) {
  return useQuery({
    queryKey: ["invitable-jobs", freelancer],
    queryFn: async () => {
      if (useMocks) {
        await delay(200);
        const data = db();
        const me = currentUser();
        return data.posts
          .filter((p) => p.client === me && p.status === "open")
          .map((p) => ({
            id: p.id, title: p.title, budget: p.budget,
            taken: data.invites.some((i) => i.jobId === p.id && i.freelancer === freelancer)
              ? ("invited" as const)
              : data.proposals.some((x) => x.jobId === p.id && x.freelancer === freelancer)
                ? ("applied" as const)
                : null,
          }));
      }
      return api<{ id: string; title: string; budget: string; taken: "invited" | "applied" | null }[]>(`/me/jobs/invitable?freelancer=${freelancer}`);
    },
  });
}

export function useSendInvite(freelancer: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ jobId, message }: { jobId: string; message: string }) => {
      if (useMocks) {
        await delay(500);
        const data = db();
        const me = currentUser() ?? "";
        const post = data.posts.find((p) => p.id === jobId);
        if (!post || post.client !== me || post.status !== "open") throw new Error("not_open");
        if (data.invites.some((i) => i.jobId === jobId && i.freelancer === freelancer)) throw new Error("already_invited");
        data.invites.unshift({ id: newId("inv"), jobId, client: me, freelancer, message, at: new Date().toISOString() });
        save();
        return;
      }
      await api(`/jobs/${jobId}/invites`, { method: "POST", body: { freelancer, message } });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["invitable-jobs", freelancer] }),
  });
}

// ---------- Notifications ----------

export interface Note {
  id: string;
  text: string;
  context: string; // the job title
  at: string;
  to: string; // where tapping it goes
  unread: boolean;
}

// Built from the events already written into chats, plus invitations.
// In-app only for now: real push notifications need the backend.
export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async (): Promise<Note[]> => {
      if (useMocks) {
        await delay(150);
        const data = db();
        const me = currentUser() ?? "";
        const seen = data.notesSeenAt[me] ?? "";
        const notes: Note[] = [];
        for (const c of data.conversations) {
          if (!c.members.includes(me)) continue;
          for (const m of c.messages) {
            if (m.kind !== "event" || m.by === me) continue;
            notes.push({ id: m.id, text: m.text, context: c.jobTitle, at: m.at, to: `/messages/${c.id}`, unread: m.at > seen });
          }
        }
        for (const i of data.invites) {
          if (i.freelancer !== me) continue;
          const post = data.posts.find((p) => p.id === i.jobId);
          if (!post) continue;
          notes.push({ id: i.id, text: `${named(i.client)} invited you to apply`, context: post.title, at: i.at, to: `/jobs/${i.jobId}`, unread: i.at > seen });
        }
        return notes.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30);
      }
      return api<Note[]>("/me/notifications");
    },
    refetchInterval: useMocks ? 3000 : 30_000,
  });
}

export function useMarkNotesRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (useMocks) {
        db().notesSeenAt[currentUser() ?? ""] = new Date().toISOString();
        save();
        return;
      }
      await api("/me/notifications/read", { method: "POST" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
}
