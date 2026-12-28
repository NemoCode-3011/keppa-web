import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Sheet } from "../ui/Sheet";
import { useInvitableJobs, useSendInvite } from "../../api/people";
import { formatPi } from "../../lib/format";

type Props = { freelancer: string; open: boolean; onClose: () => void };

// Pick one of your open jobs and ask the freelancer to apply. They still send a proposal.
export function InviteSheet({ freelancer, open, onClose }: Props) {
  const { data: jobs, isPending } = useInvitableJobs(freelancer);
  const send = useSendInvite(freelancer);
  const [jobId, setJobId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  function invite() {
    if (!jobId) return setError("Pick a job first.");
    send.mutate(
      { jobId, message: message.trim() },
      {
        onSuccess: () => {
          toast(`Invite sent to @${freelancer}`);
          onClose();
        },
        onError: () => setError("Couldn't send the invite. Try again."),
      },
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title={`Invite @${freelancer} to apply`}>
      {isPending ? (
        <p className="py-6 text-center text-sm text-[#4F5F57]">Loading your jobs…</p>
      ) : !jobs?.length ? (
        <div className="py-2">
          <p className="text-sm text-[#3F5148]">You don't have an open job yet. Post one, then invite @{freelancer} to it.</p>
          <Link to="/jobs/new" className="mt-4 flex h-12 items-center justify-center rounded-full bg-ink font-semibold text-paper">
            Post a job
          </Link>
        </div>
      ) : (
        <>
          <p className="text-sm text-[#4F5F57]">Which job?</p>
          <div className="mt-2 grid gap-2">
            {jobs.map((job) => (
              <button
                key={job.id}
                type="button"
                disabled={Boolean(job.taken)}
                onClick={() => {
                  setJobId(job.id);
                  setError(null);
                }}
                className={`flex items-center justify-between gap-3 rounded-btn px-3 py-2.5 text-left text-sm ${
                  jobId === job.id ? "bg-ink text-paper" : "bg-white"
                } ${job.taken ? "text-[#8A958F]" : ""}`}
              >
                <span className="min-w-0 truncate">{job.title}</span>
                <span className="shrink-0 text-xs">
                  {job.taken ? (job.taken === "invited" ? "Invited" : "Applied") : `${formatPi(job.budget)} Pi`}
                </span>
              </button>
            ))}
          </div>

          <label className="mt-3 block">
            <span className="text-sm text-[#4F5F57]">Message (optional)</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={300}
              rows={2}
              placeholder="Loved your menu work. Would you apply?"
              className="mt-2 w-full resize-none rounded-btn border border-line bg-white p-3 text-base outline-none focus:border-2 focus:border-ink"
            />
          </label>
          <p className="mt-1 text-xs text-[#6F7C75]">@{freelancer} still sends a proposal with a price and milestones.</p>
          {error && (
            <p className="mt-2 text-sm text-fail" role="alert">
              {error}
            </p>
          )}
          <button
            type="button"
            disabled={send.isPending}
            onClick={invite}
            className="mt-4 h-12 w-full rounded-full bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
          >
            {send.isPending ? "Sending…" : "Send invite"}
          </button>
        </>
      )}
    </Sheet>
  );
}
