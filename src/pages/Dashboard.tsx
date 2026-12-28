import { useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Briefcase, ChevronRight, FilePlus2 } from "lucide-react";
import { useDashboard } from "../api/jobs";
import { useMyOffers } from "../api/hiring";
import { useMyInvites, useNotifications } from "../api/people";
import { hasToken, setToken } from "../api/client";
import { resetDemo, setCurrentUser } from "../api/mock/db";
import { formatPi, timeAgo } from "../lib/format";
import { EmptyPassportCard, PassportCard } from "../components/passport/PassportCard";
import { recordLine } from "../lib/passport";
import { RELEASE_AFTER_DAYS } from "../lib/rules";
import { WaitingCard } from "../components/job/WaitingCard";
import { JobRow } from "../components/job/JobRow";
import { Logo } from "../components/ui/Logo";
import { SideNav, TabBar } from "../components/layout/TabBar";
import type { AccountType, Dashboard as DashboardData, MyProposal, User } from "../types/models";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// The small menu behind the avatar: the only places to go from here
function AvatarMenu({ user, light = false }: { user: User; light?: boolean }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  function signOut() {
    setToken(null);
    // Demo mode: forget this tab's demo account, so the next sign-in asks again
    setCurrentUser(null);
    queryClient.clear();
    navigate("/", { replace: true });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex size-10 items-center justify-center rounded-full font-extrabold ${
          light ? "bg-paper text-ink" : "bg-ink text-lime"
        } ${open ? "ring-[3px] ring-lime" : ""}`}
        aria-label="Open menu"
        aria-expanded={open}
      >
        {user.username.charAt(0).toUpperCase()}
      </button>

      {open && (
        <>
          {/* Tap anywhere else to close */}
          <button
            type="button"
            className="fixed inset-0 z-30 cursor-default bg-ink/20"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          />
          <div className="absolute right-0 top-12 z-40 w-52 rounded-xl bg-paper p-1.5 text-ink shadow-[0_14px_34px_rgba(0,0,0,.25)]">
            <div className="border-b border-line px-3 pb-2.5 pt-2">
              <p className="text-sm font-extrabold">@{user.username}</p>
              <p className="text-xs text-[#4F5F57]">Signed in with Pi</p>
            </div>
            <Link to="/me" className="block px-3 py-3 text-sm font-semibold">
              My passport
            </Link>
            {useMocks && (
              <button
                type="button"
                onClick={() => {
                  resetDemo();
                  window.location.reload();
                }}
                className="block w-full border-t border-line px-3 py-3 text-left text-sm"
              >
                Reset the demo
              </button>
            )}
            <button
              type="button"
              onClick={signOut}
              className="block w-full border-t border-line px-3 py-3 text-left text-sm text-fail"
            >
              Sign out
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// The bell next to your avatar, with how many things are new
function NotesBell({ light = false }: { light?: boolean }) {
  const unread = useNotifications().data?.filter((n) => n.unread).length ?? 0;
  return (
    <Link
      to="/notifications"
      aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
      className={`relative flex size-10 items-center justify-center rounded-full ${light ? "text-paper" : "text-ink"}`}
    >
      <Bell size={21} aria-hidden />
      {unread > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-lime px-1 text-[10px] font-bold text-ink">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}

// The card at the top: your passport for freelancers, the money you've put in for clients
function TopCard({ data, username }: { data: DashboardData; username: string }) {
  if (data.type === "freelancer") {
    return data.passport.count === 0 && data.active.length === 0 ? (
      <EmptyPassportCard />
    ) : (
      <PassportCard passport={data.passport} held={data.held} username={username} />
    );
  }
  return (
    <section className="rounded-[18px] bg-ink p-4 text-paper">
      <p className="text-xs text-[#C9D6CF]">Safe with Keppa</p>
      {Number(data.held) > 0 ? (
        <p className="text-[34px] font-extrabold leading-none font-stretch-[70%]">
          {formatPi(data.held)} <span className="text-lime">Pi</span>
        </p>
      ) : (
        <p className="text-2xl font-extrabold">Nothing held yet</p>
      )}
      <p className="mt-1 text-xs text-[#C9D6CF]">
        Paid out when you approve the work. No reply in {RELEASE_AFTER_DAYS} days? It's paid automatically.
      </p>
      <Link to="/jobs/new" className="mt-3 flex h-11 items-center justify-center rounded-full bg-paper text-sm font-bold text-ink">
        Post a job
      </Link>
      <Link to="/freelancers" className="mt-2 flex h-11 items-center justify-center rounded-full border border-paper/40 text-sm font-semibold">
        Find freelancers
      </Link>
    </section>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5 lg:mt-0 lg:mb-10">
      <h2 className="text-[13px] font-bold lg:text-base">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

const PROPOSAL_TAG: Record<MyProposal["status"], { label: string; className: string }> = {
  sent: { label: "Sent", className: "bg-[#E9E6DC] text-[#4F5F57]" },
  offer: { label: "Offer received", className: "bg-ink text-lime" },
  hired: { label: "Hired", className: "bg-lime text-ink" },
  declined: { label: "Declined", className: "bg-[#E9E6DC] text-[#6F7C75]" },
  closed: { label: "Job closed", className: "bg-[#E9E6DC] text-[#6F7C75]" },
};

// Everything on Home below the top card, for one mode. Empty sections don't show at all.
function Sections({ data }: { data: DashboardData }) {
  const { data: offers } = useMyOffers();
  const working = data.type === "freelancer";
  const invites = useMyInvites().data;
  const nothing =
    data.waitingOnYou.length === 0 &&
    data.active.length === 0 &&
    !offers?.length &&
    !(working && invites?.length) &&
    (working ? data.proposals.length === 0 : data.posts.length === 0);

  if (nothing) {
    return (
      <section className="mt-6 rounded-[20px] bg-white p-5 lg:mx-auto lg:mt-[14vh] lg:max-w-md lg:p-8 lg:text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-[#E3EED8] text-moss lg:mx-auto">
          {working ? <Briefcase size={22} aria-hidden /> : <FilePlus2 size={22} aria-hidden />}
        </span>
        <h2 className="mt-4 text-lg font-bold lg:text-2xl">{working ? "Nothing running yet" : "No posts yet"}</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-[#3F5148]">
          {working
            ? "Find a job you like and send a proposal. Jobs you're hired for show up here."
            : `Post a job and pick someone from the proposals. It's free to post. You fund one milestone at a time, and Keppa holds each payment until you approve the work or ${RELEASE_AFTER_DAYS} days pass with no reply.`}
        </p>
        <Link
          to={working ? "/jobs" : "/jobs/new"}
          className="mt-5 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-paper"
        >
          {working ? "Find work" : "Post a job"}
        </Link>
      </section>
    );
  }

  return (
    <>
      {offers && offers.length > 0 && (
        <Section title={working ? "Offers for you" : "Counter-offers for you"}>
          <div className="space-y-2">
            {offers.map((o) => (
              <Link key={o.id} to={`/offers/${o.id}`} className="flex items-center justify-between gap-3 rounded-2xl bg-ink px-3.5 py-3 text-paper">
                <span className="min-w-0">
                  <span className="block text-[11px] text-[#C9D6CF]">
                    @{o.latestBy} sent you {o.versions.length > 1 ? "a counter-offer" : "an offer"}
                  </span>
                  <span className="block truncate text-sm font-semibold">{o.jobTitle}</span>
                </span>
                <span className="shrink-0 text-[22px] font-extrabold leading-none font-stretch-[70%]">{formatPi(o.total)} Pi</span>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {working && invites && invites.length > 0 && (
        <Section title="Invited to apply">
          <div className="space-y-2">
            {invites.map((inv) => (
              <Link key={inv.id} to={`/jobs/${inv.jobId}`} className="block rounded-2xl bg-white px-3.5 py-3 ring-2 ring-ink">
                <span className="flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-[11px] text-[#6F7C75]">@{inv.client} invited you</span>
                    <span className="block truncate text-sm font-semibold">{inv.jobTitle}</span>
                  </span>
                  <span className="shrink-0 text-[20px] font-extrabold leading-none font-stretch-[70%]">{formatPi(inv.budget)} Pi</span>
                </span>
                {inv.message && <span className="mt-1.5 block text-xs text-[#3F5148]">"{inv.message}"</span>}
              </Link>
            ))}
          </div>
        </Section>
      )}

      {data.waitingOnYou.length > 0 && (
        <Section title="Waiting on you">
          <div className="space-y-2">
            {data.waitingOnYou.map((item) => (
              <WaitingCard key={`${item.jobId}-${item.stageNumber}`} item={item} />
            ))}
          </div>
        </Section>
      )}

      {!working && data.posts.length > 0 && (
        <Section title="Your posts">
          <div className="space-y-2">
            {data.posts.map((post) => (
              <Link key={post.id} to={`/jobs/${post.id}/proposals`} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3.5 py-3">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{post.title}</span>
                  <span className="mt-0.5 block text-xs text-[#6F7C75]">
                    Posted {timeAgo(post.postedAt).toLowerCase()} · {formatPi(post.budget)} Pi
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-0.5 text-xs font-bold">
                  {post.proposals} proposal{post.proposals === 1 ? "" : "s"} <ChevronRight size={14} aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {data.active.length > 0 && (
        <Section title={working ? "Your jobs" : "Your hires"}>
          <div className="overflow-hidden rounded-2xl bg-white">
            {data.active.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </div>
        </Section>
      )}

      {working && data.proposals.length > 0 && (
        <Section title="Your proposals">
          <div className="overflow-hidden rounded-2xl bg-white">
            {data.proposals.map((p) => (
              <Link
                key={p.id}
                to={`/jobs/${p.jobId}`}
                className={`flex items-center justify-between gap-3 border-b border-[#EEEAE0] px-3.5 py-2.5 text-[13px] last:border-0 ${
                  p.status === "declined" || p.status === "closed" ? "text-[#6F7C75]" : ""
                }`}
              >
                <span className="truncate">{p.jobTitle}</span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${PROPOSAL_TAG[p.status].className}`}>
                  {PROPOSAL_TAG[p.status].label}
                </span>
              </Link>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

// Laptops only: the green side panel with you, the switch and the money
function LaptopCover({ user, data, type }: { user: User; data?: DashboardData; type: AccountType }) {
  return (
    <aside className="relative hidden h-dvh w-125 shrink-0 flex-col bg-[radial-gradient(ellipse_80%_60%_at_30%_70%,#17543F_0%,transparent_70%),linear-gradient(180deg,#0E3B2E,#0A2C22)] px-14 py-11 text-paper lg:flex">
      <div className="pointer-events-none absolute inset-4.5 rounded-[14px] border border-lime/20" />

      {/* Logo and you on top, the main places on their own row so they never squeeze */}
      <div className="relative flex items-center justify-between">
        <span className="rounded-[8px] ring-1 ring-paper/25">
          <Logo size={30} />
        </span>
        <div className="flex items-center gap-1">
          <NotesBell light />
          <AvatarMenu user={user} light />
        </div>
      </div>
      <div className="relative mt-5">
        <SideNav />
      </div>

      <div className="relative mt-auto">
        <p className="text-[22px] font-semibold text-paper/85">Hi, {user.username}</p>
        <p className="mt-1 text-[15px] text-paper/60">{type === "freelancer" ? "Freelancer account" : "Client account"}</p>

        {data && Number(data.held) === 0 && (
          // A giant "0" reads as broken, so say it in words until there's money
          <>
            <p className="mt-7 text-[15px] text-paper/60">Safe with Keppa</p>
            <p className="mt-1 text-[34px] font-extrabold leading-tight">Nothing held yet</p>
            <p className="mt-3 text-[15px] text-paper/80">
              {type === "freelancer"
                ? "When a client funds a milestone for you, it shows here."
                : `When you fund a milestone, Keppa holds it here until you approve the work, or ${RELEASE_AFTER_DAYS} days pass with no reply.`}
            </p>
          </>
        )}
        {data && Number(data.held) > 0 && (
          <>
            <p className="mt-7 text-[15px] text-paper/60">Safe with Keppa</p>
            <p className="text-[96px] font-black leading-[0.95] tracking-[-0.02em] tabular-nums font-stretch-125%">
              {formatPi(data.held)}
              <span className="ml-3 text-[44px] tracking-normal text-lime">Pi</span>
            </p>
            {type === "freelancer" ? (
              <Link to="/me" className="mt-4 block text-[15px] text-paper/80">
                {recordLine(data.passport)} ›
              </Link>
            ) : (
              <p className="mt-4 text-[15px] text-paper/80">
                Paid out when you approve the work. No reply in {RELEASE_AFTER_DAYS} days? It's paid automatically.
              </p>
            )}
          </>
        )}

        <Link
          to={type === "freelancer" ? "/jobs" : "/jobs/new"}
          className="mt-10 flex h-13 items-center justify-center rounded-btn bg-paper font-bold text-ink active:scale-[0.98]"
        >
          {type === "freelancer" ? "Find work" : "Post a job"}
        </Link>
        {type === "client" && (
          <Link to="/freelancers" className="mt-2.5 flex h-12 items-center justify-center rounded-btn border border-paper/40 font-semibold">
            Find freelancers
          </Link>
        )}
      </div>
    </aside>
  );
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const user = queryClient.getQueryData<User>(["me"]);
  const { data, isPending, error, refetch } = useDashboard();
  // Fixed at sign-up, so there's nothing to switch
  const type: AccountType = user?.type ?? "freelancer";

  // No sign-in yet (or the page was reloaded): back to the welcome page
  if (!hasToken() && !useMocks) return <Navigate to="/" replace />;
  if (!user) return <Navigate to="/" replace />;
  // Picked nothing yet: finish signing up first
  if (!user.type) return <Navigate to="/start" replace />;

  return (
    <div className="min-h-dvh bg-paper text-ink lg:flex lg:h-dvh lg:overflow-hidden">
      <LaptopCover user={user} data={data} type={type} />

      {/* min-w-0 lets this side shrink with the window instead of running off the edge */}
      <main className="mx-auto max-w-md px-3.5 pb-28 pt-5 lg:mx-0 lg:h-dvh lg:min-w-0 lg:max-w-none lg:flex-1 lg:overflow-y-auto lg:px-16 lg:pb-12 lg:pt-24">
        <div className="lg:max-w-2xl">
          {/* Phone-only header, switch and top card; on laptops these live on the green side */}
          <div className="lg:hidden">
            <header className="flex items-center justify-between">
              <h1 className="text-xl font-bold">Hi, {user.username}</h1>
              <div className="flex items-center gap-1">
                <NotesBell />
                <AvatarMenu user={user} />
              </div>
            </header>
            {data && (
              <div className="mt-3">
                <TopCard data={data} username={user.username} />
              </div>
            )}
          </div>

          {isPending && <p className="mt-10 text-center text-[#4F5F57]">Loading…</p>}
          {error && (
            <div className="mt-10 text-center">
              <p>{error.message}</p>
              <button type="button" onClick={() => refetch()} className="mt-3 h-11 underline">
                Try again
              </button>
            </div>
          )}
          {data && <Sections data={data} />}
        </div>
      </main>

      <TabBar />
    </div>
  );
}
