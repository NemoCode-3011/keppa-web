import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { DISPUTE_REASONS, useJob, useJobAction, type JobAction, type JobDetail, type JobStage, type StageStatus } from "../api/jobs";
import { formatPi, timeLeft } from "../lib/format";
import { RELEASE_AFTER_DAYS, REVIEW_AFTER_DAYS } from "../lib/rules";
import { DeliverSheet } from "../components/job/DeliverSheet";
import { ApproveSheet } from "../components/job/ApproveSheet";
import { RequestChangesSheet } from "../components/job/RequestChangesSheet";
import { DisputeSheet } from "../components/job/DisputeSheet";
import { MoreSheet } from "../components/job/MoreSheet";
import { ReviewSheet } from "../components/job/ReviewSheet";
import { FundSheet } from "../components/job/FundSheet";
import { ConfirmSheet } from "../components/job/ConfirmSheet";
import { MessageButton } from "../components/messages/MessageButton";

type OpenSheet = "fund" | "deliver" | "approve" | "request_changes" | "dispute" | "release" | "request_refund" | "accept_refund" | "decline_refund" | "more" | "review" | null;

// "Logo" becomes "the logo" inside a sentence
const inSentence = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const showDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" }) : "");

// One plain label per status. Amber is kept for "needs paying", so it stands out from everything else.
const STATUS: Record<StageStatus, { label: string; pill: string }> = {
  awaiting_payment: { label: "Waiting for payment", pill: "bg-[#FBEFD5] text-[#7A5410]" },
  in_progress: { label: "In progress", pill: "bg-[#E3EED8] text-moss" },
  delivered: { label: "Waiting for review", pill: "bg-ink text-lime" },
  changes_requested: { label: "Changes requested", pill: "bg-[#E9E6DC] text-ink" },
  flagged: { label: "In dispute", pill: "bg-[#F6DEDA] text-fail" },
  refund_requested: { label: "Refund requested", pill: "bg-[#F6DEDA] text-fail" },
  paid: { label: "Paid", pill: "bg-lime text-ink" },
  refunded: { label: "Refunded", pill: "bg-[#E9E6DC] text-[#4F5F57]" },
  upcoming: { label: "Later", pill: "bg-[#E9E6DC] text-[#4F5F57]" },
};

// The bold line for disputed milestones: who did what
function pausedLead(stage: JobStage, job: JobDetail): string | null {
  const other = job.otherPerson;
  const freelancer = job.role === "freelancer";
  if (stage.status === "flagged") {
    const mine = stage.disputedBy ? stage.disputedBy === job.role : !freelancer;
    const why = stage.disputeReason ? `: ${DISPUTE_REASONS[stage.disputeReason].toLowerCase()}` : ".";
    return `${mine ? "You" : other} raised a dispute${why}`;
  }
  if (stage.status === "refund_requested") return freelancer ? `${other} asked for a refund.` : "You asked for a refund.";
  return null;
}

// How long is left before Keppa steps in, for the corner of the card
function cornerNote(stage: JobStage): string {
  if ((stage.status === "flagged" || stage.status === "refund_requested") && stage.reviewAt && !stage.inReview)
    return `${timeLeft(stage.reviewAt)} to sort it`;
  if (stage.status === "changes_requested") return "Timer stopped";
  return `Due ${showDate(stage.dueAt)}`;
}

// What's happening with the current milestone, in plain words, for whoever is looking
function currentLine(stage: JobStage, job: JobDetail): string {
  const other = job.otherPerson;
  const work = `the ${inSentence(stage.title)}`;
  const freelancer = job.role === "freelancer";
  switch (stage.status) {
    case "awaiting_payment":
      return freelancer
        ? `Waiting for ${other} to fund this milestone. Don't start yet. We'll tell you when the money is in.`
        : `${other} starts once you fund this milestone.`;
    case "in_progress":
      return freelancer
        ? `The money is in. When you send ${work}, ${other} has ${RELEASE_AFTER_DAYS} days to take a look. No reply? You get paid anyway.`
        : `${other} is working on ${work}. We'll tell you when it's sent.`;
    case "delivered":
      return freelancer
        ? `Sent. No reply in ${timeLeft(stage.releaseAt ?? stage.dueAt)}? You get paid anyway.`
        : `${other} sent ${work}. Approve it, or request changes. If you don't reply in ${timeLeft(stage.releaseAt ?? stage.dueAt)}, ${other} gets paid automatically.`;
    case "changes_requested":
      return freelancer
        ? `The ${formatPi(stage.amount)} Pi is still held by Keppa. Send the fixed version and ${other} gets ${RELEASE_AFTER_DAYS} days to review it.`
        : `${other} is making the changes. When the fixed version comes in, you get ${RELEASE_AFTER_DAYS} days to review it.`;
    case "flagged":
      return freelancer
        ? `The ${formatPi(stage.amount)} Pi is still held by Keppa. Send a fixed version, or refund ${other}. If you can't agree in ${REVIEW_AFTER_DAYS} days, Keppa will review it.`
        : `${other} can send a fixed version. If you can't agree in ${REVIEW_AFTER_DAYS} days, Keppa will review it.`;
    case "refund_requested":
      if (stage.inReview) return "Keppa is reviewing this. We'll tell you both what we decide.";
      return freelancer
        ? `If you decline, Keppa will review it.`
        : `We've asked ${other} to agree. If ${other} declines, Keppa will review it.`;
    default:
      return "";
  }
}

