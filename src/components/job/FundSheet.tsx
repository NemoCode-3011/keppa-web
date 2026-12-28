import { useState } from "react";
import { Check, Lock } from "lucide-react";
import { Sheet } from "../ui/Sheet";
import { fundMilestone, type JobDetail, type JobStage, type PayStep } from "../../api/jobs";
import { formatPi } from "../../lib/format";
import { RELEASE_AFTER_DAYS } from "../../lib/rules";
import { FEE_PERCENT } from "../../lib/fees";

type Props = { open: boolean; onClose: () => void; job: JobDetail; stage: JobStage; onFunded: () => void };

// "Logo" becomes "the logo" inside a sentence
const inSentence = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const plus = (a: string, b: string) => String(Math.round((Number(a) + Number(b)) * 100) / 100);

// The client pays for one milestone. Keppa holds it until they approve the work,
// or it pays out by itself 3 days after delivery if they don't reply.
export function FundSheet({ open, onClose, job, stage, onFunded }: Props) {
  const [step, setStep] = useState<PayStep>("idle");
  const [error, setError] = useState<{ message: string; afterSigning: boolean } | null>(null);
  const total = plus(stage.amount, stage.fee);
  const other = job.otherPerson;

  function pay() {
    setError(null);
    fundMilestone(job, stage, setStep).then(onFunded, (err: Error & { afterSigning?: boolean; cancelled?: boolean }) => {
      setStep("idle");
      setError({
        message: err.afterSigning
          ? "Your payment may have gone through. Don't pay again. We're checking, and this page will update."
          : err.cancelled
            ? "Payment cancelled. Nothing was taken."
            : "Couldn't take the payment. Nothing was taken. Try again.",
        afterSigning: Boolean(err.afterSigning),
      });
    });
  }

  // While Pi's own sheet is open or we're confirming, the sheet can't be closed by accident
  const busy = step === "waiting" || step === "confirming";

  if (step === "done") {
    return (
      <Sheet open={open} onClose={onClose} title="Milestone funded">
        <span className="flex size-12 items-center justify-center rounded-full bg-lime">
          <Check size={24} strokeWidth={3} aria-hidden />
        </span>
        <p className="mt-4 text-[15px] text-[#3F5148]">
          {formatPi(stage.amount)} Pi is safe with Keppa. We've told {other} to start on the {inSentence(stage.title)}.
        </p>
        <button type="button" onClick={onClose} className="mt-5 h-12 w-full rounded-full bg-ink font-semibold text-paper">
          Done
        </button>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={busy ? () => {} : onClose} title={`Fund milestone ${stage.number}`}>
      <div className="space-y-1.5 text-sm text-[#3F5148]">
        <div className="flex justify-between">
          <span>{stage.title}</span>
          <span>{formatPi(stage.amount)} Pi</span>
        </div>
        <div className="flex justify-between">
          <span>Keppa fee ({FEE_PERCENT}%)</span>
          <span>{formatPi(stage.fee)} Pi</span>
        </div>
      </div>
      <div className="mt-2.5 flex items-baseline justify-between border-t border-line pt-2.5">
        <span className="text-sm font-semibold">You pay</span>
        <span className="text-[32px] font-extrabold leading-none font-stretch-[70%]">{formatPi(total)} Pi</span>
      </div>

      <div className="mt-3 flex gap-2.5 rounded-[14px] bg-white p-3">
        <Lock size={18} className="mt-0.5 shrink-0 text-moss" aria-hidden />
        <p className="text-[13px] leading-relaxed text-[#3F5148]">
          Keppa holds the {formatPi(stage.amount)} Pi. {other} is paid when you approve the {inSentence(stage.title)}, or
          automatically {RELEASE_AFTER_DAYS} days after it's sent.
        </p>
      </div>

      {error && (
        <p className={`mt-3 text-sm ${error.afterSigning ? "font-semibold text-ink" : "text-fail"}`} role="alert">
          {error.message}
        </p>
      )}

      {/* After signing, paying again could charge twice, so the button goes away */}
      {!error?.afterSigning && (
        <button
          type="button"
          onClick={pay}
          disabled={busy}
          className="mt-4 h-12 w-full rounded-full bg-ink text-[15px] font-bold text-paper active:scale-[0.99] disabled:opacity-70"
        >
          {step === "waiting" ? "Waiting for Pi…" : step === "confirming" ? "Confirming…" : `Pay ${formatPi(total)} Pi`}
        </button>
      )}
    </Sheet>
  );
}
