import { Link } from "react-router";
import type { JobSummary } from "../../types/models";

// One job in two lines, with dots for its stages: dark = paid, lime = waiting, grey = still ahead
export function JobRow({ job }: { job: JobSummary }) {
  const current = Math.min(job.stagesPaid + 1, job.stagesTotal);
  const who = job.role === "client" ? `You hired ${job.otherPerson}` : `For ${job.otherPerson}`;

  return (
    <Link
      to={`/jobs/${job.id}`}
      className="flex items-center justify-between gap-3 border-b border-[#D9D2C3] py-3 last:border-b-0"
    >
      <div className="min-w-0">
        <p className="truncate text-[15px] font-bold">{job.title}</p>
        <p className="mt-0.5 text-[13px] text-[#4F5F57]">
          {who} · stage {current} of {job.stagesTotal}
        </p>
      </div>
      <span className="flex shrink-0 gap-1" aria-label={`${job.stagesPaid} of ${job.stagesTotal} stages paid`}>
        {Array.from({ length: job.stagesTotal }, (_, i) => (
          <span
            key={i}
            className={`size-2 rounded-full ${
              i < job.stagesPaid
                ? "bg-ink"
                : i < job.stagesPaid + job.stagesWaiting
                  ? "bg-lime ring-[1.5px] ring-ink"
                  : "bg-[#C9C2B2]"
            }`}
          />
        ))}
      </span>
    </Link>
  );
}