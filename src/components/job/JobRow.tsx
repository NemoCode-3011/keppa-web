import { Link } from "react-router";
import type { JobSummary } from "../../types/models";
import { formatPi } from "../../lib/format";

// One active job, receipt style: green = paid, lime = waiting, gray = still ahead
export function JobRow({ job }: { job: JobSummary }) {
  return (
    <Link to={`/jobs/${job.id}`} className="block border-b-[1.5px] border-dashed border-line py-3 last:border-b-0">
      <div className="flex justify-between">
        <span className="font-semibold">{job.title}</span>
        <b className="tabular-nums">{formatPi(job.total)} Pi</b>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6B62]">
        <span>
          with {job.otherPerson} ·{" "}
          <span className="rounded-full bg-[#EFEDE6] px-1.5 py-px">
            {job.role === "freelancer" ? "You're working" : "You're paying"}
          </span>
        </span>
        <span className="flex items-center gap-2">
          {job.stagesPaid} of {job.stagesTotal} paid
          <span className="flex gap-[3px]" aria-hidden="true">
            {Array.from({ length: job.stagesTotal }, (_, i) => (
              <span
                key={i}
                className={`h-[5px] w-4 rounded-sm ${
                  i < job.stagesPaid ? "bg-ink" : i < job.stagesPaid + job.stagesWaiting ? "bg-lime" : "bg-slate-bg"
                }`}
              />
            ))}
          </span>
        </span>
      </div>
    </Link>
  );
}