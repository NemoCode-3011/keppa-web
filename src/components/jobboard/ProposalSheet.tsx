import { useState } from "react";
import { Check } from "lucide-react";
import { Sheet } from "../ui/Sheet";
import { useSubmitProposal, type JobPostDetail } from "../../api/jobBoard";
import { formatPi } from "../../lib/format";
import { MIN_JOB_PI } from "../../lib/rules";
import { MilestoneEditor } from "./MilestoneEditor";
import { cents, fieldClass, fromDrafts, milestoneProblem, priceFormat, shortDate, showPi, toIso, today, type MilestoneDraft } from "../../lib/milestones";

type Props = { job: JobPostDetail; open: boolean; onClose: () => void };

// The freelancer's proposal: a cover letter, then a bid for the whole job or split into milestones
export function ProposalSheet({ job, open, onClose }: Props) {
  const submit = useSubmitProposal(job.id);
  const deadline = job.deadline.slice(0, 10);
  const budgetCents = cents(job.budget);

  const [coverLetter, setCoverLetter] = useState("");
  const [paidBy, setPaidBy] = useState<"project" | "milestone">("project");
  const [bid, setBid] = useState(formatPi(job.budget).replace(/,/g, ""));
  const [doneBy, setDoneBy] = useState(deadline);
  const [delivers, setDelivers] = useState(""); // by project: what the client gets for the whole job
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([]);
  const [error, setError] = useState<string | null>(null);

  const totalCents = paidBy === "project" ? cents(bid) : milestones.reduce((sum, m) => sum + cents(m.amount), 0);
  const overBy = totalCents - budgetCents;
  const lastDate = paidBy === "project" ? doneBy : milestones.at(-1)?.date ?? "";

  function pickMilestones() {
    setPaidBy("milestone");
    // Start from the bid so far, as one milestone they can split up
    if (milestones.length === 0) setMilestones([{ title: "", amount: bid, date: doneBy, deliverables: delivers }]);
  }

  // The first problem in plain words, or null when it's ready to send
  function problem(): string | null {
    if (coverLetter.trim().length < 30) return "Write a few lines in your cover letter so the client knows why you.";
    if (paidBy === "project") {
      if (!priceFormat.test(bid.trim())) return "Enter your bid as a number, like 120.";
      if (Number(bid) < MIN_JOB_PI) return `Bids start at ${MIN_JOB_PI} Pi.`;
      if (!doneBy || doneBy <= today()) return "Pick a finish date after today.";
      if (!delivers.trim()) return "Say what the client gets when you finish.";
      return null;
    }
    return milestoneProblem(milestones) ?? (totalCents < MIN_JOB_PI * 100 ? `Bids start at ${MIN_JOB_PI} Pi in total.` : null);
  }

  function send() {
    const p = problem();
    if (p) {
      setError(p);
      return;
    }
    const list =
      paidBy === "project"
        ? [{ title: job.title, amount: Number(bid).toFixed(7), dueAt: toIso(doneBy), deliverables: delivers.trim() }]
        : fromDrafts(milestones);
    submit.mutate(
      { coverLetter: coverLetter.trim(), paidBy, milestones: list },
      { onError: () => setError("Couldn't send your proposal. Try again.") },
    );
  }

  if (submit.isSuccess) {
    return (
      <Sheet open={open} onClose={onClose} title="Proposal sent">
        <span className="flex size-12 items-center justify-center rounded-full bg-lime">
          <Check size={24} strokeWidth={3} aria-hidden />
        </span>
        <p className="mt-4 text-[15px] text-[#3F5148]">We'll let you know when the client replies.</p>
        <button type="button" onClick={onClose} className="mt-5 h-12 w-full rounded-full bg-ink font-semibold text-paper">
          Done
        </button>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title="Submit a proposal">
      <p className="-mt-2 text-xs text-[#6F7C75]">
        {job.title} · Client's budget: {formatPi(job.budget)} Pi
      </p>

      <label className="mt-4 block">
        <span className="text-[13px] font-semibold">Cover letter</span>
        <textarea
          value={coverLetter}
          onChange={(e) => {
            setCoverLetter(e.target.value);
            setError(null);
          }}
          rows={4}
          maxLength={1500}
          placeholder="Say why you're a good fit and how you'd do it."
          className={`${fieldClass} mt-1.5 resize-none leading-relaxed`}
        />
      </label>

      <div role="group" aria-label="How do you want to be paid?" className="mt-4">
        <span className="text-[13px] font-semibold">How do you want to be paid?</span>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <Choice on={paidBy === "project"} onClick={() => setPaidBy("project")} title="By project" hint="One payment at the end" />
          <Choice on={paidBy === "milestone"} onClick={pickMilestones} title="By milestone" hint="Paid piece by piece" />
        </div>
      </div>

      {paidBy === "project" ? (
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <label>
            <span className="text-[13px] font-semibold">Your bid</span>
            <div className={`${fieldClass} mt-1.5 flex items-center gap-2`}>
              <input value={bid} onChange={(e) => setBid(e.target.value)} inputMode="decimal" className="w-full bg-transparent outline-none" />
              <span className="text-[#6F7C75]">Pi</span>
            </div>
          </label>
          <label>
            <span className="text-[13px] font-semibold">Done by</span>
            <input type="date" value={doneBy} min={today()} onChange={(e) => setDoneBy(e.target.value)} className={`${fieldClass} mt-1.5`} />
          </label>
          <label className="col-span-2">
            <span className="text-[13px] font-semibold">What you'll deliver</span>
            <input
              value={delivers}
              onChange={(e) => setDelivers(e.target.value)}
              maxLength={200}
              placeholder="e.g. logo, colours and menu, with print files"
              className={`${fieldClass} mt-1.5`}
            />
          </label>
        </div>
      ) : (
        <div className="mt-3">
          <MilestoneEditor
            milestones={milestones}
            onChange={(next) => {
              setMilestones(next);
              setError(null);
            }}
            startEditing={0}
          />
        </div>
      )}

      <div className="mt-4 flex items-baseline justify-between border-t border-line pt-3">
        <span className="text-sm font-semibold">Your bid</span>
        <span className="text-[30px] font-extrabold leading-none font-stretch-[70%]">{showPi(totalCents)} Pi</span>
      </div>

      {/* Warnings, not blockers: freelancers can suggest their own price and timing */}
      {overBy > 0 && <p className="mt-1.5 text-xs text-[#6F7C75]">{showPi(overBy)} Pi over the client's budget.</p>}
      {lastDate > deadline && (
        <p className="mt-1.5 text-xs text-[#6F7C75]">Finishes after the client's deadline of {shortDate(deadline)}.</p>
      )}

      <p className="mt-2 text-xs text-[#6F7C75]">The client will see your passport with this proposal.</p>
      {error && (
        <p className="mt-2 text-sm text-fail" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={send}
        disabled={submit.isPending}
        className="mt-3 h-12 w-full rounded-full bg-ink text-[15px] font-bold text-paper active:scale-[0.99] disabled:opacity-70"
      >
        {submit.isPending ? "Sending…" : "Submit proposal"}
      </button>
    </Sheet>
  );
}

export function Choice({ on, onClick, title, hint }: { on: boolean; onClick: () => void; title: string; hint: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-[14px] px-3 py-2.5 text-left ring-2 ${on ? "bg-ink text-paper ring-lime" : "bg-white ring-transparent"}`}
    >
      <span className="block text-sm font-bold">{title}</span>
      <span className={`mt-0.5 block text-[11px] ${on ? "text-[#C9D6CF]" : "text-[#6F7C75]"}`}>{hint}</span>
    </button>
  );
}
