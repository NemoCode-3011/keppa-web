import { Link } from "react-router";
import type { PassportSummary } from "../../types/models";
import { formatPi } from "../../lib/format";

// The top of the dashboard. Tapping it opens My passport.
export function PassportCard({ passport, held }: { passport: PassportSummary; held: string }) {
  const isClient = passport.view === "client";
  const stats = [
    { value: passport.count, label: isClient ? "people paid" : "jobs paid", lime: true },
    { value: `${passport.onTimeRate}%`, label: "on time" },
    { value: passport.trustCount, label: "trust you" },
  ];

  return (
    <Link
      to="/me"
      className="relative block overflow-hidden rounded-[14px] bg-ink p-4 text-paper active:scale-[0.99]"
      aria-label="Open my passport"
    >
      <div className="holo" />
      <div className="pointer-events-none absolute inset-2 rounded-[9px] border border-lime/20" />

      <div className="relative flex items-center justify-between">
        <span className="text-xs font-extrabold tracking-[0.14em] text-lime [font-stretch:62%]">WORK PASSPORT</span>
        {passport.verified && <span className="text-xs text-lime">✓ Verified Pioneer</span>}
      </div>

      <div className="relative mt-3 flex gap-6">
        {stats.map((s) => (
          <div key={s.label}>
            <p className={`text-[28px] font-extrabold leading-none tabular-nums [font-stretch:118%] ${s.lime ? "text-lime" : ""}`}>
              {s.value}
            </p>
            <p className="mt-1 text-xs text-[#B9CBBF]">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="relative mt-3 flex items-center justify-between border-t border-dashed border-lime/25 pt-3">
        <span className="text-xs text-[#B9CBBF]">{isClient ? "Held in your jobs" : "Held for you right now"}</span>
        <b className="tabular-nums">{formatPi(held)} Pi</b>
      </div>
    </Link>
  );
}