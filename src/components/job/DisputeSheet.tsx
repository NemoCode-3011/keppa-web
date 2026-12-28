import { useState } from "react";
import { Sheet } from "../ui/Sheet";
import { DISPUTE_REASONS, type DisputeReason } from "../../api/jobs";
import { REVIEW_AFTER_DAYS } from "../../lib/rules";

type Props = {
  open: boolean;
  onClose: () => void;
  other: string;
  pending: boolean;
  onSend: (reason: DisputeReason, details: string) => void;
};

// The serious path, for either side. It opens with the rule, so nobody raises one by accident.
export function DisputeSheet({ open, onClose, other, pending, onSend }: Props) {
  const [reason, setReason] = useState<DisputeReason | null>(null);
  const [details, setDetails] = useState("");
  const [tried, setTried] = useState(false);
  const problem = !reason ? "Pick what went wrong." : details.trim().length === 0 ? "Say what happened." : null;

  return (
    <Sheet open={open} onClose={onClose} title="Raise a dispute">
      <p className="text-sm leading-relaxed text-[#3F5148]">
        The money stays with Keppa. You and {other} get {REVIEW_AFTER_DAYS} days to sort it out. If you can't, Keppa looks at the
        messages and the work, then decides. Just need something fixed? Request changes instead.
      </p>

      <fieldset className="mt-4">
        <legend className="text-sm text-[#4F5F57]">What went wrong?</legend>
        <div className="mt-2 grid gap-2">
          {(Object.keys(DISPUTE_REASONS) as DisputeReason[]).map((key) => (
            <label
              key={key}
              className={`flex h-11 cursor-pointer items-center gap-2.5 rounded-btn px-3 text-sm ${
                reason === key ? "bg-ink text-paper" : "bg-white"
              }`}
            >
              <input type="radio" name="dispute-reason" checked={reason === key} onChange={() => setReason(key)} className="accent-lime" />
              {DISPUTE_REASONS[key]}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-3 block">
        <span className="text-sm text-[#4F5F57]">What happened?</span>
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="Give the facts and dates. Keppa reads this if it comes to a review."
          className="mt-2 w-full rounded-btn border border-line bg-white p-3 text-base outline-none focus:border-2 focus:border-ink"
        />
      </label>
      {tried && problem && (
        <p className="mt-1 text-xs text-fail" role="alert">
          {problem}
        </p>
      )}

      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setTried(true);
          if (!problem && reason) onSend(reason, details.trim());
        }}
        className="mt-4 h-12 w-full rounded-full border-[1.5px] border-fail font-semibold text-fail active:scale-[0.98] disabled:opacity-70"
      >
        {pending ? "Sending…" : "Raise a dispute"}
      </button>
    </Sheet>
  );
}
