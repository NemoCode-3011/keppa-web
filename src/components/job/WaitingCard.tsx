import { Link } from "react-router";
import type { WaitingItem } from "../../types/models";
import { formatPi, timeLeft } from "../../lib/format";

// "Logo" becomes "the logo" inside a sentence
const inSentence = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// One thing the person needs to do, as a torn receipt slip with a clear button
export function WaitingCard({ item }: { item: WaitingItem }) {
  const isSend = item.action === "send";
  const left = timeLeft(item.dueAt);
  const part = inSentence(item.stageTitle);

  const title = isSend ? `Send the ${part}` : `${item.otherPerson} sent the ${part}`;
  const detail = isSend
    ? `For ${item.otherPerson} · ${formatPi(item.amount)} Pi · due in ${left}`
    : `${item.jobTitle} · paid to ${item.otherPerson} automatically in ${left}`;

  return (
    <div className="receipt-paper flex items-center justify-between gap-3 bg-paper px-4 pb-5 pt-3.5">
      <div className="min-w-0">
        <p className="text-[15px] font-bold">{title}</p>
        <p className="mt-0.5 truncate text-[13px] text-[#4F5F57]">{detail}</p>
      </div>
      {/* Your own work gets the solid button; checking someone else's gets the outline */}
      <Link
        to={`/contracts/${item.jobId}`}
        className={`flex h-11 shrink-0 items-center rounded-btn px-4 text-sm font-bold active:scale-[0.97] ${
          isSend ? "bg-ink text-paper" : "border-[1.5px] border-ink"
        }`}
      >
        {isSend ? "Send" : "Take a look"}
      </Link>
    </div>
  );
}