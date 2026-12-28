// The demo database for mock mode. Every api/*.ts file reads and writes these lists,
// so a job, proposal, offer or contract exists in one place only.
//
// It's saved in the browser (localStorage), so it survives reloads, and every tab shares it:
// open one tab as @tunde and another as @ada and each sees what the other does.
// Which demo account a tab is signed in as is kept per tab (sessionStorage).
//
// None of this is real. No Pi moves in mock mode, and the app shows a "Demo" tag.

import type { ProposedMilestone, Skill } from "../jobBoard";
import type { JobStage } from "../jobs";
import type { Message, EventKind, ReportReason } from "../messages";
import { feeOn } from "../../lib/fees";

export type AccountType = "freelancer" | "client";

export interface DbUser {
  username: string;
  type: AccountType | null; // null until they pick, then it never changes
  since: string;
  skills: Skill[];
  otherSkill: string;
  headline: string; // one line about their work, shown on their profile and in Find freelancers
  verified: boolean; // Pi account check only, says nothing about their work
  // Demo history that existed before the demo starts
  jobsPaid: number;
  onTimeRate: number;
  clientPaidJobs: number;
  stamps: { paidAt: string; onTime: boolean }[];
  reviews: { from: string; jobsPaid: number; text: string }[];
  samples: DbSample[]; // up to 6, in the order they show
  finished: { id: string; title: string; otherPerson: string; total: string }[];
}

// A piece of work the freelancer wants clients to see. Anyone can add one, so it only
// counts as "Paid on Keppa" when it points at a finished Keppa contract of theirs.
export interface DbSample {
  id: string;
  title: string;
  about: string;
  skill: Skill;
  link: string;
  contractId: string | null;
}

export interface DbPost {
  id: string;
  client: string;
  title: string;
  description: string;
  skill: Skill;
  budget: string;
  deadline: string;
  postedAt: string;
  status: "open" | "hired" | "closed"; // hired or closed: off the board
}

export interface DbProposal {
  id: string;
  jobId: string;
  freelancer: string;
  coverLetter: string;
  paidBy: "project" | "milestone";
  milestones: ProposedMilestone[];
  total: string;
  status: "pending" | "declined" | "offered" | "hired" | "closed"; // closed: the client closed the job
  sentAt: string;
}

// One round of an offer. The client sends the first; after that either side can counter.
export interface OfferVersion {
  by: string; // who sent this version
  milestones: ProposedMilestone[];
  total: string;
  note: string;
  at: string;
}

export interface DbOffer {
  id: string;
  jobId: string;
  proposalId: string;
  client: string;
  freelancer: string;
  versions: OfferVersion[]; // oldest first; only the last one can be accepted
  status: "sent" | "accepted" | "declined";
  contractId: string | null;
}

export interface DbContract {
  id: string;
  jobId: string;
  title: string;
  client: string;
  freelancer: string;
  status: "active" | "done" | "cancelled";
  stages: JobStage[];
  reviewed: boolean;
}

export interface DbConversation {
  id: string;
  jobTitle: string;
  members: [string, string];
  link: { kind: "proposal" | "contract"; id: string };
  messages: Message[];
  readAt: Record<string, string>; // username → when they last opened it
}

// A client asking a freelancer to apply for one of their jobs. It doesn't skip the proposal.
export interface DbInvite {
  id: string;
  jobId: string;
  client: string;
  freelancer: string;
  message: string;
  at: string;
}

export interface Db {
  version: number;
  users: Record<string, DbUser>;
  posts: DbPost[];
  proposals: DbProposal[];
  offers: DbOffer[];
  contracts: DbContract[];
  conversations: DbConversation[];
  invites: DbInvite[];
  notesSeenAt: Record<string, string>; // per user: when they last opened their notifications
  reports: { id: string; by: string; about: string; conversationId: string; reason: ReportReason; details: string; at: string }[];
}

export const DB_KEY = "keppa-demo-v1";
const USER_KEY = "keppa-demo-user";
const VERSION = 5; // bump when the starting story changes, so old demo data is replaced (5: work samples)

