import type { FreelancerSummary } from "../../api/hiring";

// A round letter for a person. "strong" for people with a record, plain for newcomers.
export function Avatar({ name, strong = true, size = 38 }: { name: string; strong?: boolean; size?: number }) {
  return (
    <span
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${strong ? "bg-ink text-lime" : "bg-[#E9E6DC] text-ink"}`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

// "23 jobs paid · 96% on time", or a neutral line for someone new
export function FreelancerRecord({ freelancer }: { freelancer: FreelancerSummary }) {
  if (freelancer.jobsPaid === 0) return <span className="text-xs font-semibold text-[#6F7C75]">New on Keppa</span>;
  return (
    <span className="text-xs font-semibold text-moss">
      {freelancer.jobsPaid} job{freelancer.jobsPaid === 1 ? "" : "s"} paid · {freelancer.onTimeRate}% on time
    </span>
  );
}
