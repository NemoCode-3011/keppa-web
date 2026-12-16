import { Link } from "react-router";
import type { WaitingItem } from "../../types/models";
import { formatPi, fractionLeft, timeLeft } from "../../lib/format";

// A ring that empties as time runs out
function Ring({ left }: { left: number }) {
  const length = 100.5; // the circle's outline length
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" className="shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="16" fill="none" stroke="#E3E7E9" strokeWidth="4" />
      <circle
        cx="20" cy="20" r="16" fill="none" stroke="#0E3B2E" strokeWidth="4" strokeLinecap="round"
        strokeDasharray={length} strokeDashoffset={length * (1 - left)} transform="rotate(-90 20 20)"
      />
    </svg>
  );
}

// One thing the person needs to do. The whole card is the button.
export function WaitingCard({ item, urgent }: { item: WaitingItem; urgent: boolean }) {
  const verb = item.action === "check" ? "Check" : "Send";
  const left = timeLeft(item.dueAt);

  return (
    <Link
      to={`/jobs/${item.jobId}`}
      className={`flex items-center gap-3 rounded-card bg-white p-4 active:scale-[0.99] ${urgent ? "border-[1.5px] border-lime" : ""}`}
      aria-label={`${verb} stage ${item.stageNumber} of ${item.jobTitle}, ${left} left`}
    >
      <Ring left={fractionLeft(item.startedAt, item.dueAt)} />
      <div className="flex-1">
        <p className="font-semibold">{verb} stage {item.stageNumber}</p>
        <p className="text-xs text-[#5A6B62]">
          {item.jobTitle} · {formatPi(item.amount)} Pi
        </p>
      </div>
      <span className="whitespace-nowrap text-sm font-semibold">{left} ›</span>
    </Link>
  );
}