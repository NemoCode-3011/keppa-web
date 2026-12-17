import { useMutation, useQueryClient, useQuery  } from "@tanstack/react-query";
import { api } from "./client";
import { delay, mockDashboard, mockEmptyDashboard } from "./mocks";
import type { Dashboard } from "../types/models";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

async function getDashboard(): Promise<Dashboard> {
  if (useMocks) {
    await delay();
    return import.meta.env.VITE_MOCK_USER === "returning" ? mockDashboard : mockEmptyDashboard;
  }
  return api<Dashboard>("/jobs");
}

export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboard,
    refetchInterval: 60_000, // keep the countdowns and statuses fresh
  });
}



export interface NewJobInput {
  title: string;
  clientName: string;
  stages: { title: string; amount: string; dueAt: string }[];
}

interface CreatedJob {
  id: string;
  shareSlug: string;
}

async function createJob(input: NewJobInput): Promise<CreatedJob> {
  if (useMocks) {
    await delay();
    return { id: "job-new", shareSlug: "brand-kit" };
  }
  return api<CreatedJob>("/jobs", { method: "POST", body: input });
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createJob,
    // The dashboard should show the new job next time it's opened
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
  });
}