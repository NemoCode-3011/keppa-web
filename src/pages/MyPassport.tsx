import { useEffect } from "react";
import { Link, useLocation } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { SideNav, TabBar } from "../components/layout/TabBar";
import { toast } from "sonner";
import { useAskVouch, useMyPassport } from "../api/passport";
import { ClientRecord, PassportHeader, StampPage } from "../components/passport/PassportView.tsx";
import { sharePassport } from "../lib/passport";
import { formatPi } from "../lib/format";
import type { User } from "../types/models";

export default function MyPassport() {
  const user = useQueryClient().getQueryData<User>(["me"]);
  const { data: passport, isPending, error, refetch } = useMyPassport();
  const askVouch = useAskVouch();
  const { hash } = useLocation();

  // "Finished jobs" in the avatar menu links to #finished, so scroll there once the page has loaded
  useEffect(() => {
    if (passport && hash === "#finished")
      document
        .getElementById("finished")
        ?.scrollIntoView({ behavior: "smooth" });
  }, [passport, hash]);

  if (isPending)
    return (
      <p className="min-h-dvh bg-[#E9E6DC] pt-24 text-center text-[#4F5F57]">
        Opening your passport…
      </p>
    );
  if (error || !passport || !user) {
    return (
      <div className="min-h-dvh bg-[#E9E6DC] px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">We couldn't open your passport.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-3 h-11 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#E9E6DC] pb-28 text-ink lg:pb-12">
      <div className="mx-auto max-w-md lg:max-w-2xl">
        <header className="flex items-center justify-between px-2 pb-2 pt-3">
          <div className="flex items-center gap-6 pl-2">
            <h1 className="text-xl font-bold">Your passport</h1>
            <div className="hidden lg:block">
              <SideNav tone="light" />
            </div>
          </div>
          <button
            type="button"
            onClick={() => sharePassport(user.username)}
            className="mr-2 h-10 rounded-full border-[1.5px] border-ink px-4 text-sm font-bold active:scale-[0.97]"
          >
            Share passport
          </button>
        </header>

        <div className="px-3">
          <PassportHeader passport={passport} vouchLabel="vouch for you" />
          <div className="mt-2.5">
            <ClientRecord passport={passport} />
          </div>
          <div className="mt-2.5">
            <StampPage
              passport={passport}
              intro={
                passport.stamps.length
                  ? "Your newest stamps"
                  : "Your first paid job gets stamped here."
              }
            />
          </div>
        </div>

        <div className="mt-2">
          <Link
            to={`/p/${user.username}`}
            className="flex items-center justify-between border-b border-[#D9D2C3] px-4 py-3.5 font-semibold"
          >
            See what clients see <span aria-hidden="true">›</span>
          </Link>

          {/* Vouches only grow if we ask, so we prompt right after a finished job */}
          {passport.askVouch && (
            <div className="border-b border-[#D9D2C3] px-4 py-3.5">
              <p className="font-semibold">
                Ask {passport.askVouch.client} for a vouch
              </p>
              <p className="mt-0.5 text-[13px] text-[#4F5F57]">
                You just finished {passport.askVouch.jobTitle} for{" "}
                {passport.askVouch.client}.
              </p>
              <button
                type="button"
                disabled={askVouch.isPending}
                onClick={() =>
                  askVouch.mutate(passport.askVouch!.jobId, {
                    onSuccess: () =>
                      toast(
                        `We asked ${passport.askVouch!.client} for a vouch`,
                      ),
                    onError: (e) => toast(e.message),
                  })
                }
                className="mt-2.5 h-11 w-full rounded-btn border-[1.5px] border-ink text-sm font-bold active:scale-[0.98] disabled:opacity-70"
              >
                {askVouch.isPending ? "Asking…" : "Ask for a vouch"}
              </button>
            </div>
          )}
        </div>

        <section id="finished" className="mt-5 scroll-mt-4 px-4">
          <h2 className="text-[15px] font-bold">Finished jobs</h2>
          {passport.finishedJobs.length === 0 ? (
            <p className="mt-2 text-sm text-[#4F5F57]">
              Your finished jobs will show up here.
            </p>
          ) : (
            <div className="mt-1">
              {passport.finishedJobs.map((job) => (
                <Link
                  key={job.id}
                  to={`/contracts/${job.id}`}
                  className="flex items-center justify-between border-b border-[#D9D2C3] py-3 text-sm last:border-b-0"
                >
                  <span>
                    <b>{job.title}</b> · for {job.otherPerson}
                  </span>
                  <span className="tabular-nums">{formatPi(job.total)} Pi</span>
                </Link>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-[#4F5F57]">
            Only you can see these amounts.
          </p>
        </section>
      </div>
      <TabBar />
    </div>
  );
}
