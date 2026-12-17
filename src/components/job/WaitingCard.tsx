import { Link } from "react-router";
import type { WaitingItem } from "../../types/models";
import { formatPi, timeLeft } from "../../lib/format";

// One thing the person needs to do, as a torn receipt slip with a clear button
export function WaitingCard({ item }: { item: WaitingItem }) {
  const isDeliver = item.action === "send";
  const left = timeLeft(item.dueAt);

  const title = isDeliver ? `Deliver stage ${item.stageNumber}` : `Check stage ${item.stageNumber}`;
  const detail = isDeliver
    ? `${item.jobTitle} · ${formatPi(item.amount)} Pi · due in ${left}`
    : `${item.jobTitle} · you hired · pays out in ${left}`;

  return (
    <div className="receipt-paper flex items-center justify-between gap-3 bg-paper px-4 pb-5 pt-3.5">
      <div className="min-w-0">
        <p className="text-[15px] font-bold">{title}</p>
        <p className="mt-0.5 truncate text-[13px] text-[#4F5F57]">{detail}</p>
      </div>
      {/* Your own work gets the solid button; checking someone else's gets the outline */}
      <Link
        to={`/jobs/${item.jobId}`}
        className={`flex h-11 shrink-0 items-center rounded-btn px-4 text-sm font-bold active:scale-[0.97] ${
          isDeliver ? "bg-ink text-paper" : "border-[1.5px] border-ink"
        }`}
      >
        {isDeliver ? "Deliver" : "Review"}
      </Link>
    </div>
  );
}