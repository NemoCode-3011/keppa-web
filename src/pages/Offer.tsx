import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check } from "lucide-react";
import { toast } from "sonner";
import { useAnswerOffer, useOffer } from "../api/hiring";
import { Avatar } from "../components/jobboard/People";
import { NotYours } from "../components/layout/NotYours";
import type { User } from "../types/models";
import { formatPi } from "../lib/format";
import { RELEASE_AFTER_DAYS } from "../lib/rules";

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });

// The freelancer's side: an offer from a client, to accept or decline
export default function Offer() {
  const { id = "" } = useParams();
  const user = useQueryClient().getQueryData<User>(["me"]);
  const { data: offer, isPending, error } = useOffer(id);
  const answer = useAnswerOffer(id);

  if (isPending) return <p className="min-h-dvh bg-paper pt-24 text-center text-[#4F5F57]">Opening the offer…</p>;
  if (error || !offer) {
    return (
      <div className="min-h-dvh bg-paper px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">Couldn't open this offer.</p>
        <Link to="/home" className="mt-4 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-paper">
          Back to Home
        </Link>
      </div>
    );
  }

  // Only the freelancer it was sent to can answer it
  if (offer.freelancer !== user?.username) return <NotYours what="the freelancer this offer was sent to" />;

  const client = `@${offer.client}`;
  const respond = (a: "accept" | "decline") =>
    answer.mutate(a, { onError: () => toast("Couldn't send your answer. Try again.") });

  if (offer.status === "accepted") {
    return (
      <div className="min-h-dvh bg-paper px-4 pt-16 text-ink">
        <div className="mx-auto max-w-md">
          <span className="flex size-14 items-center justify-center rounded-full bg-lime">
            <Check size={28} strokeWidth={3} aria-hidden />
          </span>
          <h1 className="mt-6 text-[44px] font-extrabold uppercase leading-[0.9] font-stretch-[62%]">You're hired</h1>
          <p className="mt-3 text-[15px] text-[#3F5148]">
            {client} pays for milestone 1 next. We'll tell you when the money is in, so you can start.
          </p>
          <Link
            to={`/contracts/${offer.contractId}`}
            className="mt-6 flex h-12 items-center justify-center rounded-full bg-ink font-semibold text-paper"
          >
            Open the job
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-paper pb-36 text-ink lg:pb-12">
      <div className="mx-auto max-w-md px-4 pt-4 lg:max-w-2xl lg:pt-12">
        <Link to="/home" className="inline-flex items-center gap-1.5 text-[13px] text-[#4F5F57]">
          <ArrowLeft size={15} aria-hidden /> Home
        </Link>

        <div className="mt-4 flex items-center gap-2.5">
          <Avatar name={offer.client} size={34} />
          <p className="text-sm text-[#3F5148]">{client} sent you an offer</p>
        </div>
        <h1 className="mt-3 text-[40px] font-extrabold uppercase leading-[0.92] font-stretch-[62%] lg:text-[60px]">{offer.jobTitle}</h1>

        <div className="mt-4 flex items-baseline justify-between">
          <span className="text-sm font-semibold">You get</span>
          <span className="text-[38px] font-extrabold leading-none font-stretch-[70%]">{formatPi(offer.total)} Pi</span>
        </div>
        <p className="mt-1 text-xs text-[#6F7C75]">The full amount. The client pays Keppa's fee.</p>

        <h2 className="mt-5 text-[13px] font-bold">{offer.milestones.length === 1 ? "Paid by project" : "Milestones"}</h2>
        <ol className="mt-2 overflow-hidden rounded-[14px] bg-white">
          {offer.milestones.map((m, i) => (
            <li key={i} className="flex justify-between gap-3 border-b border-[#EEEAE0] px-3 py-2.5 text-[13px] last:border-0">
              <span>
                {i + 1} · {m.title}
              </span>
              <span>
                <b>{formatPi(m.amount)} Pi</b> <span className="text-[#6F7C75]">· {shortDate(m.dueAt)}</span>
              </span>
            </li>
          ))}
        </ol>

        <h2 className="mt-5 text-[13px] font-bold">How payment works</h2>
        <ol className="mt-2 space-y-1.5 text-sm leading-snug text-[#3F5148]">
          {[
            "The client pays for each milestone before you start it.",
            "You send the work when it's done.",
            `You're paid when the client approves it, or after ${RELEASE_AFTER_DAYS} days.`,
          ].map((line, i) => (
            <li key={line} className="flex gap-2.5">
              <span className="font-bold text-ink">{i + 1}</span>
              {line}
            </li>
          ))}
        </ol>

        {offer.status === "declined" && <p className="mt-8 text-center text-sm text-[#4F5F57]">You declined this offer.</p>}
        {offer.status === "sent" && (
          <div className="mt-8 hidden gap-2.5 lg:flex">
            <Buttons pending={answer.isPending} onAnswer={respond} />
          </div>
        )}
      </div>

      {offer.status === "sent" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 lg:hidden">
          <div className="mx-auto flex max-w-md gap-2.5">
            <Buttons pending={answer.isPending} onAnswer={respond} />
          </div>
        </div>
      )}
    </div>
  );
}

function Buttons({ pending, onAnswer }: { pending: boolean; onAnswer: (a: "accept" | "decline") => void }) {
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => onAnswer("decline")}
        className="h-[52px] rounded-full border-[1.5px] border-ink px-6 text-[15px] font-semibold disabled:opacity-70"
      >
        Decline
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => onAnswer("accept")}
        className="h-[52px] flex-1 rounded-full bg-ink text-[15px] font-bold text-paper active:scale-[0.99] disabled:opacity-70"
      >
        {pending ? "One moment…" : "Accept offer"}
      </button>
    </>
  );
}
