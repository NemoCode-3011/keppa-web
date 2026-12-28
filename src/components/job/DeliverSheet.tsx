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
  onSend: (note: string, link?: string) => void;
};

// Only https links, so a link can't run code when the client opens it
const linkOk = (s: string) => /^https:\/\/[^\s]+\.[^\s]+$/i.test(s);

// The freelancer says what they finished, with an optional link to the work.
// The link isn't required: some work is sent by email or in the chat.
export function DeliverSheet({ open, onClose, stage, client, pending, onSend }: Props) {
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [tried, setTried] = useState(false);
  const empty = note.trim().length === 0;
  const badLink = link.trim() !== "" && !linkOk(link.trim());
  const fixing = stage.status === "changes_requested" || stage.status === "flagged";
  const work = stage.title.charAt(0).toLowerCase() + stage.title.slice(1);

  return (
    <Sheet open={open} onClose={onClose} title={fixing ? "Send the fixed version" : `Send the ${work}`}>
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
      <label className="mt-3 block">
        <span className="text-sm text-[#4F5F57]">Link to the work (optional)</span>
        <input
          type="url"
          inputMode="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://drive.google.com/…"
          className={`mt-2 h-12 w-full rounded-btn border bg-white px-3 text-base outline-none focus:border-2 focus:border-ink ${
            tried && badLink ? "border-2 border-fail" : "border-line"
          }`}
        />
      </label>
      <p className={`mt-1 text-xs ${tried && badLink ? "text-fail" : "text-[#6F7C75]"}`} role={tried && badLink ? "alert" : undefined}>
        {tried && badLink ? "Paste a full link that starts with https://" : "Drive, Figma, Dropbox… Keppa uses it if there's a dispute."}
      </p>
      <p className="mt-3 text-sm text-[#4F5F57]">
        {client} gets 3 days to take a look. No reply? You get paid {formatPi(stage.amount)} Pi anyway.
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setTried(true);
          if (!empty && !badLink) onSend(note.trim(), link.trim() || undefined);
        }}
        className="mt-4 h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
      >
        {pending ? "Sending…" : `Send to ${client}`}
      </button>
    </Sheet>
  );
}