function MilestoneRow({ stage }: { stage: JobStage }) {
  const paid = stage.status === "paid";
  const later = stage.status === "upcoming";
  const { label } = STATUS[stage.status];
  return (
    <li className="flex items-center justify-between gap-3 border-b border-[#EEEAE0] px-3 py-3 text-[13px] last:border-0">
      <span className={`flex min-w-0 items-center gap-2.5 ${later ? "text-[#6F7C75]" : ""}`}>
        <span
          className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
            paid ? "bg-ink text-paper" : later ? "border-[1.5px] border-[#B9B2A2]" : "border-[1.5px] border-ink"
          }`}
        >
          {stage.number}
        </span>
        <span className="truncate">{stage.title}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <b className="text-ink">{formatPi(stage.amount)} Pi</b>
        {paid ? (
          <span key={stage.paidAt} className="stamp-land rounded-stamp border-2 border-ink bg-lime px-1.5 py-px text-[10px] font-black tracking-widest">
            PAID
          </span>
        ) : (
          <span className="text-[#6F7C75]">· {label}</span>
        )}
      </span>
    </li>
  );
}

// A job that's been agreed: the milestones, and the one thing to do next
export default function Job() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: job, isPending, error, refetch } = useJob(id);
  const action = useJobAction(id);
  const [sheet, setSheet] = useState<OpenSheet>(null);

  if (isPending) return <p className="min-h-dvh bg-paper pt-24 text-center text-[#4F5F57]">Opening the job…</p>;
  if (error || !job) {
    return (
      <div className="min-h-dvh bg-paper px-6 pt-24 text-center text-ink">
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
  function run(kind: JobAction, done: string, body: Omit<Parameters<typeof action.mutate>[0], "stage" | "action"> = {}) {
    if (!current && kind !== "cancel" && kind !== "review") return;
    action.mutate(
      { stage: current?.number ?? 0, action: kind, ...body },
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

  function funded() {
    queryClient.invalidateQueries({ queryKey: ["job", id] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }

  const actions = (
    <>
      {can("fund") && current && (
        <button type="button" onClick={() => setSheet("fund")} className={primary}>
          Fund milestone {current.number}
        </button>
      )}
      {can("deliver") && current && (
        <button type="button" onClick={() => setSheet("deliver")} className={primary}>
          {current.status === "flagged" || current.status === "changes_requested"
            ? "Send the fixed version"
            : `Send the ${inSentence(current.title)} to ${other}`}
        </button>
      )}
      {can("release") && current && (
        <button type="button" onClick={() => setSheet("release")} className={primary}>
          Release {formatPi(current.amount)} Pi to {other}
        </button>
      )}
      {can("request_refund") && (
        <button type="button" onClick={() => setSheet("request_refund")} className={secondary}>
          Request a refund
        </button>
      )}
      {can("accept_refund") && current && (
        <button
          type="button"
          onClick={() => setSheet("accept_refund")}
          className={current.status === "refund_requested" ? primary : secondary}
        >
          {current.status === "refund_requested" ? "Accept refund" : `Refund ${other}`}
        </button>
      )}
      {can("decline_refund") && (
        <>
          <button type="button" onClick={() => setSheet("decline_refund")} className={secondary}>
            Decline
          </button>
          <p className="mt-1.5 text-center text-xs text-[#6F7C75]">If you decline, Keppa will review it.</p>
        </>
      )}
      {can("approve") && current && (
        <button
          type="button"
          onClick={() => setSheet("approve")}
          className={current.status === "changes_requested" ? secondary : primary}
        >
          Approve and pay {formatPi(current.amount)} Pi
        </button>
      )}
      {can("request_changes") && (
        <button type="button" onClick={() => setSheet("request_changes")} className={secondary}>
          Request changes
        </button>
      )}
      {can("dispute") && (
        <button type="button" onClick={() => setSheet("dispute")} className="mt-1 h-11 w-full text-sm text-[#4F5F57] underline">
          Raise a dispute
        </button>
      )}
      {isFreelancer && (can("nudge") || can("cancel")) && (
        <button type="button" onClick={() => setSheet("more")} className="mt-1 h-11 w-full text-sm underline">
          More options
        </button>
      )}
      {/* Finished jobs: the client can leave one review, which helps the freelancer win the next client */}
      {can("review") && (
        <button type="button" onClick={() => setSheet("review")} className={primary}>
          Leave a review for {other}
        </button>
      )}
    </>
  );

  return (
    <div className="min-h-dvh bg-paper pb-56 text-ink lg:grid lg:grid-cols-[420px_minmax(0,1fr)] lg:pb-0">
      <header className="rounded-b-3xl bg-ink px-4 pb-5 pt-4 text-paper lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:rounded-none lg:px-10 lg:py-10">
        <Link to="/home" className="inline-flex items-center gap-1.5 text-[13px] text-[#C9D6CF]">
          <ArrowLeft size={15} aria-hidden /> Home
        </Link>
        <p className="mt-3.5 text-[13px] text-[#C9D6CF] lg:mt-auto">{isFreelancer ? `For @${other.toLowerCase()}` : `With @${other.toLowerCase()}`}</p>
        <h1 className="mt-1.5 text-[38px] font-extrabold uppercase leading-[0.92] font-stretch-[62%] lg:text-[60px]">{job.title}</h1>
        <dl className="mt-4 grid grid-cols-3 gap-2">
          <Figure label="Total" value={job.total} />
          <Figure label="Safe with Keppa" value={job.held} lime />
          <Figure label={isFreelancer ? "Paid to you" : "Paid out"} value={job.paidOut} />
        </dl>
      </header>

      <main className="mx-auto w-full max-w-md px-3.5 pt-4 lg:mx-0 lg:max-w-2xl lg:px-16 lg:pt-20">
        {current ? (
          <section className="rounded-[18px] bg-white p-3.5 ring-2 ring-ink">
            <div className="flex items-center justify-between gap-3">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[current.status].pill}`}>
                {STATUS[current.status].label}
              </span>
              <span className="text-xs text-[#6F7C75]">{cornerNote(current)}</span>
            </div>
            <div className="mt-2.5 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs text-[#6F7C75]">Milestone {current.number}</p>
                <p className="text-lg font-bold">{current.title}</p>
              </div>
              <p className="text-[26px] font-extrabold leading-none font-stretch-[70%]">{formatPi(current.amount)} Pi</p>
            </div>
            {current.deliverables && <p className="mt-1.5 text-xs text-[#6F7C75]">Agreed: {current.deliverables}</p>}
            {pausedLead(current, job) && <p className="mt-2.5 text-sm font-bold">{pausedLead(current, job)}</p>}

            {/* What the client asked to change, in their words */}
            {current.changeRequest && current.status === "changes_requested" && (
              <div className="mt-2.5 rounded-xl bg-[#F6F4EE] p-3">
                <p className="text-xs text-[#4F5F57]">
                  {isFreelancer ? `${other}'s request` : "Your request"} · round {current.changeRound ?? 1}
                </p>
                <p className="mt-1 text-sm leading-relaxed">"{current.changeRequest}"</p>
              </div>
            )}

            {/* The dispute details, in the words of whoever raised it */}
            {current.holdReason && (current.status === "flagged" || current.status === "refund_requested") && (
              <div className="mt-2.5 rounded-xl bg-[#F6F4EE] p-3">
                <p className="text-xs font-bold">
                  {(current.disputedBy ? current.disputedBy === job.role : !isFreelancer) ? "What you said" : `What ${other} said`}
                </p>
                <p className="mt-1 text-sm leading-relaxed">"{current.holdReason}"</p>
              </div>
            )}

            <p className="mt-2.5 text-[13px] leading-relaxed text-[#3F5148]">{currentLine(current, job)}</p>

            {/* The freelancer's delivery note, so the client knows what to check */}
            {current.note && current.status === "delivered" && (
              <div className="mt-3 rounded-xl bg-[#F6F4EE] p-3">
                <p className="text-xs text-[#4F5F57]">
                  {isFreelancer ? "Your note" : `${other}'s note`} · {showDate(current.deliveredAt)}
                </p>
                <p className="mt-1 text-sm leading-relaxed">"{current.note}"</p>
                {current.link && (
                  <a
                    href={current.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-sm font-semibold underline"
                  >
                    Open the work <ExternalLink size={13} aria-hidden />
                  </a>
                )}
              </div>
            )}
          </section>
        ) : (
          <section className="rounded-[18px] bg-white p-4">
            <p className="font-bold">Every milestone is paid.</p>
            <p className="mt-1 text-sm text-[#3F5148]">This job is finished.</p>
          </section>
        )}

        <h2 className="mt-5 text-[13px] font-bold">All milestones</h2>
        <ol className="mt-2 overflow-hidden rounded-[14px] bg-white">
          {job.stages.map((s) => (
            <MilestoneRow key={s.number} stage={s} />
          ))}
        </ol>

        <div className="mt-4">
          <MessageButton kind="contract" id={job.id} other={other.toLowerCase()} jobTitle={job.title} />
        </div>

        <div className="mt-8 hidden pb-12 lg:block">{actions}</div>
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper lg:hidden">
        <div className="mx-auto max-w-md px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3">
          {actions}
          {job.status === "done" && (
            <Link
              to="/home"
              className={`flex h-12 items-center justify-center rounded-full font-semibold ${can("review") ? "mt-1 text-sm underline" : "bg-ink text-paper"}`}
            >
              Back to Home
            </Link>
          )}
        </div>
      </footer>

      {current && (
        <>
          <FundSheet open={sheet === "fund"} onClose={() => setSheet(null)} job={job} stage={current} onFunded={funded} />
          <DeliverSheet
            open={sheet === "deliver"}
            onClose={() => setSheet(null)}
            stage={current}
            client={other}
            pending={action.isPending}
            onSend={(note, link) => run("deliver", `Sent to ${other}`, { note, link })}
          />
          <ApproveSheet
            open={sheet === "approve"}
            onClose={() => setSheet(null)}
            stage={current}
            freelancer={other}
            pending={action.isPending}
            onConfirm={() => run("approve", `${formatPi(current.amount)} Pi paid to ${other}`)}
          />
          <RequestChangesSheet
            open={sheet === "request_changes"}
            onClose={() => setSheet(null)}
            freelancer={other}
            pending={action.isPending}
            onSend={(note) => run("request_changes", `Sent. ${other} will fix it.`, { note })}
          />
          <DisputeSheet
            open={sheet === "dispute"}
            onClose={() => setSheet(null)}
            other={other}
            pending={action.isPending}
            onSend={(reason, note) => run("dispute", `Dispute raised. We've told ${other}.`, { reason, note })}
          />
          <ConfirmSheet
            open={sheet === "release"}
            onClose={() => setSheet(null)}
            title={`Release ${formatPi(current.amount)} Pi to ${other}?`}
            body={`This pays ${other} for the ${inSentence(current.title)}. You can't undo it.`}
            confirm={`Release ${formatPi(current.amount)} Pi`}
            pending={action.isPending}
            onConfirm={() => run("release", `${formatPi(current.amount)} Pi paid to ${other}`)}
          />
          <ConfirmSheet
            open={sheet === "request_refund"}
            onClose={() => setSheet(null)}
            title="Request a refund?"
            body={`We'll ask ${other} to agree. If ${other} declines, Keppa will look at what happened and decide.`}
            confirm="Request a refund"
            pending={action.isPending}
            onConfirm={() => run("request_refund", `Refund requested. We've asked ${other}.`)}
          />
          <ConfirmSheet
            open={sheet === "accept_refund"}
            onClose={() => setSheet(null)}
            title={`Refund ${other} ${formatPi(current.amount)} Pi?`}
            body={`The ${formatPi(current.amount)} Pi for the ${inSentence(current.title)} goes back to ${other}. You can't undo it.`}
            confirm={`Refund ${formatPi(current.amount)} Pi`}
            pending={action.isPending}
            onConfirm={() => run("accept_refund", `${formatPi(current.amount)} Pi refunded to ${other}`)}
          />
          <ConfirmSheet
            open={sheet === "decline_refund"}
            onClose={() => setSheet(null)}
            title="Decline the refund?"
            body={`Keppa will look at what ${other} asked for and what you sent, then decide where the ${formatPi(current.amount)} Pi goes.`}
            confirm="Decline and ask Keppa to review"
            pending={action.isPending}
            onConfirm={() => run("decline_refund", "Keppa will review it. We'll tell you both what we decide.")}
          />
        </>
      )}
      <ReviewSheet
        open={sheet === "review"}
        onClose={() => setSheet(null)}
        freelancer={other}
        pending={action.isPending}
        onSend={(note) => run("review", `Thanks! It's on ${other}'s passport now.`, { note })}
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

const primary = "h-12 w-full rounded-full bg-ink font-semibold text-paper active:scale-[0.98]";
const secondary = "mt-2 h-12 w-full rounded-full border-[1.5px] border-ink font-semibold active:scale-[0.98]";

function Figure({ label, value, lime = false }: { label: string; value: string; lime?: boolean }) {
  return (
    <div>
      <dt className="text-[11px] text-[#A9BDB3]">{label}</dt>
      <dd className={`text-[22px] font-extrabold font-stretch-[70%] lg:text-[28px] ${lime ? "text-lime" : ""}`}>{formatPi(value)} Pi</dd>
    </div>
  );
}
