import { Link, Navigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useDashboard } from "../api/jobs";
import { hasToken } from "../api/client";
import { greeting } from "../lib/format";
import { PassportCard } from "../components/passport/PassportCard";
import { WaitingCard } from "../components/job/WaitingCard";
import { JobRow } from "../components/job/JobRow";
import type { User } from "../types/models";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

export default function Dashboard() {
  const queryClient = useQueryClient();
  const user = queryClient.getQueryData<User>(["me"]);
  const { data, isPending, error, refetch } = useDashboard();

  // No sign-in yet (or the page was reloaded): back to the cover
  if (!hasToken() && !useMocks) return <Navigate to="/" replace />;
  if (!user) return <Navigate to="/" replace />;

  const isEmpty = data && data.active.length === 0 && data.waitingOnYou.length === 0;

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-5">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-[#5A6B62]">{isEmpty ? "Welcome" : greeting()}</p>
          <p className="text-2xl font-extrabold tracking-tight [font-stretch:118%]">{user.username}</p>
        </div>
        <Link
          to="/me"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-ink font-extrabold text-lime"
          aria-label="My passport"
        >
          {user.username.charAt(0).toUpperCase()}
        </Link>
      </header>

      {isPending && <p className="mt-10 text-center text-[#5A6B62]">Loading your jobs…</p>}

      {error && (
        <div className="mt-10 text-center">
          <p>{error.message}</p>
          <button onClick={() => refetch()} className="mt-3 h-11 underline">Try again</button>
        </div>
      )}

      {data && (
        <>
          <div className="mt-4">
            <PassportCard passport={data.passport} held={data.held} />
          </div>

          {isEmpty ? (
            // First visit: turn the empty screen into the first step
            <section className="mt-10 text-center">
              <h2 className="text-[26px] font-extrabold leading-[1.05] tracking-tight [font-stretch:118%]">
                No jobs yet.
                <br />
                Let's start one.
              </h2>
              <p className="mx-auto mt-2 max-w-[260px] text-sm text-[#3F5148]">
                Split the work into stages. Send one link. Get paid as you finish each stage.
              </p>
              <ol className="mt-6 space-y-2 text-left text-sm">
                {["Add your stages and prices", "Send the link to your client", "They pay first. You start work."].map((step, i) => (
                  <li key={step} className="flex items-center gap-3 rounded-card bg-white p-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-ink text-xs font-extrabold text-lime">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            <>
              {data.waitingOnYou.length > 0 && (
                <section className="mt-6">
                  <h2 className="mb-2 text-xs font-extrabold tracking-[0.14em] text-[#5A6B62] [font-stretch:62%]">
                    WAITING ON YOU · {data.waitingOnYou.length}
                  </h2>
                  <div className="space-y-2">
                    {data.waitingOnYou.map((item, i) => (
                      <WaitingCard key={`${item.jobId}-${item.stageNumber}`} item={item} urgent={i === 0} />
                    ))}
                  </div>
                </section>
              )}

              {data.active.length > 0 && (
                <section className="mt-6">
                  <h2 className="mb-2 text-xs font-extrabold tracking-[0.14em] text-[#5A6B62] [font-stretch:62%]">
                    ACTIVE JOBS
                  </h2>
                  <div className="rounded-card bg-white px-4">
                    {data.active.map((job) => (
                      <JobRow key={job.id} job={job} />
                    ))}
                  </div>
                </section>
              )}

              <Link to="/me" className="mt-4 block py-2 text-center text-sm font-semibold">
                See finished jobs ›
              </Link>
            </>
          )}
        </>
      )}

      {/* Always in reach of the thumb. The list above has room at the bottom so nothing hides. */}
      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md px-4 pb-4">
        <Link
          to="/jobs/new"
          className={`flex h-12 items-center justify-center gap-2 rounded-btn font-semibold active:scale-[0.98] ${
            isEmpty ? "bg-lime text-ink" : "bg-ink text-paper"
          }`}
        >
          <span className="text-xl leading-none">+</span>
          {isEmpty ? "Start your first job" : "New job"}
        </Link>
      </div>
    </main>
  );
}