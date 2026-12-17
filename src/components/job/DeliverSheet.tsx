import { useState } from "react";
import { Sheet } from "../ui/Sheet";
import { formatPi } from "../../lib/format";
import type { JobStage } from "../../api/jobs";

type Props = {
  open: boolean;
  onClose: () => void;
  stage: JobStage;
  client: string;
  pending: boolean;
  onSend: (note: string) => void;
};

// The freelancer says what they finished and where to find it. A short note only, no files or outside links.
export function DeliverSheet({ open, onClose, stage, client, pending, onSend }: Props) {
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const empty = note.trim().length === 0;

  return (
    <Sheet open={open} onClose={onClose} title={`Send the ${stage.title.charAt(0).toLowerCase() + stage.title.slice(1)}`}>
      <label className="block">
        <span className="text-sm text-[#4F5F57]">What did you finish, and where can {client} find it?</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={4}
          placeholder="Brand kit is done: colours, fonts and logo files. Sent to your email."
          className={`mt-2 w-full rounded-btn border bg-white p-3 text-base outline-none focus:border-2 focus:border-ink focus:ring-[3px] focus:ring-lime/60 ${
            tried && empty ? "border-2 border-fail" : "border-line"
          }`}
        />
      </label>
      {tried && empty && (
        <p className="mt-1 text-xs text-fail" role="alert">
          Write a short note so {client} knows what to check.
        </p>
      )}
      <p className="mt-3 text-sm text-[#4F5F57]">
        {client} gets 3 days to take a look. No reply? You get paid {formatPi(stage.amount)} Pi anyway.
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setTried(true);
          if (!empty) onSend(note.trim());
        }}
        className="mt-4 h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
      >
        {pending ? "Sending…" : `Send to ${client}`}
      </button>
    </Sheet>
  );
}