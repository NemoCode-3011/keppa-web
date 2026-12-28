import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check } from "lucide-react";
import { toast } from "sonner";
import { useAnswerOffer, useOffer, type Offer as OfferData } from "../api/hiring";
import { Avatar } from "../components/jobboard/People";
import { CounterSheet } from "../components/jobboard/CounterSheet";
import { NotYours } from "../components/layout/NotYours";
import { formatPi, timeAgo } from "../lib/format";
import { clientPays } from "../lib/fees";
import { RELEASE_AFTER_DAYS } from "../lib/rules";
import type { User } from "../types/models";

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });

// One offer, seen by both people. Whoever didn't send the latest version answers it:
// accept it (it becomes the contract), send a counter-offer, or decline.
export default function Offer() {
  const { id = "" } = useParams();
  const me = useQueryClient().getQueryData<User>(["me"])?.username ?? "";
  const { data: offer, isPending, error } = useOffer(id);
  const answer = useAnswerOffer(id);
  const [countering, setCountering] = useState(false);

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
  // Only the two people in the offer can see it
  if (me !== offer.client && me !== offer.freelancer) return <NotYours what="the client and freelancer in this offer" />;

  const isClient = me === offer.client;
  const other = isClient ? offer.freelancer : offer.client;
  const myTurn = offer.status === "sent" && offer.latestBy !== me;
  const respond = (a: "accept" | "decline") =>
    answer.mutate(a, { onError: () => toast("Couldn't send your answer. Try again.") });

  if (offer.status === "accepted") {
    return (
      <div className="min-h-dvh bg-paper px-4 pt-16 text-ink">
        <div className="mx-auto max-w-md">
          <span className="flex size-14 items-center justify-center rounded-full bg-lime">
            <Check size={28} strokeWidth={3} aria-hidden />
          </span>
          <h1 className="mt-6 text-[44px] font-extrabold uppercase leading-[0.9] font-stretch-[62%]">
            {isClient ? "It's agreed" : "You're hired"}
          </h1>
          <p className="mt-3 text-[15px] text-[#3F5148]">
            {isClient
              ? `Fund milestone 1 so @${other} can start. Keppa holds it until you approve the work, or ${RELEASE_AFTER_DAYS} days pass with no reply.`
              : `@${other} funds milestone 1 next. We'll tell you when the money is in, so you can start.`}
          </p>
          <Link to={`/contracts/${offer.contractId}`} className="mt-6 flex h-12 items-center justify-center rounded-full bg-ink font-semibold text-paper">
            Open the job
          </Link>
        </div>
      </div>
    );
  }

  const latest = offer.versions[0];
  const isCounter = latest.number > 1;

  return (
    <div className="min-h-dvh bg-paper pb-44 text-ink lg:pb-12">
      <div className="mx-auto max-w-md px-4 pt-4 lg:max-w-2xl lg:pt-12">
        <Link to="/home" className="inline-flex items-center gap-1.5 text-[13px] text-[#4F5F57]">
          <ArrowLeft size={15} aria-hidden /> Home
        </Link>

        <div className="mt-4 flex items-center gap-2.5">
          <Avatar name={latest.by} size={30} />
          <p className="text-[13px] text-[#3F5148]">
            {latest.by === me ? "You sent" : `@${latest.by} sent`} {isCounter ? "a counter-offer" : "an offer"} · {timeAgo(latest.at).toLowerCase()}
          </p>
        </div>
        <h1 className="mt-3 text-[40px] font-extrabold uppercase leading-[0.92] font-stretch-[62%] lg:text-[60px]">{offer.jobTitle}</h1>

        {isClient ? (
          <>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-sm font-semibold">You'll pay in total</span>
              <span className="text-[34px] font-extrabold leading-none font-stretch-[70%]">{formatPi(clientPays(offer.total))} Pi</span>
            </div>
            <p className="mt-1 text-xs text-[#6F7C75]">
              {formatPi(offer.total)} Pi for @{other} and {formatPi(offer.fee)} Pi Keppa fee, paid one milestone at a time.
            </p>
          </>
        ) : (
          <>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-sm font-semibold">You get</span>
              <span className="text-[34px] font-extrabold leading-none font-stretch-[70%]">{formatPi(offer.total)} Pi</span>
            </div>
            <p className="mt-1 text-xs text-[#6F7C75]">The full amount. Keppa's fee is paid by the client.</p>
          </>
        )}

        <Milestones offer={offer} />

        {latest.note && (
          <p className="mt-2.5 rounded-xl bg-white px-3 py-2.5 text-[13px] text-[#3F5148]">
            <b>{latest.by === me ? "Your note" : `@${latest.by}'s note`}:</b> "{latest.note}"
          </p>
        )}

        <h2 className="mt-5 text-[13px] font-bold">How payment works</h2>
        <ol className="mt-2 space-y-1.5 text-sm leading-snug text-[#3F5148]">
          {[
            "The client pays for each milestone before work on it starts. Keppa keeps the money.",
            "The freelancer sends the work when it's done.",
            `The client approves it, asks for changes, or raises a dispute. No reply in ${RELEASE_AFTER_DAYS} days? It's paid automatically.`,
          ].map((line, i) => (
            <li key={line} className="flex gap-2.5">
              <span className="font-bold text-ink">{i + 1}</span>
              {line}
            </li>
          ))}
        </ol>

        {offer.versions.length > 1 && <History offer={offer} me={me} />}

        {offer.status === "declined" && <p className="mt-8 text-center text-sm text-[#4F5F57]">This offer was declined.</p>}
        {offer.status === "sent" && !myTurn && (
          <p className="mt-8 text-center text-sm text-[#4F5F57]">Waiting for @{other} to reply.</p>
        )}
        {myTurn && (
          <div className="mt-8 hidden lg:block">
            <Buttons pending={answer.isPending} onAnswer={respond} onCounter={() => setCountering(true)} />
          </div>
        )}
      </div>

      {myTurn && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 lg:hidden">
          <div className="mx-auto max-w-md">
            <Buttons pending={answer.isPending} onAnswer={respond} onCounter={() => setCountering(true)} />
          </div>
        </div>
      )}

      {countering && <CounterSheet offer={offer} other={other} open onClose={() => setCountering(false)} />}
    </div>
  );
}

