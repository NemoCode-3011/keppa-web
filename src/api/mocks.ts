import type { Dashboard } from "../types/models";

const hoursFromNow = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

export const mockWorking: Dashboard = {
  mode: "working",
  passport: { view: "freelancer", count: 23, onTimeRate: 96, trustCount: 4, verified: true },
  held: "300.0000000",
  waitingOnYou: [
    { jobId: "job-1", stageNumber: 1, action: "send", jobTitle: "Brand kit for a bakery", stageTitle: "Logo", otherPerson: "Ada", amount: "300.0000000", startedAt: hoursFromNow(-24), dueAt: hoursFromNow(72) },
  ],
  active: [
    { id: "job-1", title: "Brand kit for a bakery", total: "900.0000000", role: "freelancer", otherPerson: "Ada", stagesPaid: 0, stagesWaiting: 0, stagesTotal: 3 },
  ],
  proposals: [
    { id: "my-prop-1", jobId: "post-2", jobTitle: "Landing page for a tutoring app", total: "1400.0000000", status: "sent" },
    { id: "my-prop-2", jobId: "post-3", jobTitle: "Edit 40 product photos", total: "600.0000000", status: "declined" },
  ],
  posts: [],
};

export const mockHiring: Dashboard = {
  mode: "hiring",
  passport: { view: "client", count: 1, onTimeRate: 100, trustCount: 0, verified: false },
  held: "400.0000000",
  waitingOnYou: [
    { jobId: "job-1", stageNumber: 2, action: "fund", jobTitle: "Shop flyer", stageTitle: "Final flyer", otherPerson: "Kola", amount: "300.0000000", startedAt: hoursFromNow(-2), dueAt: hoursFromNow(120) },
  ],
  active: [
    { id: "job-1", title: "Shop flyer", total: "500.0000000", role: "client", otherPerson: "Kola", stagesPaid: 1, stagesWaiting: 0, stagesTotal: 2 },
    { id: "job-2", title: "Menu photos", total: "400.0000000", role: "client", otherPerson: "Ife", stagesPaid: 0, stagesWaiting: 0, stagesTotal: 1 },
  ],
  proposals: [],
  posts: [{ id: "post-8", title: "Flyer for my phone repair shop", budget: "500.0000000", postedAt: daysAgo(1), proposals: 3 }],
};

// A brand-new user: nothing anywhere yet
export const mockEmpty = (mode: Dashboard["mode"]): Dashboard => ({
  mode,
  passport: { view: mode === "hiring" ? "client" : "freelancer", count: 0, onTimeRate: 0, trustCount: 0, verified: false },
  held: "0",
  waitingOnYou: [],
  active: [],
  proposals: [],
  posts: [],
});

// Pretend the network takes a moment, so loading states get tested too
export const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms));