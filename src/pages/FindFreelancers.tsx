import { useDeferredValue, useState } from "react";
import { Link } from "react-router";
import { Search, X } from "lucide-react";
import { SKILLS, type Skill } from "../api/jobBoard";
import { useFreelancers, type FreelancerCard } from "../api/people";
import { Avatar } from "../components/jobboard/People";
import { SideNav, TabBar } from "../components/layout/TabBar";
import { Logo } from "../components/ui/Logo";

// For clients: look for people instead of waiting for proposals.
// Same layout as Find work, so the two feel like one app.
export default function FindFreelancers() {
  const [skill, setSkill] = useState<Skill | "All">("All");
  const [search, setSearch] = useState("");
  const q = useDeferredValue(search);
  const { data: people, isPending, isError, refetch, isFetching } = useFreelancers(q, skill);

  return (
    <div className="min-h-dvh bg-paper text-ink lg:grid lg:grid-cols-[420px_minmax(0,1fr)]">
      <header className="rounded-b-3xl bg-ink px-4 pb-[18px] pt-[22px] text-paper lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:rounded-none lg:px-10 lg:py-10">
        <div className="mb-8 hidden lg:block">
          <Link to="/home" aria-label="Keppa home" className="inline-block">
            <Logo size={36} tone="paper" />
          </Link>
          <div className="mt-5">
            <SideNav />
          </div>
        </div>
        {/* "Freelancers" is a long word, so it gets a smaller size than "Find work" to fit the panel */}
        <h1 className="text-[46px] font-extrabold uppercase leading-[0.88] font-stretch-[62%] lg:text-[60px]">Find freelancers</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#C9D6CF] lg:mt-4 lg:text-base">
          Every number comes from paid jobs on Keppa. Invite someone to apply for one of your jobs.
        </p>

        <label className="mt-3.5 flex items-center gap-2 rounded-full bg-paper px-3.5 py-2.5 text-ink lg:mt-8">
          <Search size={18} className="shrink-0 text-[#6F7C75]" aria-hidden />
          <span className="sr-only">Search freelancers</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name or skill, e.g. menus"
            className="w-full bg-transparent text-sm outline-none placeholder:text-[#6F7C75]"
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="text-[#6F7C75]">
              <X size={16} />
            </button>
          )}
        </label>

        <div className="-mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:mt-4 lg:flex-wrap lg:px-0">
          {(["All", ...SKILLS] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSkill(s)}
              aria-pressed={skill === s}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs lg:text-sm ${
                skill === s ? "bg-lime font-semibold text-ink" : "border border-[#3E6B5A] text-paper"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      <main className="px-3.5 pb-28 pt-4 lg:px-10 lg:pb-12 lg:pt-10">
        {isPending ? (
          <p className="mt-10 text-center text-[#4F5F57]">Loading freelancers…</p>
        ) : isError ? (
          <div className="mt-10 text-center">
            <p className="font-semibold">Couldn't load freelancers.</p>
            <button type="button" onClick={() => refetch()} className="mt-4 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper">
              Try again
            </button>
          </div>
        ) : people.length === 0 ? (
          <div className="mt-10 text-center">
            <p className="font-semibold">No one matches that yet.</p>
            <p className="mt-1 text-sm text-[#4F5F57]">Try another skill, or post a job and let people apply.</p>
          </div>
        ) : (
          <>
            <p className="mb-2.5 ml-0.5 text-xs text-[#6F7C75]">
              {people.length} freelancer{people.length === 1 ? "" : "s"} · most paid jobs first
            </p>
            <div className={`grid gap-2.5 lg:grid-cols-2 ${isFetching ? "opacity-60" : ""}`}>
              {people.map((p) => (
                <Card key={p.username} person={p} />
              ))}
            </div>
          </>
        )}
      </main>

      <TabBar />
    </div>
  );
}

const demo = import.meta.env.VITE_USE_MOCKS === "true";

function Card({ person: p }: { person: FreelancerCard }) {
  // Only facts: someone with no paid jobs is "New on Keppa", not a 0% on-time rate
  const record =
    p.jobsPaid === 0
      ? "New on Keppa"
      : `${p.jobsPaid} paid job${p.jobsPaid === 1 ? "" : "s"} · ${p.onTimeRate}% on time · ${p.reviews} review${p.reviews === 1 ? "" : "s"}`;
  return (
    <Link to={`/p/${p.username}`} className="block rounded-2xl bg-white p-3.5 active:scale-[0.99]">
      <div className="flex items-center gap-3">
        <Avatar name={p.username} strong={p.jobsPaid > 0} />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[15px] font-semibold">
            @{p.username}
            {p.verified && <span className="text-[11px] font-semibold text-moss">✓ Pi verified{demo ? " (demo)" : ""}</span>}
          </p>
          <p className="truncate text-[13px] text-[#3F5148]">{p.headline || "No headline yet"}</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-[#6F7C75]">
        {p.skills.join(" · ") || "No skills listed"} · {record}
        {p.samples > 0 && ` · ${p.samples} sample${p.samples === 1 ? "" : "s"}`}
      </p>
    </Link>
  );
}
