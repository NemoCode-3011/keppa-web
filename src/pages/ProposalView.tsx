import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useProposal } from "../api/hiring";
import { useJobPost } from "../api/jobBoard";
import { NotYours } from "../components/layout/NotYours";
import type { User } from "../types/models";
import { Avatar, FreelancerRecord } from "../components/jobboard/People";
import { OfferSheet } from "../components/jobboard/OfferSheet";
import { MessageButton } from "../components/messages/MessageButton";
import { formatPi } from "../lib/format";

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });

// One proposal in full, for the client deciding who to hire
export default function ProposalView() {
  const { id = "" } = useParams();
  const user = useQueryClient().getQueryData<User>(["me"]);
  const { data: p, isPending, error } = useProposal(id);
  // Which job it's for tells us whether the person looking is that job's client
  const { data: job, isPending: jobPending } = useJobPost(p?.jobId ?? "", user?.username ?? null);
  const [hiring, setHiring] = useState(false);

  if (isPending || (p && jobPending)) return <p className="min-h-dvh bg-paper pt-24 text-center text-[#4F5F57]">Opening the proposal…</p>;
  if (error || !p) {
    return (
      <div className="min-h-dvh bg-paper px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">Couldn't open this proposal.</p>
        <Link to="/home" className="mt-4 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-paper">
          Back to Home
        </Link>
      </div>
    );
  }

  if (!job || !job.isMine) return <NotYours what="the client who posted this job" />;

  const name = `@${p.freelancer.username}`;

  return (
    <div className="min-h-dvh bg-paper pb-32 text-ink lg:pb-12">
      <div className="mx-auto max-w-md px-4 pt-4 lg:max-w-2xl lg:pt-12">
        <Link to={`/jobs/${p.jobId}/proposals`} className="inline-flex items-center gap-1.5 text-[13px] text-[#4F5F57]">
          <ArrowLeft size={15} aria-hidden /> Proposals
        </Link>

        <Link to={`/p/${p.freelancer.username}`} className="mt-4 flex items-center justify-between rounded-[18px] bg-white p-3.5">
          <span className="flex items-center gap-3">
            <Avatar name={p.freelancer.username} strong={p.freelancer.jobsPaid > 0} size={46} />
            <span>
              <span className="block text-lg font-bold">{name}</span>
              <FreelancerRecord freelancer={p.freelancer} />
            </span>
          </span>
          <span className="flex items-center gap-0.5 text-xs font-semibold">
            Passport <ChevronRight size={16} aria-hidden />
          </span>
        </Link>

        <p className="mt-5 text-[13px] text-[#4F5F57]">Proposal for {p.jobTitle}</p>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="text-sm font-semibold">Bid</span>
          <span className="text-[34px] font-extrabold leading-none font-stretch-[70%]">{formatPi(p.total)} Pi</span>
        </div>

        <h2 className="mt-5 text-[13px] font-bold">Cover letter</h2>
        <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-[#3F5148]">{p.coverLetter}</p>

        <h2 className="mt-5 text-[13px] font-bold">{p.paidBy === "project" ? "Paid by project" : "Milestones"}</h2>
        <ol className="mt-2 overflow-hidden rounded-[14px] bg-white">
          {p.milestones.map((m, i) => (
            <li key={i} className="flex justify-between gap-3 border-b border-[#EEEAE0] px-3 py-2.5 text-[13px] last:border-0">
              <span className="min-w-0">
                {p.paidBy === "project" ? "Whole job" : `${i + 1} · ${m.title}`}
                {m.deliverables && <span className="block text-xs text-[#6F7C75]">You'll get: {m.deliverables}</span>}
              </span>
              <span>
                <b>{formatPi(m.amount)} Pi</b> <span className="text-[#6F7C75]">· {shortDate(m.dueAt)}</span>
              </span>
            </li>
          ))}
        </ol>

        {/* Ask a question before deciding */}
        <div className="mt-6">
          <MessageButton kind="proposal" id={p.id} other={p.freelancer.username} jobTitle={p.jobTitle} />
        </div>

        <div className="mt-3 hidden lg:block">
          <HireAction status={p.status} name={name} offerId={p.offerId} onHire={() => setHiring(true)} />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <div className="mx-auto max-w-md">
          <HireAction status={p.status} name={name} offerId={p.offerId} onHire={() => setHiring(true)} />
        </div>
      </div>

      {hiring && <OfferSheet proposal={p} open onClose={() => setHiring(false)} />}
    </div>
  );
}

function HireAction({ status, name, offerId, onHire }: { status: string; name: string; offerId: string | null; onHire: () => void }) {
  // An offer is out: go to it, which shows whose turn it is and any counter-offer
  if (status === "offered" && offerId)
    return (
      <Link to={`/offers/${offerId}`} className="flex h-[52px] w-full items-center justify-center rounded-full bg-ink text-[15px] font-bold text-paper">
        View offer
      </Link>
    );
  if (status === "closed") return <p className="py-3 text-center text-sm text-[#4F5F57]">You closed this job.</p>;
  if (status === "declined") return <p className="py-3 text-center text-sm text-[#4F5F57]">You declined this proposal.</p>;
  return (
    <button type="button" onClick={onHire} className="h-[52px] w-full rounded-full bg-ink text-[15px] font-bold text-paper active:scale-[0.99]">
      Hire {name}
    </button>
  );
}
