import { Link } from "react-router";
import { formatPi } from "../../lib/format";
import type { PublicPassport } from "../../api/passport";

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("en", { month: "short", year: "2-digit" }).toUpperCase();
const sinceText = (iso: string) => new Date(iso).toLocaleDateString("en", { month: "short", year: "numeric" });
const TILT = [-10, 8, -4, 12, -8, 5];

// The green passport header. Freelancers get their headline, skills and three numbers;
// clients get a plain record header, because clients aren't reviewed.
export function PassportHeader({ passport }: { passport: PublicPassport }) {
  const freelancer = passport.type !== "client";
  const isNew = freelancer ? passport.jobsCount === 0 : passport.clientPaidJobs === 0;

  return (
    <section className="relative rounded-[14px] bg-[radial-gradient(ellipse_90%_70%_at_50%_30%,#1B5E46_0%,transparent_70%),linear-gradient(180deg,#0E3B2E,#0A2C22)] p-5 text-paper">
      <div className="pointer-events-none absolute inset-1.75 rounded-[9px] border border-paper/15" />
      <p className="relative text-[11px] font-semibold tracking-[0.2em] text-paper/60">{freelancer ? "WORK PASSPORT" : "CLIENT RECORD"}</p>
      <h1 className="relative mt-1.5 text-[26px] font-extrabold leading-tight">{passport.username}</h1>
      {freelancer && passport.headline && <p className="relative text-[14px] leading-snug text-paper/85">{passport.headline}</p>}
      {freelancer && passport.skills.length > 0 && (
        <p className="relative mt-1 text-[12px] font-semibold text-lime">{passport.skills.join(" · ")}</p>
      )}
      <p className="relative text-[13px] text-paper/70">
        On Keppa since {sinceText(passport.since)}
      </p>
      {/* Identity only. Work history is shown by the stamps, never by this badge */}
      {passport.verified && (
        <p className="relative mt-2 inline-flex items-center gap-1 rounded-full bg-paper/15 px-2.5 py-1 text-[11px] font-semibold">
          ✓ Pi account verified{passport.demo ? " (demo)" : ""}
        </p>
      )}

      {isNew ? (
        <span className="relative mt-4 inline-block rounded-full bg-lime px-2.5 py-1 text-xs font-bold text-ink">
          New on Keppa
        </span>
      ) : !freelancer ? (
        // A client's one number: jobs they paid for in full. No amounts, like the rest of the passport.
        <div className="relative mt-4">
          <Stat value={String(passport.clientPaidJobs)} label={`job${passport.clientPaidJobs === 1 ? "" : "s"} paid in full on Keppa`} />
        </div>
      ) : (
        <div className="relative mt-4 flex justify-between tabular-nums">
          <Stat value={String(passport.jobsCount)} label="paid jobs" />
          <Stat value={`${passport.onTimeRate}%`} label="on time" />
          <Stat value={String(passport.reviews.length)} label={passport.reviews.length === 1 ? "review" : "reviews"} />
        </div>
      )}
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="text-[26px] font-black leading-none font-stretch-115%">{value}</p>
      <p className="mt-1 text-xs text-paper/70">{label}</p>
    </div>
  );
}

// The newest stamps, big enough to read. The newest one is lime.
export function StampPage({ passport, intro }: { passport: PublicPassport; intro: string }) {
  const extra = passport.jobsCount - passport.stamps.length;

  return (
    <section className="rounded-card bg-paper p-4">
      <p className="text-[13px] text-[#4F5F57]">{intro}</p>

      {passport.stamps.length === 0 ? (
        <div className="mt-3 grid grid-cols-3 gap-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="aspect-square rounded-full border-[1.5px] border-dashed border-[#C9C2B2]" />
          ))}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-3">
          {passport.stamps.map((s, i) => (
            <span
              key={i}
              style={{ rotate: `${TILT[i % TILT.length]}deg` }}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-full border-[2.5px] border-ink text-xs font-black tracking-[0.08em] ${
                i === 0 ? "bg-lime" : ""
              }`}
              aria-label={`${passport.demo ? "Demo stamp" : "Paid"} ${monthYear(s.paidAt)}${s.onTime ? ", on time" : ""}${
                s.verifiedPayment ? ", verified payment" : ""
              }`}
            >
              {/* Demo stamps say so on their face, so nobody mistakes them for real payments */}
              {passport.demo ? "DEMO" : "PAID"}
              <span className="text-[9px] font-semibold tracking-normal opacity-70">{monthYear(s.paidAt)}</span>
              {s.onTime && (
                <span className="absolute -right-0.5 bottom-0.5 flex size-4.5 items-center justify-center rounded-full bg-ink text-[10px] text-lime">
                  ✓
                </span>
              )}
            </span>
          ))}
        </div>
      )}

      {extra > 0 && <p className="mt-3 text-center text-xs text-[#4F5F57]">+{extra} more</p>}
      {passport.stamps.length > 0 &&
        (passport.demo ? (
          <p className="mt-3 rounded-lg bg-[#F0EEE7] px-3 py-2 text-center text-xs text-[#4F5F57]">Demo stamps, not real payments.</p>
        ) : (
          passport.stamps.some((s) => s.verifiedPayment) && (
            <p className="mt-3 text-center text-xs text-[#4F5F57]">Stamps marked verified come from Pi payments checked by Keppa.</p>
          )
        ))}
    </section>
  );
}
// A client's open jobs, so a freelancer looking at them can go straight to one
export function OpenJobs({ passport }: { passport: PublicPassport }) {
  if (passport.type !== "client") return null;
  return (
    <section className="rounded-[14px] bg-white p-4">
      <p className="text-[11px] font-semibold tracking-[0.14em] text-[#6F7C75]">HIRING NOW</p>
      {passport.openJobs.length === 0 ? (
        <p className="mt-1.5 text-sm text-[#4F5F57]">No open jobs right now.</p>
      ) : (
        <ul className="mt-1">
          {passport.openJobs.map((job) => (
            <li key={job.id} className="border-b border-[#EEEAE0] last:border-0">
              <Link to={`/jobs/${job.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0 truncate font-semibold">{job.title}</span>
                <span className="shrink-0 tabular-nums">{formatPi(job.budget)} Pi ›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Short reviews from clients of finished Keppa jobs. Shared by the public passport and your own.
export function Reviews({ passport }: { passport: PublicPassport }) {
  if (passport.reviews.length === 0) return null;
  return (
    <section className="mt-5 px-4">
      <h2 className="text-[15px] font-bold">Reviews</h2>
      <div className="mt-2 space-y-3">
        {passport.reviews.map((v, i) => (
          <p key={i} className="text-sm leading-relaxed">
            "{v.text}"{" "}
            <span className="text-[#4F5F57]">
              · {v.from}, paid for {v.jobsPaid} {v.jobsPaid === 1 ? "job" : "jobs"}
            </span>
          </p>
        ))}
      </div>
    </section>
  );
}
