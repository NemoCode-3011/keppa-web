import { Link } from "react-router";
import { toast } from "sonner";
import type { PassportSummary } from "../../types/models";
import { formatPi } from "../../lib/format";
import { share } from "../../lib/pi";

type Props = { passport: PassportSummary; held: string; username: string };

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
  return `Work passport · ${passport.count} ${isClient ? "people paid" : "jobs"} · ${passport.onTimeRate}% on time${
    passport.verified ? " · Verified" : ""
  }`;
}

// The top of the dashboard on phones: what's held, your record, and a quick way to share your passport.
export function PassportCard({ passport, held, username }: Props) {
  const isClient = passport.view === "client";

  return (
    <section className="relative overflow-hidden rounded-[14px] bg-ink p-5 text-paper">
      {/* The thin frame line, like the passport cover */}
      <div className="pointer-events-none absolute inset-2 rounded-[9px] border border-lime/25" />

      <div className="relative flex items-center justify-between">
        <span className="text-sm text-paper/75">{isClient ? "Held in your jobs" : "Held for you"}</span>
        <button
          type="button"
          onClick={() => sharePassport(username)}
          className="h-9 rounded-full border border-paper/35 px-3.5 text-[13px] font-semibold active:scale-[0.97]"
        >
          Share passport
        </button>
      </div>

      <p className="relative mt-2 text-[40px] font-black leading-none tabular-nums font-stretch-125%">
        {formatPi(held)} <span className="text-[22px] text-lime">Pi</span>
      </p>

      <Link to="/me" className="relative mt-4 flex items-center justify-between text-[13px] text-paper/80">
        <span>{recordLine(passport)}</span>
        <span aria-hidden="true">›</span>
      </Link>
    </section>
  );
}

// Brand-new users: an empty passport waiting for its first stamps
export function EmptyPassportCard() {
  return (
    <section className="relative overflow-hidden rounded-[14px] bg-ink p-5 text-paper">
      <div className="pointer-events-none absolute inset-2 rounded-[9px] border border-lime/25" />
      <p className="relative text-sm text-paper/75">Work passport</p>
      <p className="relative mt-2 text-[24px] font-extrabold leading-tight">Your passport is ready.</p>
      <div className="relative mt-4 flex gap-2" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="size-10 rounded-full border-[1.5px] border-dashed border-paper/40" />
        ))}
      </div>
      <p className="relative mt-3 text-[13px] text-paper/75">Every job you get paid for is stamped here.</p>
    </section>
  );
}