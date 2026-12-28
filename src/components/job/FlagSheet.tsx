import { useState } from "react";
import { Sheet } from "../ui/Sheet";
import type { JobStage } from "../../api/jobs";
import { REVIEW_AFTER_DAYS } from "../../lib/rules";

type Props = {
  open: boolean;
  onClose: () => void;
  stage: JobStage;
  freelancer: string;
  pending: boolean;
  onFlag: (reason: string) => void;
};

// Something needs fixing. The payment is paused while the two sort it out.
export function FlagSheet({ open, onClose, stage, freelancer, pending, onFlag }: Props) {
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const empty = reason.trim().length === 0;

  return (
    <Sheet open={open} onClose={onClose} title="Pause payment">
      <p className="text-sm leading-relaxed text-[#3F5148]">
        Tell {freelancer} what needs fixing in the {stage.title.charAt(0).toLowerCase() + stage.title.slice(1)}. The money stays
        with Keppa until you both agree. If you can't agree in {REVIEW_AFTER_DAYS} days, Keppa will review it.
      </p>
      <label className="mt-3 block">
        <span className="text-sm text-[#4F5F57]">What needs fixing?</span>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="The colours are wrong. We asked for green and gold."
          className={`mt-2 w-full rounded-btn border bg-white p-3 text-base outline-none focus:border-2 focus:border-ink ${
            tried && empty ? "border-2 border-fail" : "border-line"
          }`}
        />
      </label>
      {tried && empty && (
        <p className="mt-1 text-xs text-fail" role="alert">
          Say what needs fixing so {freelancer} can do it.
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
        {pending ? "Pausing…" : "Pause payment"}
      </button>
    </Sheet>
  );
}