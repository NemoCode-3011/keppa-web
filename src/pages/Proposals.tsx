import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useJobPost } from "../api/jobBoard";
import { useProposals, useSetProposalStatus, type Proposal } from "../api/hiring";
import { Avatar, FreelancerRecord } from "../components/jobboard/People";
import { NotYours } from "../components/layout/NotYours";
import { formatPi } from "../lib/format";
import type { User } from "../types/models";

// The client's list of proposals for one of their jobs
export default function Proposals() {
  const { id = "" } = useParams();
  const user = useQueryClient().getQueryData<User>(["me"]);
  const { data: job, isPending: jobPending } = useJobPost(id, user?.username ?? null);
  const { data: proposals, isPending, isError, refetch } = useProposals(id);
  const setStatus = useSetProposalStatus(id);

  function decline(p: Proposal) {
    setStatus.mutate(
      { id: p.id, status: "declined" },
      {
        // A quick way back, in case it was the wrong one
        onSuccess: () =>
          toast(`Declined @${p.freelancer.username}`, {
            action: { label: "Undo", onClick: () => setStatus.mutate({ id: p.id, status: "pending" }) },
          }),
      },
    );
  }

  // Proposals are private to the client who posted the job
  if (!jobPending && (!job || !job.isMine)) return <NotYours what="the client who posted this job" />;

  return (
    <div className="min-h-dvh bg-paper pb-12 text-ink">
      <div className="mx-auto max-w-md px-3.5 pt-4 lg:max-w-3xl lg:px-10 lg:pt-12">
        <Link to={`/jobs/${id}`} className="inline-flex items-center gap-1.5 text-[13px] text-[#4F5F57]">
          <ArrowLeft size={15} aria-hidden /> Your job
        </Link>
        <h1 className="mt-3 text-[44px] font-extrabold uppercase leading-[0.9] font-stretch-[62%] lg:text-[72px]">Proposals</h1>
        {job && (
          <p className="mt-1.5 text-[13px] text-[#4F5F57]">
            {job.title} · Your budget: {formatPi(job.budget)} Pi
          </p>
        )}

        {isPending ? (
          <p className="mt-10 text-center text-[#4F5F57]">Loading proposals…</p>
        ) : isError ? (
          <div className="mt-10 text-center">
            <p className="font-semibold">Couldn't load proposals.</p>
            <button type="button" onClick={() => refetch()} className="mt-3 h-11 underline">
              Try again
            </button>
          </div>
        ) : proposals.length === 0 ? (
          <div className="mt-10 text-center">
            <p className="font-semibold">No proposals yet.</p>
            <p className="mt-1 text-sm text-[#4F5F57]">We'll let you know when someone applies.</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-2.5 lg:grid-cols-2">
            {proposals.map((p) => (
              <article key={p.id} className="rounded-[18px] bg-white p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={p.freelancer.username} strong={p.freelancer.jobsPaid > 0} />
                    <div>
                      <p className="text-[15px] font-semibold">@{p.freelancer.username}</p>
                      <FreelancerRecord freelancer={p.freelancer} />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-extrabold leading-none font-stretch-[70%]">{formatPi(p.total)} Pi</p>
                    <p className="mt-0.5 text-[11px] text-[#6F7C75]">
                      {p.paidBy === "project" ? "By project" : `${p.milestones.length} milestones`}
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-[#3F5148]">{p.coverLetter}</p>

                {p.status === "offered" ? (
                  <Link to={p.offerId ? `/offers/${p.offerId}` : `/proposals/${p.id}`} className="mt-3 block text-[13px] font-semibold text-moss underline">
                    Offer sent · view offer
                  </Link>
                ) : p.status === "closed" ? (
                  <p className="mt-3 text-[13px] text-[#6F7C75]">Job closed</p>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <Link
                      to={`/proposals/${p.id}`}
                      className="flex h-10 flex-1 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-paper"
                    >
                      View proposal
                    </Link>
                    <button
                      type="button"
                      onClick={() => decline(p)}
                      className="h-10 rounded-full border border-[#CFC9BA] px-4 text-[13px] text-[#4F5F57]"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
