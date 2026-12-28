import { useState } from "react";
import { Sheet } from "../ui/Sheet";
import { useCounterOffer, type Offer } from "../../api/hiring";
import { MIN_JOB_PI } from "../../lib/rules";
import { MilestoneEditor } from "./MilestoneEditor";
import { cents, fromDrafts, milestoneProblem, showPi, toDrafts, type MilestoneDraft } from "../../lib/milestones";

type Props = { offer: Offer; other: string; open: boolean; onClose: () => void };

// Change the terms and send them back. Starts from the latest version, so only the changes need typing.
export function CounterSheet({ offer, other, open, onClose }: Props) {
  const counter = useCounterOffer(offer.id);
  const [milestones, setMilestones] = useState<MilestoneDraft[]>(() => toDrafts(offer.milestones));
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const total = milestones.reduce((n, m) => n + cents(m.amount), 0);
  const was = cents(String(Number(offer.total)));
  const diff = total - was;

  function send() {
    const p = milestoneProblem(milestones) ?? (total < MIN_JOB_PI * 100 ? `Offers start at ${MIN_JOB_PI} Pi in total.` : null);
    if (p) return setError(p);
    if (!note.trim()) return setError(`Tell @${other} what you changed and why.`);
    counter.mutate(
      { milestones: fromDrafts(milestones), note: note.trim() },
      { onSuccess: onClose, onError: () => setError("Couldn't send your counter-offer. Try again.") },
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title="Send a counter-offer">
      <p className="-mt-2 text-xs text-[#6F7C75]">{offer.jobTitle} · Tap a milestone to change it.</p>
      <div className="mt-3">
        <MilestoneEditor
          milestones={milestones}
          onChange={(next) => {
            setMilestones(next);
            setError(null);
          }}
        />
      </div>

      <label className="mt-3 block">
        <span className="text-[13px] font-semibold">What changed, and why</span>
        <textarea
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setError(null);
          }}
          rows={2}
          maxLength={500}
          placeholder="e.g. The menu needs 2 more days and a second page."
          className="mt-1.5 w-full resize-none rounded-xl bg-white px-3.5 py-3 text-[15px] outline-none ring-2 ring-transparent focus:ring-ink"
        />
      </label>

      <div className="mt-3 flex items-baseline justify-between border-t border-line pt-2.5">
        <span className="text-sm font-semibold">New total</span>
        <span className="text-[28px] font-extrabold leading-none font-stretch-[70%]">{showPi(total)} Pi</span>
      </div>
      {diff !== 0 && (
        <p className="mt-1 text-right text-xs text-[#6F7C75]">
          {diff > 0 ? "+" : "−"}
          {showPi(Math.abs(diff))} Pi from the current offer
        </p>
      )}
      {error && (
        <p className="mt-2 text-sm text-fail" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={send}
        disabled={counter.isPending}
        className="mt-3 h-12 w-full rounded-full bg-ink font-bold text-paper active:scale-[0.99] disabled:opacity-70"
      >
        {counter.isPending ? "Sending…" : `Send to @${other}`}
      </button>
    </Sheet>
  );
}
