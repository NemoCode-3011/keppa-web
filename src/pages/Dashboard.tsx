import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useDashboard } from "../api/jobs";
import { hasToken, setToken } from "../api/client";
import { formatPi } from "../lib/format";
import { PassportCard, EmptyPassportCard, recordLine, sharePassport } from "../components/passport/PassportCard";
import { WaitingCard } from "../components/job/WaitingCard";
import { JobRow } from "../components/job/JobRow";
import { Logo } from "../components/ui/Logo";
import { HowItWorks } from "../components/welcome/HowItWorks";
import type { Dashboard as DashboardData, User } from "../types/models";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// The small menu behind the avatar: the only places to go from here
function AvatarMenu({ user, light = false }: { user: User; light?: boolean }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  function signOut() {
    setToken(null);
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
            <Link to="/me#finished" className="block px-3 py-3 text-sm font-semibold">
              Finished jobs
            </Link>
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

// Laptops only: the green "cover" side of the open passport, with you and your money
function LaptopCover({ user, data, isEmpty }: { user: User; data?: DashboardData; isEmpty: boolean }) {
  return (
    <aside className="relative hidden h-dvh w-[500px] shrink-0 flex-col bg-[radial-gradient(ellipse_80%_60%_at_30%_70%,#17543F_0%,transparent_70%),linear-gradient(180deg,#0E3B2E,#0A2C22)] px-14 py-11 text-paper lg:flex">
      <div className="pointer-events-none absolute inset-[18px] rounded-[14px] border border-lime/20" />

      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="rounded-[8px] ring-1 ring-paper/25">
            <Logo size={30} />
          </span>
          <span className="text-xl font-extrabold font-stretch-115%">keppa</span>
        </div>
        <AvatarMenu user={user} light />
      </div>

      <div className="relative mt-auto">
        <p className="text-[22px] font-semibold text-paper/85">Hi, {user.username}</p>

        {data && !isEmpty && (
          <>
            <p className="mt-7 text-[15px] text-paper/60">
              Safe with Keppa
            </p>
            <p className="text-[96px] font-black leading-[0.95] tracking-[-0.02em] tabular-nums font-stretch-125%">
              {formatPi(data.held)} <span className="text-[44px] tracking-normal text-lime">Pi</span>
            </p>
            <Link to="/me" className="mt-4 block text-[15px] text-paper/80">
              {recordLine(data.passport)} ›
            </Link>
          </>
        )}

        {data && isEmpty && (
          <>
            <p className="mt-7 text-[40px] font-extrabold leading-tight">Your passport is ready.</p>
            <p className="mt-3 text-[15px] text-paper/70">Every job you get paid for is stamped here.</p>
          </>
        )}

        <div className="mt-10 flex gap-3">
          <Link
            to="/jobs/new"
            className="flex h-13 flex-1 items-center justify-center rounded-btn bg-paper font-bold text-ink active:scale-[0.98]"
          >
            {isEmpty ? "Create your first job" : "New job"}
          </Link>
          {!isEmpty && (
            <button
              type="button"
              onClick={() => sharePassport(user.username)}
              className="h-13 flex-1 rounded-btn border border-paper/40 font-semibold active:scale-[0.98]"
            >
              Share passport
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const user = queryClient.getQueryData<User>(["me"]);
  const { data, isPending, error, refetch } = useDashboard();
  const navigate = useNavigate();
  const [showHow, setShowHow] = useState(false);

  // No sign-in yet (or the page was reloaded): back to the welcome page
  if (!hasToken() && !useMocks) return <Navigate to="/" replace />;
  if (!user) return <Navigate to="/" replace />;

  const isEmpty = Boolean(data && data.active.length === 0 && data.waitingOnYou.length === 0);

  return (
    <div className="min-h-dvh bg-[#E9E6DC] text-ink lg:flex lg:h-dvh lg:overflow-hidden">
      <LaptopCover user={user} data={data} isEmpty={isEmpty} />

      {/* Phones: everything in one column. Laptops: this is the paper side, and it scrolls on its own. */}
      <main className="mx-auto max-w-md px-4 pb-28 pt-6 lg:mx-0 lg:h-dvh lg:max-w-none lg:flex-1 lg:overflow-y-auto lg:px-20 lg:pb-12 lg:pt-24">
        <div className="lg:max-w-2xl">
          {/* Phone-only header and passport card; on laptops these live on the green side */}
          <div className="lg:hidden">
            <header className="flex items-center justify-between">
              <h1 className="text-xl font-bold">Hi, {user.username}</h1>
              <AvatarMenu user={user} />
            </header>
            {data && (
              <div className="mt-4">
                {isEmpty ? (
                  <EmptyPassportCard />
                ) : (
                  <PassportCard passport={data.passport} held={data.held} username={user.username} />
                )}
              </div>
            )}
          </div>

          {isPending && <p className="mt-10 text-center text-[#4F5F57]">Loading your jobs…</p>}

          {error && (
            <div className="mt-10 text-center">
              <p>{error.message}</p>
              <button type="button" onClick={() => refetch()} className="mt-3 h-11 underline">
                Try again
              </button>
            </div>
          )}

          {data && isEmpty && (
            // First visit: say how Keppa fits in, then one clear next step
            <section className="mt-6 lg:mt-0">
              <h2 className="text-lg font-bold lg:text-xl">Got a client already?</h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[#3F5148] lg:text-base">
                Agreed a job in a chat or a group? Create it here and send them the link. They pay first, the money
                stays safe with Keppa, and you get paid as you finish each part.
              </p>
              <button
                type="button"
                onClick={() => setShowHow(true)}
                className="mt-4 h-11 rounded-full border-[1.5px] border-ink px-5 text-sm font-semibold active:scale-[0.98]"
              >
                Watch how it works (15 seconds)
              </button>
              <h3 className="mt-6 text-[15px] font-bold">How it works</h3>
              <ol className="mt-2 space-y-2 text-[15px]">
                {["Split the job into parts", "Your client pays it all first", "Finish a part, get paid for it"].map(
                  (step, i) => (
                    <li key={step} className="flex gap-3">
                      <span className="w-5 text-sm font-bold leading-6 text-[#4F5F57] tabular-nums">
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ),
                )}
              </ol>
            </section>
          )}

          {data && !isEmpty && (
            <>
              {data.waitingOnYou.length > 0 && (
                <section className="mt-6 lg:mt-0">
                  <h2 className="text-[15px] font-bold lg:text-xl">Waiting on you</h2>
                  <div className="mt-2 space-y-2 lg:mt-3.5">
                    {data.waitingOnYou.map((item) => (
                      <WaitingCard key={`${item.jobId}-${item.stageNumber}`} item={item} />
                    ))}
                  </div>
                </section>
              )}

              {data.active.length > 0 && (
                <section className="mt-6 lg:mt-11">
                  <h2 className="text-[15px] font-bold lg:text-xl">Your jobs</h2>
                  <div className="mt-1">
                    {data.active.map((job) => (
                      <JobRow key={job.id} job={job} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>

      {/* Phones: always in reach of the thumb. Laptops use the button on the green side. */}
      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md px-4 pb-4 lg:hidden">
        <Link
          to="/jobs/new"
          className="flex h-12 items-center justify-center rounded-btn bg-ink font-semibold text-paper active:scale-[0.98]"
        >
          {isEmpty ? "Create your first job" : "New job"}
        </Link>
      </div>

      <HowItWorks
        open={showHow}
        onClose={() => setShowHow(false)}
        cta={{ label: "Create your first job", onClick: () => navigate("/jobs/new") }}
      />
    </div>
  );
}