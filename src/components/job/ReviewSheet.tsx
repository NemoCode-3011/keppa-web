import { useState } from "react";
import { Sheet } from "../ui/Sheet";

type Props = {
  open: boolean;
  onClose: () => void;
  freelancer: string;
  pending: boolean;
  onSend: (text: string) => void;
};

// The client leaves a short review of the freelancer, once per job. It shows on their public passport.
export function ReviewSheet({ open, onClose, freelancer, pending, onSend }: Props) {
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const empty = text.trim().length === 0;

  return (
    <Sheet open={open} onClose={onClose} title={`Leave a review for ${freelancer}`}>
      <p className="text-sm text-[#4F5F57]">How was working with {freelancer}? One short line. It shows on their passport with your name.</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={140}
        rows={3}
        placeholder="Fast, clear, and sent every milestone on time."
        className={`mt-3 w-full rounded-btn border bg-white p-3 text-base outline-none focus:border-2 focus:border-ink focus:ring-[3px] focus:ring-lime/60 ${
          tried && empty ? "border-2 border-fail" : "border-line"
        }`}
      />
      <div className="mt-1 flex justify-between text-xs text-[#4F5F57]">
        <span>{tried && empty ? <span className="text-fail">Write a few words first.</span> : " "}</span>
        <span className="tabular-nums">{text.length}/140</span>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setTried(true);
          if (!empty) onSend(text.trim());
        }}
        className="mt-3 h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
      >
        {pending ? "Sending…" : "Post review"}
      </button>
    </Sheet>
  );
}