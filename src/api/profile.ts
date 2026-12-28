import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import { currentUser, db, save } from "./mock/db";
import type { Skill } from "./jobBoard";
import type { AccountType, User } from "../types/models";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

export interface MyProfile {
  type: AccountType | null; // chosen once at sign-up, then fixed
  skills: Skill[];
  otherSkill: string; // their own words when they picked "Other", e.g. "translation"
  headline: string; // one line about their work, max 80 characters
}

async function getMyProfile(): Promise<MyProfile> {
  if (useMocks) {
    await delay(150);
    const u = db().users[currentUser() ?? ""];
    return { type: u?.type ?? null, skills: u?.skills ?? [], otherSkill: u?.otherSkill ?? "", headline: u?.headline ?? "" };
  }
  return api<MyProfile>("/me/profile");
}

async function saveMyProfile(changes: Partial<MyProfile>): Promise<MyProfile> {
  if (useMocks) {
    await delay(300);
    const u = db().users[currentUser() ?? ""];
    if (!u) throw new Error("signed_out");
    // The account type is set once and never changed, the same rule the backend enforces
    if (changes.type && u.type && changes.type !== u.type) throw new Error("You can't change your account type.");
    if (changes.type && !u.type) u.type = changes.type;
    if (changes.skills) u.skills = changes.skills;
    if (changes.otherSkill !== undefined) u.otherSkill = changes.otherSkill;
    if (changes.headline !== undefined) u.headline = changes.headline.slice(0, 80);
    save();
    return { type: u.type, skills: u.skills, otherSkill: u.otherSkill, headline: u.headline };
  }
  return api<MyProfile>("/me/profile", { method: "PUT", body: changes });
}

export function useMyProfile() {
  return useQuery({ queryKey: ["my-profile"], queryFn: getMyProfile, staleTime: Infinity });
}

export function useSaveProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveMyProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(["my-profile"], profile);
      queryClient.invalidateQueries({ queryKey: ["my-passport"] });
      // Keep the signed-in user's type in step, so role checks see it straight away
      queryClient.setQueryData<User>(["me"], (me) => (me ? { ...me, type: profile.type, isNew: false } : me));
    },
  });
}
