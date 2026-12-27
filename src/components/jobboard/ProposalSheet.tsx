import { useState } from "react";
import { Check, ChevronDown, Plus, Trash2 } from "lucide-react";
import { Sheet } from "../ui/Sheet";
import { useSubmitProposal, type JobPostDetail } from "../../api/jobBoard";
import { formatPi } from "../../lib/format";
import { MAX_STAGES, MIN_JOB_PI, MIN_STAGE_PI } from "../../lib/rules";

type Props = { job: JobPostDetail; open: boolean; onClose: () => void };
type Draft = { title: string; amount: string; date: string };

// Dates from the date picker look like "2026-12-24"
const today = () => new Date().toISOString().slice(0, 10);
const priceFormat = /^\d+(\.\d{1,2})?$/;
const cents = (p: string) => (priceFormat.test(p.trim()) ? Math.round(Number(p) * 100) : 0);
const showPi = (c: number) => (c / 100).toLocaleString("en", { maximumFractionDigits: 2 });
const toIso = (date: string) => new Date(`${date}T23:59:00`).toISOString();
const shortDate = (date: string) =>
  date ? new Date(`${date}T12:00:00`).toLocaleDateString("en", { day: "numeric", month: "short" }) : "No date";

// The freelancer's proposal: a cover letter, then a bid for the whole job or split into milestones
export function ProposalSheet({ job, open, onClose }: Props) {
  const submit = useSubmitProposal(job.id);
  const deadline = job.deadline.slice(0, 10);
  const budgetCents = cents(job.budget);

  const [coverLetter, setCoverLetter] = useState("");
  const [paidBy, setPaidBy] = useState<"project" | "milestone">("project");
  const [bid, setBid] = useState(formatPi(job.budget).replace(/,/g, ""));
  const [doneBy, setDoneBy] = useState(deadline);
  const [milestones, setMilestones] = useState<Draft[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalCents = paidBy === "project" ? cents(bid) : milestones.reduce((sum, m) => sum + cents(m.amount), 0);
  const overBy = totalCents - budgetCents;
  const lastDate = paidBy === "project" ? doneBy : milestones.at(-1)?.date ?? "";

  function pickMilestones() {
    setPaidBy("milestone");
    // Start from the bid so far, as one milestone they can split up
    if (milestones.length === 0) {
      setMilestones([{ title: "", amount: bid, date: doneBy }]);
      setEditing(0);
    }
  }

  function change(i: number, field: keyof Draft, value: string) {
    setMilestones((all) => all.map((m, j) => (j === i ? { ...m, [field]: value } : m)));
    setError(null);
  }

  function add() {
    setMilestones((all) => [...all, { title: "", amount: "", date: "" }]);
    setEditing(milestones.length);
  }

  function remove(i: number) {
    setMilestones((all) => all.filter((_, j) => j !== i));
    setEditing(null);
  }

  // Returns the first problem in plain words, or null when it's ready to send
  function problem(): string | null {
    if (coverLetter.trim().length < 30) return "Write a few lines in your cover letter so the client knows why you.";
    if (paidBy === "project") {
      if (!priceFormat.test(bid.trim())) return "Enter your bid as a number, like 120.";
      if (Number(bid) < MIN_JOB_PI) return `Bids start at ${MIN_JOB_PI} Pi.`;
      if (!doneBy || doneBy <= today()) return "Pick a finish date after today.";
      return null;
    }
    for (const [i, m] of milestones.entries()) {
      const n = i + 1;
      if (!m.title.trim()) return `Give milestone ${n} a name.`;
      if (!priceFormat.test(m.amount.trim()) || Number(m.amount) < MIN_STAGE_PI) return `Milestone ${n} needs at least ${MIN_STAGE_PI} Pi.`;
      if (!m.date || m.date <= today()) return `Pick a date after today for milestone ${n}.`;
      const before = milestones[i - 1];
      if (before && m.date <= before.date) return `Milestone ${n} should be due after milestone ${i}.`;
    }
    if (totalCents < MIN_JOB_PI * 100) return `Bids start at ${MIN_JOB_PI} Pi in total.`;
    return null;
  }

  function send() {
    const p = problem();
    if (p) {
      setError(p);
      return;
    }
    const list =
      paidBy === "project"
        ? [{ title: job.title, amount: Number(bid).toFixed(7), dueAt: toIso(doneBy) }]
        : milestones.map((m) => ({ title: m.title.trim(), amount: Number(m.amount).toFixed(7), dueAt: toIso(m.date) }));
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
          className={`${inputClass} mt-1.5 resize-none leading-relaxed`}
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
            <div className={`${inputClass} mt-1.5 flex items-center gap-2`}>
              <input value={bid} onChange={(e) => setBid(e.target.value)} inputMode="decimal" className="w-full bg-transparent outline-none" />
              <span className="text-[#6F7C75]">Pi</span>
            </div>
          </label>
          <label>
            <span className="text-[13px] font-semibold">Done by</span>
            <input type="date" value={doneBy} min={today()} onChange={(e) => setDoneBy(e.target.value)} className={`${inputClass} mt-1.5`} />
          </label>
        </div>
      ) : (
        <div className="mt-3">
          <div className="overflow-hidden rounded-[14px] bg-white">
            {milestones.map((m, i) =>
              editing === i ? (
                <div key={i} className="space-y-2 border-b border-[#EEEAE0] p-3 last:border-0">
                  <input
                    value={m.title}
                    onChange={(e) => change(i, "title", e.target.value)}
                    placeholder={`Milestone ${i + 1}, e.g. Logo`}
                    aria-label={`Milestone ${i + 1} name`}
                    autoFocus
                    className={`${inputClass} bg-[#F6F4EE]`}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div className={`${inputClass} flex items-center gap-2 bg-[#F6F4EE]`}>
                      <input
                        value={m.amount}
                        onChange={(e) => change(i, "amount", e.target.value)}
                        inputMode="decimal"
                        placeholder="40"
                        aria-label={`Milestone ${i + 1} price`}
                        className="w-full bg-transparent outline-none"
                      />
                      <span className="text-[#6F7C75]">Pi</span>
                    </div>
                    <input
                      type="date"
                      value={m.date}
                      min={today()}
                      onChange={(e) => change(i, "date", e.target.value)}
                      aria-label={`Milestone ${i + 1} due date`}
                      className={`${inputClass} bg-[#F6F4EE]`}
                    />
                  </div>
                  <div className="flex justify-between">
                    {milestones.length > 1 ? (
                      <button type="button" onClick={() => remove(i)} className="flex items-center gap-1 text-xs text-fail">
                        <Trash2 size={14} aria-hidden /> Remove
                      </button>
                    ) : (
                      <span />
                    )}
                    <button type="button" onClick={() => setEditing(null)} className="text-xs font-semibold">
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  key={i}
                  type="button"
                  onClick={() => setEditing(i)}
                  className="flex w-full items-center justify-between gap-3 border-b border-[#EEEAE0] px-3 py-2.5 text-left text-[13px] last:border-0"
                >
                  <span className="truncate">
                    {i + 1} · {m.title.trim() || "Untitled"}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <b>{m.amount ? `${m.amount} Pi` : "No price"}</b>
                    <span className="text-[#6F7C75]">· {shortDate(m.date)}</span>
                    <ChevronDown size={14} className="text-[#6F7C75]" aria-hidden />
                  </span>
                </button>
              ),
            )}
          </div>
          {milestones.length < MAX_STAGES && (
            <button type="button" onClick={add} className="mt-2 flex items-center gap-1 text-[13px] font-semibold">
              <Plus size={15} aria-hidden /> Add a milestone
            </button>
          )}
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

const inputClass =
  "w-full rounded-xl bg-white px-3.5 py-3 text-[15px] outline-none ring-2 ring-transparent placeholder:text-[#8A958F] focus-within:ring-ink";

function Choice({ on, onClick, title, hint }: { on: boolean; onClick: () => void; title: string; hint: string }) {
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
