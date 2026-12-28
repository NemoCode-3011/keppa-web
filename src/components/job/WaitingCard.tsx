import { Link } from "react-router";
import type { WaitingItem } from "../../types/models";
import { formatPi, timeLeft } from "../../lib/format";

// "Logo" becomes "the logo" inside a sentence
const inSentence = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// One thing the person needs to do now, with a clear label on the right
export function WaitingCard({ item }: { item: WaitingItem }) {
  const left = timeLeft(item.dueAt);
  const what = inSentence(item.stageTitle);
  const who = `@${item.otherPerson.toLowerCase()}`;

  const text = {
    send: { title: `Send the ${what}`, detail: `${item.jobTitle} · for ${who} · due in ${left}` },
    check: { title: `${who} sent the ${what}`, detail: `Take a look · pays automatically in ${left}` },
    fund: { title: `Fund milestone ${item.stageNumber}`, detail: `${item.jobTitle} · ${who} starts once it's paid` },
  }[item.action];

  // Amber only for "you need to pay", the same as on the job page
  const tag =
    item.action === "fund"
      ? { label: `${formatPi(item.amount)} Pi`, className: "bg-[#FBEFD5] text-[#7A5410]" }
      : item.action === "check"
        ? { label: "Review", className: "bg-ink text-lime" }
        : { label: `${formatPi(item.amount)} Pi`, className: "bg-[#E3EED8] text-moss" };

  return (
    <Link to={`/contracts/${item.jobId}`} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3.5 py-3 active:scale-[0.99]">
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{text.title}</span>
        <span className="mt-0.5 block truncate text-xs text-[#6F7C75]">{text.detail}</span>
      </span>
      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${tag.className}`}>{tag.label}</span>
    </Link>
  );
}
