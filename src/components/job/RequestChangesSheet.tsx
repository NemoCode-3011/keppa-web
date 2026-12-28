import { useState } from "react";
import { Sheet } from "../ui/Sheet";
import { RELEASE_AFTER_DAYS } from "../../lib/rules";

type Props = {
  open: boolean;
  onClose: () => void;
  freelancer: string;
  pending: boolean;
  onSend: (request: string) => void;
};

// The normal back-and-forth: say what to fix. No Keppa clock here, just a paused timer.
export function RequestChangesSheet({ open, onClose, freelancer, pending, onSend }: Props) {
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const empty = text.trim().length === 0;

  return (
    <Sheet open={open} onClose={onClose} title="Request changes">
      <label className="block">
        <span className="text-sm text-[#4F5F57]">What needs changing?</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Prices on page 2 are last year's. Use the list I sent."
          className={`mt-2 w-full rounded-btn border bg-white p-3 text-base outline-none focus:border-2 focus:border-ink ${
            tried && empty ? "border-2 border-fail" : "border-line"
          }`}
        />
      </label>
      {tried && empty && (
        <p className="mt-1 text-xs text-fail" role="alert">
          Say what needs changing so {freelancer} can fix it.
        </p>
      )}
      <p className="mt-3 text-sm leading-relaxed text-[#3F5148]">
        The {RELEASE_AFTER_DAYS}-day timer stops. When {freelancer} sends the fixed version, you get {RELEASE_AFTER_DAYS} days
        again. The money stays with Keppa.
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setTried(true);
          if (!empty) onSend(text.trim());
        }}
        className="mt-4 h-12 w-full rounded-full bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
      >
        {pending ? "Sending…" : `Send to ${freelancer}`}
      </button>
    </Sheet>
  );
}
