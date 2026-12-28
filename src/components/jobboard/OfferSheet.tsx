import { useState } from "react";
import { Check } from "lucide-react";
import { Sheet } from "../ui/Sheet";
import { useSendOffer, type Proposal } from "../../api/hiring";
import { MIN_JOB_PI } from "../../lib/rules";
import { FEE_PERCENT, feeOn } from "../../lib/fees";
import { MilestoneEditor } from "./MilestoneEditor";
import { cents, fromDrafts, milestoneProblem, showPi, toDrafts, type MilestoneDraft } from "../../lib/milestones";

type Props = { proposal: Proposal; open: boolean; onClose: () => void };

// The fee in hundredths of a Pi, from the one fee rule in lib/fees.ts
const feeCents = (c: number) => Math.round(Number(feeOn(c / 100)) * 100);

// The client's offer, filled in from the proposal. They can change the milestones before sending.
export function OfferSheet({ proposal, open, onClose }: Props) {
  const send = useSendOffer(proposal);
  const name = `@${proposal.freelancer.username}`;
  const [milestones, setMilestones] = useState<MilestoneDraft[]>(() => toDrafts(proposal.milestones));
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const work = milestones.reduce((sum, m) => sum + cents(m.amount), 0);
  const fee = feeCents(work);
  const first = cents(milestones[0]?.amount ?? "");

  function submit() {
    const p = milestoneProblem(milestones) ?? (work < MIN_JOB_PI * 100 ? `Offers start at ${MIN_JOB_PI} Pi in total.` : null);
    if (p) {
      setError(p);
      return;
    }
    send.mutate(
      { milestones: fromDrafts(milestones), note: note.trim() },
      { onError: () => setError("Couldn't send your offer. Try again.") },
    );
  }

  if (send.isSuccess) {
    return (
      <Sheet open={open} onClose={onClose} title="Offer sent">
        <span className="flex size-12 items-center justify-center rounded-full bg-lime">
          <Check size={24} strokeWidth={3} aria-hidden />
        </span>
        <p className="mt-4 text-[15px] text-[#3F5148]">We'll let you know when {name} replies.</p>
        <button type="button" onClick={onClose} className="mt-5 h-12 w-full rounded-full bg-ink font-semibold text-paper">
          Done
        </button>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title={`Send an offer to ${name}`}>
      <p className="-mt-2 text-xs text-[#6F7C75]">{proposal.jobTitle} · Based on the proposal</p>

      <p className="mt-4 text-[13px] font-semibold">Milestones</p>
      <p className="text-xs text-[#6F7C75]">Tap one to change it.</p>
      <div className="mt-2">
        <MilestoneEditor
          milestones={milestones}
          onChange={(next) => {
            setMilestones(next);
            setError(null);
          }}
        />
      </div>

      <label className="mt-3 block">
        <span className="text-[13px] font-semibold">Note with your offer (optional)</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={500}
          placeholder="Anything to explain about the price or dates"
          className="mt-1.5 w-full resize-none rounded-xl bg-white px-3.5 py-3 text-[15px] outline-none ring-2 ring-transparent focus:ring-ink"
        />
      </label>

      <div className="mt-4 space-y-1 text-[13px] text-[#3F5148]">
        <div className="flex justify-between">
          <span>Work</span>
          <span>{showPi(work)} Pi</span>
        </div>
        <div className="flex justify-between">
          <span>Keppa fee ({FEE_PERCENT}%)</span>
          <span>{showPi(fee)} Pi</span>
        </div>
      </div>
      <div className="mt-2 flex items-baseline justify-between border-t border-line pt-2.5">
        <span className="text-sm font-semibold">Total</span>
        <span className="text-[30px] font-extrabold leading-none font-stretch-[70%]">{showPi(work + fee)} Pi</span>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-[#3F5148]">
        Nothing to pay yet. Once {name} accepts, you pay for milestone 1 ({showPi(first + feeCents(first))} Pi) to get started.
      </p>
      {error && (
        <p className="mt-2 text-sm text-fail" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={send.isPending}
        className="mt-3 h-12 w-full rounded-full bg-ink text-[15px] font-bold text-paper active:scale-[0.99] disabled:opacity-70"
      >
        {send.isPending ? "Sending…" : "Send offer"}
      </button>
    </Sheet>
  );
}
