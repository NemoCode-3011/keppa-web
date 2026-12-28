// Mirrors the API contract. If the backend changes a shape, change it here first.

export type AccountType = "freelancer" | "client";

export interface User {
  id: string;
  username: string;
  isNew: boolean; // true on the very first sign-in, so we can issue the passport
  type: AccountType | null; // chosen once at sign-up, never switched
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}

export type Role = "freelancer" | "client";

// Something the signed-in person needs to do now
export interface WaitingItem {
  jobId: string;
  stageNumber: number;
  action: "check" | "send" | "fund"; // check = client reviews work, send = freelancer delivers, fund = client pays for the next milestone
  jobTitle: string;
  stageTitle: string; // what this part of the job is called, e.g. "Logo"
  otherPerson: string; // the client (for "send") or the freelancer (for "check")
  amount: string; // 7-decimal string from the backend, e.g. "300.0000000"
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

// A proposal the freelancer sent, and where it stands
export interface MyProposal {
  id: string;
  jobId: string;
  jobTitle: string;
  total: string;
  status: "sent" | "offer" | "hired" | "declined" | "closed";
}

// A job the client posted that's still taking proposals.
// Once someone is hired it leaves this list and shows up in "active" instead.
export interface MyPost {
  id: string;
  title: string;
  budget: string;
  postedAt: string;
  proposals: number;
}

// Home for one account. Freelancer: your jobs and proposals. Client: your hires and posts.
export interface Dashboard {
  type: AccountType;
  passport: PassportSummary;
  held: string; // Pi safe with Keppa in this person's running jobs
  waitingOnYou: WaitingItem[];
  active: JobSummary[]; // your jobs (working) or your hires (hiring)
  proposals: MyProposal[]; // freelancers only
  posts: MyPost[]; // clients only
}