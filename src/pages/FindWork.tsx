import { useDeferredValue, useState } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { SKILLS, useJobBoard, type Skill } from "../api/jobBoard";
import { useMyProfile } from "../api/profile";
import { JobPostCard, JobPostCardSkeleton } from "../components/jobboard/JobPostCard";
import { SideNav, TabBar } from "../components/layout/TabBar";
import { Logo } from "../components/ui/Logo";
import type { User } from "../types/models";

// The job board. Anyone can look; applying needs a sign-in.
// Phone: green header on top, cards below, tabs at the bottom.
// Laptop: the green header becomes a side panel, cards sit in two columns.
export default function FindWork() {
  const [skill, setSkill] = useState<Skill | null>(null);
  const [search, setSearch] = useState("");
  // Typing stays smooth; the list catches up a moment later
  const q = useDeferredValue(search);
  const { data: posts, isPending, isError, refetch, isFetching } = useJobBoard({ skill, q });

  const filtering = Boolean(skill || q.trim());
  const signedIn = Boolean(useQueryClient().getQueryData<User>(["me"]));

  // Jobs in your own skills go first, newest first within each group.
  // Signed-out visitors and people with no skills picked just see newest first.
  const mySkills = useMyProfile().data?.skills ?? [];
  const yoursFirst = mySkills.length > 0 && !skill;
  const list = posts ?? [];
  const sorted = yoursFirst
    ? [...list.filter((p) => mySkills.includes(p.skill)), ...list.filter((p) => !mySkills.includes(p.skill))]
    : list;

  function clearFilters() {
    setSkill(null);
    setSearch("");
  }

  return (
    <div className="min-h-dvh bg-paper text-ink lg:grid lg:grid-cols-[420px_minmax(0,1fr)]">
      <header className="rounded-b-3xl bg-ink px-4 pb-[18px] pt-[22px] text-paper lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:rounded-none lg:px-10 lg:py-10">
        <div className="mb-8 hidden lg:block">
          <Link to="/home" aria-label="Keppa home" className="inline-block">
            <Logo size={36} tone="paper" />
          </Link>
          <div className="mt-5">
            <SideNav />
          </div>
        </div>

        <h1 className="text-[46px] font-extrabold uppercase leading-[0.88] font-stretch-[62%] lg:text-[88px]">
          Find work
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#C9D6CF] lg:mt-4 lg:text-base">
          The client's money is held before you start.
          <br />
          You're paid as each part is approved.
        </p>

        <label className="mt-3.5 flex items-center gap-2 rounded-full bg-paper px-3.5 py-2.5 text-ink lg:mt-8">
          <Search size={18} className="shrink-0 text-[#6F7C75]" aria-hidden />
          <span className="sr-only">Search jobs</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Logo, website, video…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-[#6F7C75]"
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="text-[#6F7C75]">
              <X size={16} />
            </button>
          )}
        </label>

        {/* Scrolls sideways on a phone, wraps on a laptop */}
        <div className="-mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:mt-4 lg:flex-wrap lg:px-0">
          <Chip active={skill === null} onClick={() => setSkill(null)}>
            All
          </Chip>
          {SKILLS.map((s) => (
            <Chip key={s} active={skill === s} onClick={() => setSkill(skill === s ? null : s)}>
              {s}
            </Chip>
          ))}
        </div>
      </header>

      <main className="px-3.5 pb-28 pt-4 lg:px-10 lg:pb-12 lg:pt-10">
        {isPending ? (
          <div className="grid gap-2.5 lg:grid-cols-2">
            <JobPostCardSkeleton />
            <JobPostCardSkeleton />
            <JobPostCardSkeleton />
          </div>
        ) : isError ? (
          <div className="mt-10 text-center">
            <p className="font-semibold">Couldn't load jobs.</p>
            <p className="mt-1 text-sm text-[#4F5F57]">Check your connection and try again.</p>
            <button type="button" onClick={() => refetch()} className="mt-4 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper">
              Try again
            </button>
          </div>
        ) : sorted.length === 0 ? (
          <div className="mt-10 text-center">
            <p className="font-semibold">
              {filtering ? `No ${skill ? skill.toLowerCase() + " " : ""}jobs${q.trim() ? ` for "${q.trim()}"` : ""} yet.` : "No open jobs right now."}
            </p>
            <p className="mt-1 text-sm text-[#4F5F57]">New jobs show up here as soon as they're posted.</p>
            {filtering && (
              <button type="button" onClick={clearFilters} className="mt-4 rounded-full border border-ink px-5 py-2.5 text-sm font-semibold">
                See all jobs
              </button>
            )}
          </div>
        ) : (
          <>
            <p className={`mb-2.5 ml-0.5 text-xs text-[#6F7C75] ${isFetching ? "opacity-60" : ""}`}>
              {sorted.length} open job{sorted.length === 1 ? "" : "s"} · {yoursFirst ? "your skills first" : "newest first"}
            </p>
            <div className={`grid gap-2.5 lg:grid-cols-2 ${isFetching ? "opacity-60" : ""}`}>
              {sorted.map((post) => (
                <JobPostCard key={post.id} post={post} />
              ))}
            </div>
          </>
        )}
      </main>

      <TabBar />

      {/* Visitors can look around; applying starts with signing in on the welcome page */}
      {!signedIn && (
        <div className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md items-center justify-between gap-3 rounded-[22px] bg-ink py-2.5 pl-4 pr-2.5 text-paper lg:inset-x-auto lg:right-10 lg:w-96">
          <span className="text-sm">Sign in to apply for jobs</span>
          <Link to="/" className="shrink-0 rounded-full bg-lime px-4 py-2 text-sm font-semibold text-ink">
            Sign in with Pi
          </Link>
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full px-3 py-1.5 text-xs whitespace-nowrap lg:text-sm ${
        active ? "bg-lime font-semibold text-ink" : "border border-[#3E6B5A] text-paper"
      }`}
    >
      {children}
    </button>
  );
}
