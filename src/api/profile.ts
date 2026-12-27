import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import type { Skill } from "./jobBoard";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// Which side of Keppa someone is using right now. One account can do both.
export type Mode = "working" | "hiring";

export interface MyProfile {
  mode: Mode;
  skills: Skill[];
  otherSkill: string; // their own words when they picked "Other", e.g. "translation"
}

// Mock mode keeps the profile until the page reloads
let mockProfile: MyProfile = { mode: "working", skills: [], otherSkill: "" };

async function getMyProfile(): Promise<MyProfile> {
  if (useMocks) {
    await delay(200);
    return mockProfile;
  }
  return api<MyProfile>("/me/profile");
}

async function saveMyProfile(changes: Partial<MyProfile>): Promise<MyProfile> {
  if (useMocks) {
    await delay(300);
    mockProfile = { ...mockProfile, ...changes };
    return mockProfile;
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
    onSuccess: (profile) => queryClient.setQueryData(["my-profile"], profile),
  });
}
