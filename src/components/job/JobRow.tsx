import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import type { JobSummary } from "../../types/models";

// One running job in two lines: who it's with and how far the money has got
export function JobRow({ job }: { job: JobSummary }) {
  const who = `@${job.otherPerson.toLowerCase()}`;
  return (
    <Link
      to={`/contracts/${job.id}`}
      className="flex items-center justify-between gap-3 border-b border-[#EEEAE0] px-3.5 py-3 last:border-0"
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">
          {job.title} · {who}
        </span>
        <span className="mt-0.5 block text-xs text-[#6F7C75]">
          {job.stagesPaid} of {job.stagesTotal} milestones paid
        </span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-[#6F7C75]" aria-hidden />
    </Link>
  );
}
