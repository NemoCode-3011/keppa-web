import { useState } from "react";
import { Sheet } from "../ui/Sheet";
import type { JobStage } from "../../api/jobs";
import { PROBLEM_REFUND_AFTER_DAYS } from "../../lib/rules";

type Props = {
  open: boolean;
  onClose: () => void;
  stage: JobStage;
  freelancer: string;
  pending: boolean;
  onFlag: (reason: string) => void;
};

// Something's wrong with what was sent. The payment goes on hold while the two sort it out.
export function FlagSheet({ open, onClose, stage, freelancer, pending, onFlag }: Props) {
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const empty = reason.trim().length === 0;

  return (
    <Sheet open={open} onClose={onClose} title="Something's wrong?">
      <p className="text-sm leading-relaxed text-[#3F5148]">
        {freelancer} won't get paid for the {stage.title.charAt(0).toLowerCase() + stage.title.slice(1)} until you both sort
        it out. If nothing happens in {PROBLEM_REFUND_AFTER_DAYS} days, you get your money back.
      </p>
      <label className="mt-3 block">
        <span className="text-sm text-[#4F5F57]">What's wrong?</span>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="The logo files are missing."
          className={`mt-2 w-full rounded-btn border bg-white p-3 text-base outline-none focus:border-2 focus:border-ink ${
            tried && empty ? "border-2 border-fail" : "border-line"
          }`}
        />
      </label>
      {tried && empty && (
        <p className="mt-1 text-xs text-fail" role="alert">
          Say what's wrong so {freelancer} can fix it.
        </p>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setTried(true);
          if (!empty) onFlag(reason.trim());
        }}
        className="mt-4 h-12 w-full rounded-btn border-[1.5px] border-fail font-semibold text-fail active:scale-[0.98] disabled:opacity-70"
      >
        {pending ? "Putting it on hold…" : "Hold the payment"}
      </button>
    </Sheet>
  );
}