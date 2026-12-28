import { MIN_STAGE_PI } from "./rules";

// Shared by the proposal and offer forms

// A milestone while it's being typed. Amounts and dates stay as typed text until it's sent.
export type MilestoneDraft = { title: string; amount: string; date: string };

// Dates from the date picker look like "2026-12-24"
export const today = () => new Date().toISOString().slice(0, 10);
export const priceFormat = /^\d+(\.\d{1,2})?$/;
export const cents = (p: string) => (priceFormat.test(p.trim()) ? Math.round(Number(p) * 100) : 0);
export const showPi = (c: number) => (c / 100).toLocaleString("en", { maximumFractionDigits: 2 });
export const toIso = (date: string) => new Date(`${date}T23:59:00`).toISOString();
export const shortDate = (date: string) =>
  date ? new Date(`${date}T12:00:00`).toLocaleDateString("en", { day: "numeric", month: "short" }) : "No date";

// The first thing wrong with a list of milestones, in plain words, or null when it's fine
export function milestoneProblem(list: MilestoneDraft[]): string | null {
  for (const [i, m] of list.entries()) {
    const n = i + 1;
    if (!m.title.trim()) return `Give milestone ${n} a name.`;
    if (!priceFormat.test(m.amount.trim()) || Number(m.amount) < MIN_STAGE_PI) return `Milestone ${n} needs at least ${MIN_STAGE_PI} Pi.`;
    if (!m.date || m.date <= today()) return `Pick a date after today for milestone ${n}.`;
    const before = list[i - 1];
    if (before && m.date <= before.date) return `Milestone ${n} should be due after milestone ${i}.`;
  }
  return null;
}


// The look of a text box in these forms
export const fieldClass =
  "w-full rounded-xl bg-white px-3.5 py-3 text-[15px] outline-none ring-2 ring-transparent placeholder:text-[#8A958F] focus-within:ring-ink";
