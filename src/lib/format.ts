// Turns "120.0000000" into "120" and "12.5000000" into "12.5". Display only.
export function formatPi(amount: string): string {
  return Number(amount).toLocaleString("en", { maximumFractionDigits: 2 });
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// Plain words for how long is left: "2 days", "5 hours", "under an hour"
export function timeLeft(dueAt: string): string {
  const ms = new Date(dueAt).getTime() - Date.now();
  if (ms <= 0) return "Time's up";
  const hours = Math.floor(ms / 3_600_000);
  if (hours >= 48) return `${Math.floor(hours / 24)} days`;
  if (hours >= 24) return "1 day";
  if (hours >= 1) return `${hours} hour${hours === 1 ? "" : "s"}`;
  return "Under an hour";
}

// How much of the time is still left, from 1 (just started) to 0 (time's up)
export function fractionLeft(startedAt: string, dueAt: string): number {
  const start = new Date(startedAt).getTime();
  const end = new Date(dueAt).getTime();
  const left = (end - Date.now()) / (end - start);
  return Math.max(0, Math.min(1, left));
}