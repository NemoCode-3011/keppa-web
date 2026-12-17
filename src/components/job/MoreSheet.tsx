import { useState } from "react";
import { Sheet } from "../ui/Sheet";
import type { JobAction } from "../../api/jobs";

type Props = {
  open: boolean;
  onClose: () => void;
  client: string;
  actions: JobAction[];
  pending: boolean;
  onAction: (action: "nudge" | "cancel") => void;
};

// The less common freelancer actions, kept off the main screen
export function MoreSheet({ open, onClose, client, actions, pending, onAction }: Props) {
  const [confirmCancel, setConfirmCancel] = useState(false);

  return (
    <Sheet open={open} onClose={onClose} title="More options">
      {actions.includes("nudge") && (
        <button
          type="button"
          disabled={pending}
          onClick={() => onAction("nudge")}
          className="h-12 w-full rounded-btn border-[1.5px] border-ink font-semibold active:scale-[0.98]"
        >
          Remind {client} to take a look
        </button>
      )}

      {actions.includes("cancel") &&
        (confirmCancel ? (
          <div className="mt-3 rounded-card bg-white p-3">
            <p className="text-sm">Cancel this job? Any money {client} paid goes back to them.</p>
            <button
              type="button"
              disabled={pending}
              onClick={() => onAction("cancel")}
              className="mt-3 h-11 w-full rounded-btn bg-fail font-semibold text-paper"
            >
              Yes, cancel the job
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmCancel(true)} className="mt-2 h-11 w-full text-sm text-fail underline">
            Cancel job
          </button>
        ))}

      {!actions.includes("nudge") && !actions.includes("cancel") && (
        <p className="text-sm text-[#4F5F57]">Nothing else to do on this job right now.</p>
      )}
    </Sheet>
  );
}