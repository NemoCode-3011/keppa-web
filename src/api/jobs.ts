import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { delay, mockDashboard, mockEmptyDashboard } from "./mocks";
import type { Dashboard } from "../types/models";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

async function getDashboard(): Promise<Dashboard> {
  if (useMocks) {
    await delay();
    return mockEmptyDashboard // switch to mockEmptyDashboard to see the first visit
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