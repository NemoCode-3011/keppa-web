import type { Dashboard } from "../types/models";

const hoursFromNow = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

export const mockDashboard: Dashboard = {
  passport: { view: "freelancer", count: 23, onTimeRate: 96, trustCount: 4, verified: true },
  held: "120.0000000",
  waitingOnYou: [
    { jobId: "job-2", stageNumber: 2, action: "check", jobTitle: "Shop flyer", stageTitle: "Final flyer", otherPerson: "Kemi", amount: "50.0000000", startedAt: hoursFromNow(-24), dueAt: hoursFromNow(48) },
    { jobId: "job-1", stageNumber: 3, action: "send", jobTitle: "Brand kit", stageTitle: "Social pack", otherPerson: "Ada", amount: "30.0000000", startedAt: hoursFromNow(-48), dueAt: hoursFromNow(120) },
  ],
  active: [
    { id: "job-1", title: "Brand kit", total: "120.0000000", role: "freelancer", otherPerson: "Ada", stagesPaid: 2, stagesWaiting: 0, stagesTotal: 3 },
    { id: "job-2", title: "Shop flyer", total: "80.0000000", role: "client", otherPerson: "Kemi", stagesPaid: 1, stagesWaiting: 1, stagesTotal: 2 },
  ],
};

// Swap in for a brand-new user to see the first-visit screen
export const mockEmptyDashboard: Dashboard = {
  passport: { view: "freelancer", count: 0, onTimeRate: 0, trustCount: 0, verified: false },
  held: "0",
  waitingOnYou: [],
  active: [],
};

// Pretend the network takes a moment, so loading states get tested too
export const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms));