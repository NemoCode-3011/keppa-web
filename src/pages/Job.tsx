import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { useJob, useJobAction, type JobAction, type JobDetail, type JobStage } from "../api/jobs";
import { formatPi, timeLeft } from "../lib/format";
import { DeliverSheet } from "../components/job/DeliverSheet";
import { ApproveSheet } from "../components/job/ApproveSheet";
import { FlagSheet } from "../components/job/FlagSheet";
import { MoreSheet } from "../components/job/MoreSheet";
import { VouchSheet } from "../components/job/VouchSheet";

type OpenSheet = "deliver" | "approve" | "flag" | "more" | "vouch" | null;

// "Logo" becomes "the logo" inside a sentence
const inSentence = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const showDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" }) : "";

// The one line under each stage, in plain words, worded for whoever is looking
function stageLine(stage: JobStage, job: JobDetail): string {
  const other = job.otherPerson;
  const isFreelancer = job.role === "freelancer";
  switch (stage.status) {
    case "paid":
      return `Paid ${showDate(stage.paidAt)}`;
    case "delivered":
      return isFreelancer ? `Sent · waiting for ${other}` : `${other} sent it · take a look`;
    case "flagged":
      return "Something's wrong · payment on hold";
    case "refunded":
      return `Money went back to ${isFreelancer ? other : "you"}`;
    case "in_progress":
      return `Working on it · due ${showDate(stage.dueAt)}`;
    default:
      return `Due ${showDate(stage.dueAt)}`;
  }
}

function StageRow({ stage, job, current }: { stage: JobStage; job: JobDetail; current: boolean }) {
  const paid = stage.status === "paid";
  const later = stage.status === "upcoming";

  return (
    <div
      className={`flex items-start justify-between gap-3 border-b-[1.5px] border-dashed border-[#D3CCBC] py-3 last:border-b-0 ${
        current ? "-mx-2 rounded-card border-[1.5px] border-solid !border-ink bg-white px-2" : ""
      }`}
    >
      <div className="flex gap-2.5">
        <span
          className={`mt-px flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
            paid ? "bg-ink text-paper" : "border-[1.5px] border-ink"
          } ${later ? "border-[#8A968F] text-[#8A968F]" : ""}`}
        >
          {stage.number}
        </span>
        <div>
          <p className={`text-[15px] font-bold ${later ? "text-[#6F7C75]" : ""}`}>{stage.title}</p>
          <p
            className={`mt-0.5 text-xs ${
              stage.status === "flagged" ? "text-fail" : later ? "text-[#7C8882]" : "text-[#4F5F57]"
            } ${stage.status === "delivered" && job.role === "client" ? "font-semibold !text-ink" : ""}`}
          >
            {stageLine(stage, job)}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className={`text-sm font-bold tabular-nums ${later ? "text-[#6F7C75]" : ""}`}>{formatPi(stage.amount)} Pi</p>
        {paid && (
          <span
            key={stage.paidAt}
            className="stamp-land mt-1 inline-block rounded-stamp border-2 border-ink bg-lime px-1.5 py-px text-[10px] font-black tracking-[0.1em]"
          >
            PAID
          </span>
        )}
      </div>
    </div>
  );
}

export default function Job() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: job, isPending, error, refetch } = useJob(id);
  const action = useJobAction(id);
  const [sheet, setSheet] = useState<OpenSheet>(null);

  if (isPending) return <p className="min-h-dvh bg-[#E9E6DC] pt-24 text-center text-[#4F5F57]">Opening the job…</p>;
  if (error || !job) {
    return (
      <div className="min-h-dvh bg-[#E9E6DC] px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">We couldn't open this job.</p>
        <button type="button" onClick={() => refetch()} className="mt-3 h-11 underline">
          Try again
        </button>
      </div>
    );
  }

  const isFreelancer = job.role === "freelancer";
  const other = job.otherPerson;
  const current = job.stages.find((s) => s.status !== "paid" && s.status !== "refunded");
  const can = (a: JobAction) => job.allowedActions.includes(a);

  // Run an action, close the sheet, and say what happened in a short toast
  function run(kind: JobAction, done: string, note?: string) {
    if (!current && kind !== "cancel" && kind !== "vouch") return;
    action.mutate(
      { stage: current?.number ?? 0, action: kind, note },
      {
        onSuccess: () => {
          setSheet(null);
          toast(done);
          if (kind === "cancel") navigate("/home");
        },
        onError: (e) => toast(e.message),
      },
    );
  }

  const summary = isFreelancer
    ? `${formatPi(job.paidOut)} of ${formatPi(job.total)} Pi paid to you · ${formatPi(job.held)} Pi safe with Keppa`
    : `${formatPi(job.paidOut)} of ${formatPi(job.total)} Pi paid · ${formatPi(job.held)} Pi safe with Keppa`;

  // The plain-words line above the button: what happens next, and the 3-day timer when it matters
  let hint = "";
  if (job.status === "done") hint = "Every stage is paid. This job is finished.";
  else if (current?.status === "in_progress" && isFreelancer)
    hint = `When you send it, ${other} has 3 days to take a look. No reply? You get paid anyway.`;
  else if (current?.status === "in_progress") hint = `${other} is working on the ${inSentence(current.title)}. We'll tell you when it's sent.`;
  else if (current?.status === "delivered" && current.releaseAt)
    hint = isFreelancer
      ? `No reply in ${timeLeft(current.releaseAt)}? You get paid anyway.`
      : `Happy with it? If you don't reply in ${timeLeft(current.releaseAt)}, ${other} gets paid automatically.`;
  else if (current?.status === "flagged")
    hint = isFreelancer ? `You won't get paid for this part until you and ${other} sort it out.` : `${other} won't get paid for this part until you both sort it out.`;

  return (
    <div className="min-h-dvh bg-[#E9E6DC] pb-48 text-ink">
      <div className="mx-auto max-w-md">
        <header className="px-2 pt-3">
          <Link to="/home" className="flex h-11 w-11 items-center justify-center" aria-label="Back to dashboard">
            <ChevronLeft size={24} strokeWidth={1.75} />
          </Link>
        </header>

        <div className="px-5 pb-3">
          <p className="text-sm text-[#4F5F57]">{isFreelancer ? `For ${other}` : `You hired ${other}`}</p>
          <h1 className="mt-0.5 text-[24px] font-extrabold leading-tight font-stretch-110%">{job.title}</h1>
          <p className="mt-1 text-[13px] text-[#4F5F57] tabular-nums">{summary}</p>
        </div>

        <div className="px-3.5">
          <div className="receipt-paper bg-paper px-4 pb-6 pt-2">
            {job.stages.map((s) => (
              <StageRow key={s.number} stage={s} job={job} current={s.number === current?.number} />
            ))}
          </div>
        </div>

        {/* The freelancer's delivery note, so the client knows what to check */}
        {current?.note && (current.status === "delivered" || current.status === "flagged") && (
          <div className="mx-3.5 mt-3 rounded-card border border-line bg-white p-3.5">
            <p className="text-xs text-[#4F5F57]">
              {isFreelancer ? "Your note" : `${other}'s note`} · {showDate(current.deliveredAt)}
            </p>
            <p className="mt-1 text-sm leading-relaxed">"{current.note}"</p>
          </div>
        )}
      </div>

      <footer className="fixed inset-x-0 bottom-0 border-t border-line bg-[#E9E6DC]">
        <div className="mx-auto max-w-md px-4 pb-4 pt-3">
          {hint && <p className="mb-2.5 text-center text-xs leading-snug text-[#4F5F57]">{hint}</p>}

          {can("deliver") && current && (
            <button type="button" onClick={() => setSheet("deliver")} className="h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98]">
              Send the {inSentence(current.title)} to {other}
            </button>
          )}

          {can("approve") && current && (
            <button type="button" onClick={() => setSheet("approve")} className="h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98]">
              Pay {other} {formatPi(current.amount)} Pi
            </button>
          )}

          {can("flag") && (
            <button type="button" onClick={() => setSheet("flag")} className="mt-1 h-11 w-full text-sm underline">
              Something's wrong
            </button>
          )}

          {isFreelancer && (can("nudge") || can("cancel")) && (
            <button type="button" onClick={() => setSheet("more")} className="mt-1 h-11 w-full text-sm underline">
              More options
            </button>
          )}

          {/* Finished jobs: the client can vouch once, which helps the freelancer win the next client */}
          {can("vouch") && (
            <button
              type="button"
              onClick={() => setSheet("vouch")}
              className="h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98]"
            >
              Vouch for {other}
            </button>
          )}

          {job.status === "done" && (
            <Link
              to="/home"
              className={`flex h-12 items-center justify-center rounded-btn font-semibold ${
                can("vouch") ? "mt-1 text-sm underline" : "bg-ink text-paper"
              }`}
            >
              Back to dashboard
            </Link>
          )}
        </div>
      </footer>

      {current && (
        <>
          <DeliverSheet
            open={sheet === "deliver"}
            onClose={() => setSheet(null)}
            stage={current}
            client={other}
            pending={action.isPending}
            onSend={(note) => run("deliver", `Sent to ${other}`, note)}
          />
          <ApproveSheet
            open={sheet === "approve"}
            onClose={() => setSheet(null)}
            stage={current}
            freelancer={other}
            pending={action.isPending}
            onConfirm={() => run("approve", `${formatPi(current.amount)} Pi paid to ${other}`)}
          />
          <FlagSheet
            open={sheet === "flag"}
            onClose={() => setSheet(null)}
            stage={current}
            freelancer={other}
            pending={action.isPending}
            onFlag={(reason) => run("flag", `Got it. ${other} won't get paid until you sort it out.`, reason)}
          />
        </>
      )}
      <VouchSheet
        open={sheet === "vouch"}
        onClose={() => setSheet(null)}
        freelancer={other}
        pending={action.isPending}
        onSend={(text) => run("vouch", `Thanks! It's on ${other}'s passport now.`, text)}
      />
      <MoreSheet
        open={sheet === "more"}
        onClose={() => setSheet(null)}
        client={other}
        actions={job.allowedActions}
        pending={action.isPending}
        onAction={(a) => run(a, a === "nudge" ? `We reminded ${other}` : "Job cancelled")}
      />
    </div>
  );
}