let cache: Db | null = null;

// The demo database, loaded once per page and kept in step with other tabs
export function db(): Db {
  if (cache) return cache;
  try {
    const saved = localStorage.getItem(DB_KEY);
    const parsed = saved ? (JSON.parse(saved) as Db) : null;
    cache = parsed && parsed.version === VERSION ? parsed : seed();
  } catch {
    // Private browsing or storage switched off: still works, just won't survive a reload
    cache = seed();
  }
  return cache;
}

export function save() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db()));
  } catch {
    // Nothing to do: the demo carries on in memory
  }
}

// Another tab changed the demo: read it again next time
export function forgetCache() {
  cache = null;
}

// Back to the starting story, for every tab
export function resetDemo() {
  cache = seed();
  save();
}

// The demo account this tab is signed in as
export function currentUser(): string | null {
  try {
    return sessionStorage.getItem(USER_KEY);
  } catch {
    return null;
  }
}

export function setCurrentUser(username: string | null) {
  try {
    if (username) sessionStorage.setItem(USER_KEY, username);
    else sessionStorage.removeItem(USER_KEY);
  } catch {
    // Ignore: the tab just won't remember
  }
}

// A fresh demo account that goes through first sign-in like a real new user
export function createNewDemoUser(): string {
  const username = `pioneer${Math.floor(1000 + Math.random() * 9000)}`;
  db().users[username] = person(username, null, 0);
  save();
  return username;
}

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
export const named = (username: string) => username.charAt(0).toUpperCase() + username.slice(1);

// The money moments the backend will write into the chat. Creates the conversation if needed.
export function addEvent(
  members: [string, string],
  jobTitle: string,
  link: DbConversation["link"],
  text: string,
  event: EventKind,
  by: string | null = currentUser(), // who caused it, so they don't get notified about their own action
) {
  const data = db();
  let convo = data.conversations.find((c) => c.link.kind === link.kind && c.link.id === link.id);
  if (!convo) {
    convo = { id: newId("cv"), jobTitle, members, link, messages: [], readAt: {} };
    data.conversations.unshift(convo);
  }
  convo.messages.push({ id: newId("m"), kind: "event", from: null, by: by ?? undefined, text, event, at: new Date().toISOString() });
}

// ---------------------------------------------------------------
// The starting story: Ada runs a bakery and hires Tunde, a designer
// ---------------------------------------------------------------

const days = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
const hours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
const pi = (n: number) => n.toFixed(7);

function person(username: string, type: AccountType | null, monthsAgo: number, extra: Partial<DbUser> = {}): DbUser {
  return {
    username, type, since: days(-30 * monthsAgo), skills: [], otherSkill: "", headline: "", verified: false,
    jobsPaid: 0, onTimeRate: 0, clientPaidJobs: 0, stamps: [], reviews: [], samples: [], finished: [], ...extra,
  };
}

function stage(id: string, number: number, title: string, amount: number, dueIn: number, status: JobStage["status"], extra: Partial<JobStage> = {}): JobStage {
  return { id, number, title, amount: pi(amount), fee: feeOn(amount), dueAt: days(dueIn), status, ...extra };
}

