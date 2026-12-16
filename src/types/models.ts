// Mirrors the API contract. If the backend changes a shape, change it here first.

export interface User {
  id: string;
  username: string;
  isNew: boolean; // true on the very first sign-in, so we can issue the passport
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}

export type Role = "freelancer" | "client";

// Something the signed-in person needs to do now
export interface WaitingItem {
  jobId: string;
  stageNumber: number;
  action: "check" | "send"; // check = client reviews work, send = freelancer delivers
  jobTitle: string;
  amount: string; // 7-decimal string from the backend, e.g. "50.0000000"
  startedAt: string; // when the clock started (delivery, or stage start)
  dueAt: string; // auto-release time for "check", deadline for "send"
}

export interface JobSummary {
  id: string;
  title: string;
  total: string;
  role: Role;
  otherPerson: string;
  stagesPaid: number;
  stagesWaiting: number; // delivered and waiting for the client
  stagesTotal: number;
}

// The top card. Freelancers see jobs paid, clients see people they've paid.
export interface PassportSummary {
  view: Role;
  count: number;
  onTimeRate: number; // 0 to 100
  trustCount: number;
  verified: boolean; // only true if Pi's API confirms KYC
}

export interface Dashboard {
  passport: PassportSummary;
  held: string; // Pi held in active jobs, for this person
  waitingOnYou: WaitingItem[];
  active: JobSummary[];
}