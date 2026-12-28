import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useCloseJob, useJobPost, type JobPostDetail } from "../api/jobBoard";
import { ConfirmSheet } from "../components/job/ConfirmSheet";
import { ProposalSheet } from "../components/jobboard/ProposalSheet";
import { formatPi, timeAgo } from "../lib/format";
import { RELEASE_AFTER_DAYS } from "../lib/rules";
import type { User } from "../types/models";

const longDate = (iso: string) => new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });
const monthYear = (iso: string) => new Date(iso).toLocaleDateString("en", { month: "short", year: "numeric" });

// One job on the board. Public, so a shared link opens for anyone.
// Phone: green header on top, details below, the button pinned at the bottom.
// Laptop: the green header becomes a side panel.
export default function JobPost() {
  const { id = "" } = useParams();
  const user = useQueryClient().getQueryData<User>(["me"]);
  const { data: job, isPending, error, refetch } = useJobPost(id, user?.username ?? null);
  const [applying, setApplying] = useState(false);
  const [closing, setClosing] = useState(false);
  const close = useCloseJob(id);

  if (isPending) return <p className="min-h-dvh bg-paper pt-24 text-center text-[#4F5F57]">Opening the job…</p>;

  if (error || !job) {
    const gone = error?.message === "not_found";
    return (
      <div className="min-h-dvh bg-paper px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">{gone ? "This job isn't open anymore." : "Couldn't open this job."}</p>
        <div className="mt-4 flex justify-center gap-2.5">
          {!gone && (
            <button type="button" onClick={() => refetch()} className="h-11 rounded-full border-[1.5px] border-ink px-5 text-sm font-semibold">
              Try again
            </button>
          )}
          <Link to="/jobs" className="flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-paper">
            See other jobs
          </Link>
        </div>
      </div>
    );
  }

  const action = <Action job={job} user={user ?? null} onApply={() => setApplying(true)} onClose={() => setClosing(true)} />;

  return (
    <div className={`min-h-dvh bg-paper ${job.isMine && job.open ? "pb-44" : "pb-32"} text-ink lg:grid lg:grid-cols-[420px_minmax(0,1fr)] lg:pb-0`}>
      <header className="rounded-b-3xl bg-ink px-4 pb-5 pt-4 text-paper lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:rounded-none lg:px-10 lg:py-10">
        <Link to="/jobs" className="inline-flex items-center gap-1.5 text-[13px] text-[#C9D6CF]">
          <ArrowLeft size={15} aria-hidden /> Jobs
        </Link>

        <div className="mt-3.5 flex items-center justify-between gap-3 lg:mt-auto">
          <ClientTag paidJobs={job.client.paidJobs} />
          <span className="text-xs text-[#A9BDB3]">Posted {timeAgo(job.postedAt).toLowerCase()}</span>
        </div>
        <h1 className="mt-3 text-[40px] font-extrabold uppercase leading-[0.92] font-stretch-[62%] lg:text-[64px]">{job.title}</h1>
        <div className="mt-3.5 flex items-end justify-between gap-4">
          <p className="text-xs leading-relaxed text-[#C9D6CF] lg:text-sm">
            {job.skill} · due {longDate(job.deadline)}
            <br />
            {job.applicants} proposal{job.applicants === 1 ? "" : "s"}
          </p>
          <div className="text-right">
            <p className="text-[11px] text-[#A9BDB3]">Budget</p>
            <p className="text-[38px] font-extrabold leading-none font-stretch-[70%] lg:text-[52px]">{formatPi(job.budget)} Pi</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pt-5 lg:mx-0 lg:max-w-2xl lg:px-16 lg:pt-20">
        <h2 className="text-[13px] font-bold">About the job</h2>
        <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-[#3F5148]">{job.description}</p>

        <h2 className="mt-6 text-[13px] font-bold">How payment works</h2>
        <ol className="mt-2 space-y-1.5 text-sm leading-snug text-[#3F5148]">
          {[
            "Send a proposal with your price.",
            "The client pays into Keppa before work starts.",
            `You're paid when the client approves the work, or after ${RELEASE_AFTER_DAYS} days.`,
          ].map((line, i) => (
            <li key={line} className="flex gap-2.5">
              <span className="font-bold text-ink">{i + 1}</span>
              {line}
            </li>
          ))}
        </ol>

        <h2 className="mt-6 text-[13px] font-bold">About the client</h2>
        <Link to={`/p/${job.client.username}`} className="mt-2 flex items-center justify-between rounded-2xl bg-white px-3.5 py-3">
          <span className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-full bg-ink font-bold text-lime">
              {job.client.username.charAt(0).toUpperCase()}
            </span>
            <span>
              <span className="block text-sm font-semibold">@{job.client.username}</span>
              <span className="block text-xs text-[#6F7C75]">
                {job.client.paidJobs > 0 ? `Paid ${job.client.paidJobs} job${job.client.paidJobs === 1 ? "" : "s"}` : "No jobs paid yet"} · on Keppa
                since {monthYear(job.clientSince)}
              </span>
            </span>
          </span>
          <ChevronRight size={18} className="text-[#6F7C75]" aria-hidden />
        </Link>

        {/* Laptop: the button sits under the details */}
        <div className="mt-8 hidden pb-12 lg:block">{action}</div>
      </main>

      {/* Phone: always in reach of the thumb */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <div className="mx-auto max-w-md">{action}</div>
      </div>

      {closing && (
        <ConfirmSheet
          open
          onClose={() => setClosing(false)}
          title="Close this job?"
          body={
            job.applicants > 0
              ? `It comes off the board, and the ${job.applicants} ${job.applicants === 1 ? "person" : "people"} who applied will be told. Any offer you've sent is withdrawn. This can't be undone.`
              : "It comes off the board and no one else can apply. This can't be undone."
          }
          confirm="Close job"
          pending={close.isPending}
          onConfirm={() =>
            close.mutate(undefined, {
              onSuccess: () => {
                setClosing(false);
                toast("Job closed");
              },
              onError: () => toast("Couldn't close the job. Try again."),
            })
          }
        />
      )}
      {applying && <ProposalSheet job={job} open onClose={() => setApplying(false)} />}
    </div>
  );
}

function ClientTag({ paidJobs }: { paidJobs: number }) {
  if (paidJobs === 0) {
    return <span className="rounded-full bg-paper/15 px-2.5 py-1 text-xs font-semibold text-paper">New client</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2.5 py-1 text-xs font-semibold text-ink">
      <Check size={13} strokeWidth={3} aria-hidden />
      Paid {paidJobs} job{paidJobs === 1 ? "" : "s"} on Keppa
    </span>
  );
}

// The one thing to do here, which depends on who's looking
type ActionProps = { job: JobPostDetail; user: User | null; onApply: () => void; onClose: () => void };

function Action({ job, user, onApply, onClose }: ActionProps) {
  const button = "flex h-[52px] w-full items-center justify-center rounded-full text-[15px] font-bold active:scale-[0.99]";

  if (!user) {
    return (
      <Link to="/" className={`${button} bg-ink text-paper`}>
        Sign in with Pi to apply
      </Link>
    );
  }
  if (job.isMine) {
    return (
      <>
        {job.status === "closed" && <p className="pb-2 text-center text-sm text-[#4F5F57]">You closed this job.</p>}
        <Link to={`/jobs/${job.id}/proposals`} className={`${button} bg-ink text-paper`}>
          See proposals ({job.applicants})
        </Link>
        {job.open && (
          <div className="mt-2 flex gap-2">
            <Link to={`/jobs/${job.id}/edit`} className="flex h-11 flex-1 items-center justify-center rounded-full border-[1.5px] border-ink text-sm font-semibold">
              Edit job
            </Link>
            <button type="button" onClick={onClose} className="h-11 flex-1 rounded-full border border-[#CFC9BA] text-sm text-[#4F5F57]">
              Close job
            </button>
          </div>
        )}
      </>
    );
  }
  if (job.status === "closed") {
    return <p className="py-3 text-center text-sm text-[#4F5F57]">The client closed this job.</p>;
  }
  if (!job.open) {
    return <p className="py-3 text-center text-sm text-[#4F5F57]">Someone has been hired for this job.</p>;
  }
  // Clients can look at other jobs, but only freelancer accounts apply
  if (user.type === "client") {
    return <p className="py-3 text-center text-sm text-[#4F5F57]">Only freelancer accounts can apply for jobs.</p>;
  }
  if (job.myProposalId) {
    return (
      <p className="flex items-center justify-center gap-1.5 py-3 text-sm font-semibold">
        <Check size={16} strokeWidth={3} className="text-moss" aria-hidden /> Proposal sent. We'll let you know when the client replies.
      </p>
    );
  }
  return (
    <>
      {job.invite && (
        <p className="pb-2.5 text-center text-sm">
          <b>@{job.invite.client} invited you to apply.</b>
          {job.invite.message && <span className="block text-[13px] text-[#3F5148]">"{job.invite.message}"</span>}
        </p>
      )}
      <button type="button" onClick={onApply} className={`${button} bg-ink text-paper`}>
        Apply now
      </button>
    </>
  );
}
