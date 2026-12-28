import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Sheet } from "../ui/Sheet";
import { useReport, type ReportReason } from "../../api/messages";

type Props = { open: boolean; onClose: () => void; username: string; conversationId: string };

// The most common scam first: being asked to pay outside Keppa
const REASONS: { value: ReportReason; label: string }[] = [
  { value: "pay_outside", label: "Asking to pay outside Keppa" },
  { value: "scam", label: "Scam or fake job" },
  { value: "abuse", label: "Rude or abusive" },
  { value: "other", label: "Something else" },
];

// Reports go to Keppa's review list. The other person isn't told who reported them.
export function ReportSheet({ open, onClose, username, conversationId }: Props) {
  const report = useReport();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [tried, setTried] = useState(false);

  function send() {
    setTried(true);
    if (!reason) return;
    report.mutate(
      { username, conversationId, reason, details: details.trim() },
      {
        onSuccess: () => {
          toast(`Thanks. Keppa will look into @${username}.`);
          onClose();
        },
        onError: () => toast("Couldn't send your report. Try again."),
      },
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title={`Report @${username}`}>
      <p className="-mt-1 text-sm text-[#3F5148]">Keppa will look at this conversation. @{username} won't be told it was you.</p>

      <div role="radiogroup" aria-label="Why are you reporting?" className="mt-4 space-y-2">
        {REASONS.map((r) => (
          <button
            key={r.value}
            type="button"
            role="radio"
            aria-checked={reason === r.value}
            onClick={() => setReason(r.value)}
            className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm ring-2 ${
              reason === r.value ? "bg-white font-semibold ring-ink" : "bg-white ring-transparent"
            }`}
          >
            {r.label}
            {reason === r.value && <Check size={16} strokeWidth={3} aria-hidden />}
          </button>
        ))}
      </div>
      {tried && !reason && (
        <p className="mt-2 text-xs text-fail" role="alert">
          Pick a reason first.
        </p>
      )}

      <label className="mt-4 block">
        <span className="text-[13px] font-semibold">Anything else we should know? (optional)</span>
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={3}
          maxLength={500}
          className="mt-1.5 w-full resize-none rounded-xl bg-white px-3.5 py-3 text-[15px] outline-none ring-2 ring-transparent focus:ring-ink"
        />
      </label>

      <button
        type="button"
        onClick={send}
        disabled={report.isPending}
        className="mt-4 h-12 w-full rounded-full bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
      >
        {report.isPending ? "Sending…" : "Send report"}
      </button>
    </Sheet>
  );
}
