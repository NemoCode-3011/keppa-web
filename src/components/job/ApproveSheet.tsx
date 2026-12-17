import { Sheet } from "../ui/Sheet";
import { formatPi } from "../../lib/format";
import type { JobStage } from "../../api/jobs";

type Props = {
  open: boolean;
  onClose: () => void;
  stage: JobStage;
  freelancer: string;
  pending: boolean;
  onConfirm: () => void;
};

// Paying out can't be undone, so we ask once, in plain words
export function ApproveSheet({ open, onClose, stage, freelancer, pending, onConfirm }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title={`Pay ${freelancer} ${formatPi(stage.amount)} Pi?`}>
      <p className="text-[15px] leading-relaxed text-[#3F5148]">
        This pays {freelancer} for the {stage.title.charAt(0).toLowerCase() + stage.title.slice(1)}. You can't undo it.
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={onConfirm}
        className="mt-5 h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
      >
        {pending ? "Paying…" : `Yes, pay ${freelancer}`}
      </button>
      <button type="button" onClick={onClose} className="mt-1 h-11 w-full text-sm underline">
        Not yet
      </button>
    </Sheet>
  );
}