function seed(): Db {
  const tundeStamps = [0, 3, 20, 33, 45, 60].map((d, i) => ({ paidAt: days(-d), onTime: i !== 2 }));

  const users: Record<string, DbUser> = {
    tunde: person("tunde", "freelancer", 2, {
      skills: ["Design"], headline: "Brand kits and menus for food businesses", verified: true, jobsPaid: 23, onTimeRate: 96, stamps: tundeStamps,
      samples: [
        { id: "smp-poster", title: "Event poster for Kemi's shop", about: "Poster and WhatsApp image", skill: "Design", link: "https://www.behance.net/", contractId: "c-poster" },
        { id: "smp-church", title: "Church harvest poster", about: "A3 poster and Instagram post", skill: "Design", link: "https://drive.google.com/", contractId: null },
      ],
      reviews: [
        { from: "Kemi", jobsPaid: 4, text: "Fast, clear, and sent every milestone on time." },
        { from: "Musa", jobsPaid: 2, text: "Would hire again." },
      ],
      finished: [
        { id: "old-1", title: "App icons", otherPerson: "Musa", total: pi(600) },
      ],
    }),
    ada: person("ada", "client", 2, { verified: true, clientPaidJobs: 12, jobsPaid: 0 }),
    kola: person("kola", "freelancer", 5, { skills: ["Design"], headline: "Flyers and social posts for shops", verified: true, jobsPaid: 18, onTimeRate: 94, stamps: tundeStamps.slice(0, 4) }),
    bisi: person("bisi", "freelancer", 0, { skills: ["Design"], headline: "New designer, quick on small jobs" }),
    ife: person("ife", "freelancer", 3, { skills: ["Design"], headline: "Logos and packaging", jobsPaid: 7, onTimeRate: 100, stamps: tundeStamps.slice(0, 3) }),
    dayo: person("dayo", "freelancer", 4, { skills: ["Writing"], headline: "Product descriptions and website copy", verified: true, jobsPaid: 11, onTimeRate: 91, stamps: tundeStamps.slice(0, 4) }),
    zainab: person("zainab", "freelancer", 7, { skills: ["Code"], headline: "Small business websites in React", verified: true, jobsPaid: 15, onTimeRate: 100, stamps: tundeStamps.slice(0, 5) }),
    emeka: person("emeka", "freelancer", 1, { skills: ["Video"], headline: "Short ads for WhatsApp and Instagram", jobsPaid: 3, onTimeRate: 67, stamps: tundeStamps.slice(0, 2) }),
    ngozi: person("ngozi", "freelancer", 2, { skills: ["Marketing", "Writing"], headline: "Instagram pages for local brands", verified: true, jobsPaid: 6, onTimeRate: 100, stamps: tundeStamps.slice(0, 3) }),
    kemi: person("kemi", "client", 6, { verified: true, clientPaidJobs: 4 }),
    segun: person("segun", "client", 0),
    funmi: person("funmi", "client", 4, { clientPaidJobs: 9 }),
    chidi: person("chidi", "client", 2, { clientPaidJobs: 2 }),
    bola: person("bola", "client", 3, { clientPaidJobs: 6 }),
    tola: person("tola", "client", 2, { clientPaidJobs: 3 }),
  };

  const post = (id: string, client: string, title: string, skill: Skill, budget: number, dueIn: number, postedHoursAgo: number, description: string, status: DbPost["status"] = "open"): DbPost =>
    ({ id, client, title, description, skill, budget: pi(budget), deadline: days(dueIn), postedAt: hours(-postedHoursAgo), status });

  const posts: DbPost[] = [
    post("job-bakery", "ada", "Brand kit for a bakery", "Design", 900, 21, 30, "A logo, colours and a menu design for a small bakery. I'll send photos of the shop and our old sign."),
    post("job-flyer", "ada", "Flyer for the bakery's opening day", "Design", 500, 12, 20, "A one-page flyer for WhatsApp and printing, with our opening offers and a small map."),
    post("job-landing", "kemi", "Landing page for a tutoring app", "Code", 1500, 10, 26, "One page that explains the app, shows prices and has a sign-up form. I have the text and screenshots ready."),
    post("job-photos", "segun", "Edit 40 product photos", "Design", 600, 5, 50, "40 photos of shoes and bags. Clean white background, same size, ready for Instagram and our website."),
    post("job-blog", "funmi", "Write 5 blog posts about saving money", "Writing", 700, 14, 60, "Five posts of about 800 words each, for young people starting to save. Simple language, no jargon."),
    post("job-ad", "chidi", "30-second ad for a phone shop", "Video", 1200, 8, 75, "A 30-second video ad for WhatsApp status and Instagram. I'll send product clips."),
    post("job-checkout", "bola", "Fix checkout bugs on a small store", "Code", 800, 3, 96, "Some customers can't finish paying on our small online store. Find out why and fix it."),
    post("job-insta", "tola", "Run Instagram for a hair salon for a month", "Marketing", 1000, 30, 30, "Post 3 times a week for a month, reply to comments and suggest ideas. We'll send photos each week."),
    post("job-shopflyer", "kemi", "Shop flyer", "Design", 500, 6, 24 * 9, "A flyer for Kemi's shop, in two steps.", "hired"),
  ];

  const ms = (title: string, amount: number, dueIn: number, deliverables: string) => ({ title, amount: pi(amount), dueAt: days(dueIn), deliverables });
  const bakeryPlan = [
    ms("Logo", 300, 7, "Logo in PNG and SVG, 2 rounds of changes"),
    ms("Colours and fonts", 200, 12, "Colour palette and 2 fonts, in a one-page guide"),
    ms("Menu design", 400, 19, "A one-page menu, print and WhatsApp versions"),
  ];

  const proposals: DbProposal[] = [
    { id: "pr-bakery", jobId: "job-bakery", freelancer: "tunde", coverLetter: "I've done brand kits for 3 food shops. I'll send first logo ideas in 4 days, then colours, then the menu.", paidBy: "milestone", milestones: bakeryPlan, total: pi(900), status: "offered", sentAt: hours(-28) },
    { id: "pr-kola", jobId: "job-flyer", freelancer: "kola", coverLetter: "I've made flyers for 6 shops in the last year. Two layouts in 2 days, then I polish the one you pick. Print and WhatsApp versions included.", paidBy: "milestone", milestones: [ms("Two layouts", 200, 3, "Two flyer layouts to choose from"), ms("Final flyer and print file", 300, 7, "Final flyer, print file and WhatsApp image")], total: pi(500), status: "pending", sentAt: hours(-10) },
    { id: "pr-bisi", jobId: "job-flyer", freelancer: "bisi", coverLetter: "I'm a designer starting out. I made flyers for friends' shops, and I'd love to do this one well. I can finish in 5 days.", paidBy: "project", milestones: [ms("Flyer for the bakery's opening day", 450, 5, "One flyer, print and WhatsApp versions")], total: pi(450), status: "pending", sentAt: hours(-14) },
    { id: "pr-ife", jobId: "job-flyer", freelancer: "ife", coverLetter: "Simple, bold and easy to read on a small screen. I'll add a QR code to your WhatsApp. One round of changes included.", paidBy: "project", milestones: [ms("Flyer for the bakery's opening day", 600, 6, "One flyer with a WhatsApp QR code, one round of changes")], total: pi(600), status: "pending", sentAt: hours(-18) },
    { id: "pr-landing", jobId: "job-landing", freelancer: "tunde", coverLetter: "I design and build simple landing pages. I can finish in 8 days.", paidBy: "project", milestones: [ms("Landing page for a tutoring app", 1400, 8, "A live one-page site with a sign-up form")], total: pi(1400), status: "pending", sentAt: hours(-20) },
    { id: "pr-photos", jobId: "job-photos", freelancer: "tunde", coverLetter: "I can edit all 40 in 3 days.", paidBy: "project", milestones: [ms("Edit 40 product photos", 600, 3, "40 edited photos on a white background")], total: pi(600), status: "declined", sentAt: hours(-40) },
    { id: "pr-shop", jobId: "job-shopflyer", freelancer: "tunde", coverLetter: "Happy to help.", paidBy: "milestone", milestones: [ms("Two layouts", 200, -3, "Two layouts"), ms("Final flyer", 300, 3, "Final flyer and print file")], total: pi(500), status: "hired", sentAt: days(-9) },
  ];

  const offers: DbOffer[] = [
    {
      id: "of-bakery", jobId: "job-bakery", proposalId: "pr-bakery", client: "ada", freelancer: "tunde", status: "sent", contractId: null,
      versions: [{ by: "ada", milestones: bakeryPlan, total: pi(900), note: "Green and gold, like our old sign, please.", at: hours(-2) }],
    },
    {
      id: "of-shop", jobId: "job-shopflyer", proposalId: "pr-shop", client: "kemi", freelancer: "tunde", status: "accepted", contractId: "c-shop",
      versions: [{ by: "kemi", milestones: [ms("Two layouts", 200, -3, "Two layouts"), ms("Final flyer", 300, 3, "Final flyer and print file")], total: pi(500), note: "", at: days(-8) }],
    },
  ];

  const contracts: DbContract[] = [
    // Finished before the demo starts, so Tunde has a sample that's paid on Keppa
    {
      id: "c-poster", jobId: "job-poster", title: "Event poster", client: "kemi", freelancer: "tunde", status: "done", reviewed: true,
      stages: [
        stage("ms-poster-1", 1, "Poster draft", 200, -40, "paid", { paidAt: days(-38), deliverables: "Poster draft" }),
        stage("ms-poster-2", 2, "Final poster", 200, -33, "paid", { paidAt: days(-33), deliverables: "Final poster and WhatsApp image" }),
      ],
    },
    {
      id: "c-shop", jobId: "job-shopflyer", title: "Shop flyer", client: "kemi", freelancer: "tunde", status: "active", reviewed: false,
      stages: [
        stage("ms-shop-1", 1, "Two layouts", 200, -3, "paid", { paidAt: days(-2), deliverables: "Two layouts" }),
        stage("ms-shop-2", 2, "Final flyer", 300, 3, "in_progress", { deliverables: "Final flyer and print file" }),
      ],
    },
  ];

  const text = (from: string, body: string, at: string): Message => ({ id: newId("m"), kind: "text", from, text: body, at });
  const event = (body: string, kind: EventKind, at: string, by?: string): Message => ({ id: newId("m"), kind: "event", from: null, by, text: body, event: kind, at });

  const conversations: DbConversation[] = [
    {
      id: "cv-bakery", jobTitle: "Brand kit for a bakery", members: ["ada", "tunde"], link: { kind: "proposal", id: "pr-bakery" }, readAt: {},
      messages: [
        text("ada", "Hi Tunde, your proposal looks good. Can you do green and gold, like our old sign?", hours(-6)),
        text("tunde", "Yes, green and gold works. I'll start as soon as milestone 1 is funded.", hours(-5)),
        event("Ada sent an offer · 900 Pi", "offer", hours(-2), "ada"),
      ],
    },
    {
      id: "cv-flyer", jobTitle: "Flyer for the bakery's opening day", members: ["ada", "kola"], link: { kind: "proposal", id: "pr-kola" }, readAt: {},
      messages: [text("kola", "Hello Ada, happy to add the map at no extra cost.", hours(-1))],
    },
    {
      id: "cv-shop", jobTitle: "Shop flyer", members: ["kemi", "tunde"], link: { kind: "contract", id: "c-shop" }, readAt: { tunde: hours(-1) },
      messages: [
        event("Kemi paid Tunde 200 Pi for milestone 1", "pay", days(-2), "kemi"),
        event("Milestone 2 funded · 300 Pi", "fund", days(-2), "kemi"),
        text("kemi", "Love the layouts. Go with the second one.", days(-2)),
      ],
    },
  ];

  // Ada invited Tunde to her flyer job, so the freelancer side shows an invite from the start
  const invites: DbInvite[] = [
    { id: "inv-flyer", jobId: "job-flyer", client: "ada", freelancer: "tunde", message: "Loved your bakery menus. Would you apply?", at: hours(-3) },
  ];

  return { version: VERSION, users, posts, proposals, offers, contracts, conversations, invites, notesSeenAt: { ada: hours(-12), tunde: hours(-12) }, reports: [] };
}

// How many proposals a job shows: the same number on the board, on Home and on the proposals list.
// Declined ones are left out, because the client's list hides them.
export const proposalCount = (jobId: string) => db().proposals.filter((x) => x.jobId === jobId && x.status !== "declined").length;