// The latest terms, with "changed" on anything that moved since the version before
function Milestones({ offer }: { offer: OfferData }) {
  const latest = offer.versions[0];
  return (
    <ol className="mt-4 overflow-hidden rounded-[14px] bg-white">
      {latest.milestones.map((m, i) => (
        <li key={i} className={`border-b border-[#EEEAE0] px-3 py-2.5 text-[13px] last:border-0 ${latest.changed[i] ? "bg-[#F6FAEC]" : ""}`}>
          <div className="flex items-start justify-between gap-3">
            <b className="flex min-w-0 flex-wrap items-center gap-1.5">
              {i + 1} · {m.title}
              {latest.changed[i] && <span className="rounded-full bg-lime px-1.5 py-px text-[10px] font-bold text-ink">changed</span>}
            </b>
            <span className="shrink-0">
              <b>{formatPi(m.amount)} Pi</b> <span className="text-[#6F7C75]">· {shortDate(m.dueAt)}</span>
            </span>
          </div>
          {m.deliverables && <p className="mt-0.5 text-xs text-[#6F7C75]">You'll get: {m.deliverables}</p>}
        </li>
      ))}
    </ol>
  );
}

// Every version, newest first, so both people can see how they got here
function History({ offer, me }: { offer: OfferData; me: string }) {
  return (
    <section className="mt-6">
      <h2 className="text-[13px] font-bold">Offer history</h2>
      <ol className="mt-2 space-y-2.5 border-l-2 border-line pl-3 text-xs">
        {offer.versions.map((v, i) => {
          const before = offer.versions[i + 1];
          const diff = before ? Number(v.total) - Number(before.total) : 0;
          return (
            <li key={v.number} className={i === 0 ? "" : "text-[#4F5F57]"}>
              <b>
                v{v.number} · {v.by === me ? "You" : `@${v.by}`}
              </b>{" "}
              · {formatPi(v.total)} Pi{diff !== 0 && ` (${diff > 0 ? "+" : "−"}${formatPi(String(Math.abs(diff)))})`} · {timeAgo(v.at).toLowerCase()}
              {i === 0 && <span className="ml-1.5 rounded-full bg-ink px-1.5 py-px text-[10px] font-bold text-lime">current</span>}
              {v.note && <span className="mt-0.5 block">"{v.note}"</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Buttons({ pending, onAnswer, onCounter }: { pending: boolean; onAnswer: (a: "accept" | "decline") => void; onCounter: () => void }) {
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => onAnswer("accept")}
        className="h-[52px] w-full rounded-full bg-ink text-[15px] font-bold text-paper active:scale-[0.99] disabled:opacity-70"
      >
        {pending ? "One moment…" : "Accept offer"}
      </button>
      <div className="mt-2 flex gap-2">
        <button type="button" disabled={pending} onClick={onCounter} className="h-11 flex-1 rounded-full border-[1.5px] border-ink text-sm font-semibold">
          Counter
        </button>
        <button type="button" disabled={pending} onClick={() => onAnswer("decline")} className="h-11 flex-1 rounded-full border border-[#CFC9BA] text-sm text-[#4F5F57]">
          Decline
        </button>
      </div>
    </>
  );
}
