import { Link } from "react-router";
import { Check } from "lucide-react";
import type { JobPost } from "../../api/jobBoard";
import { dueIn, formatPi, timeAgo } from "../../lib/format";

// One job on the board. Reads in order: who's paying and do they pay,
// what the job is, when it's due and how many have applied, then the budget.
// preview: the same card, but not a link (used on Post a job, before the job exists)
export function JobPostCard({ post, preview = false }: { post: JobPost; preview?: boolean }) {
  const { client } = post;
  const name = client.username.charAt(0).toUpperCase() + client.username.slice(1);
  const body = <CardBody post={post} name={name} />;

  if (preview) return <div className="rounded-[18px] bg-white px-4 py-[15px]">{body}</div>;
  return (
    <Link
      to={`/jobs/${post.id}`}
      className="block rounded-[18px] bg-white px-4 py-[15px] transition-transform active:scale-[0.99] lg:hover:-translate-y-0.5"
    >
      {body}
    </Link>
  );
}

function CardBody({ post, name }: { post: JobPost; name: string }) {
  const { client } = post;
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        {client.paidJobs > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E3EED8] px-2.5 py-1 text-xs font-semibold text-moss">
            <Check size={13} strokeWidth={3} aria-hidden />
            {name} · paid {client.paidJobs} job{client.paidJobs === 1 ? "" : "s"}
          </span>
        ) : (
          // No record yet isn't a bad sign, so it stays neutral
          <span className="rounded-full bg-[#E9E6DC] px-2.5 py-1 text-xs font-semibold text-[#4F5F57]">
            {name} · new client
          </span>
        )}
        <span className="shrink-0 text-xs text-[#6F7C75]">{timeAgo(post.postedAt)}</span>
      </div>

      <div className="mt-2.5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[17px] font-semibold leading-snug">{post.title}</h3>
          <p className="mt-1.5 text-xs text-[#6F7C75]">
            {post.skill} · {dueIn(post.deadline)} · {post.applicants} proposal{post.applicants === 1 ? "" : "s"}
          </p>
        </div>
        <p className="shrink-0 text-[28px] font-extrabold leading-none font-stretch-[70%]">
          {formatPi(post.budget)} Pi
        </p>
      </div>
    </>
  );
}

// Grey stand-ins while the list loads, the same size as real cards so nothing jumps
export function JobPostCardSkeleton() {
  return (
    <div className="animate-pulse rounded-[18px] bg-white px-4 py-[15px]" aria-hidden>
      <div className="h-6 w-36 rounded-full bg-[#ECE9E0]" />
      <div className="mt-3 flex items-end justify-between">
        <div>
          <div className="h-4 w-48 rounded bg-[#ECE9E0]" />
          <div className="mt-2 h-3 w-32 rounded bg-[#ECE9E0]" />
        </div>
        <div className="h-7 w-16 rounded bg-[#ECE9E0]" />
      </div>
    </div>
  );
}
