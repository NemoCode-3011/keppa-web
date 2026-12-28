import { toast } from "sonner";
import type { PassportSummary } from "../types/models";
import { share } from "./pi";

// The passport is how freelancers win the next client, so sharing it is one tap away
export async function sharePassport(username: string) {
  const link = `${window.location.origin}/p/${username}`;
  try {
    const how = await share("My Keppa passport", `Every stamp is a real payment. See my record: ${link}`);
    if (how === "copied") toast("Passport link copied");
  } catch {
    toast("Couldn't share right now. Try again.");
  }
}

// The record line under the amount, worded for freelancers or clients
export function recordLine(passport: PassportSummary) {
  const isClient = passport.view === "client";
  return `${passport.count} ${isClient ? "people paid" : "paid jobs"} · ${passport.onTimeRate}% on time${
    passport.verified ? " · Verified" : ""
  }`;
}
