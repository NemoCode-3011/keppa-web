import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { SideNav, TabBar } from "../components/layout/TabBar";
import { toast } from "sonner";
import { useAskReview, useMyPassport } from "../api/passport";
import { OpenJobs, PassportHeader, Reviews, StampPage } from "../components/passport/PassportView.tsx";
import { useMyProfile, useSaveProfile } from "../api/profile";
import { WorkSamples } from "../components/passport/WorkSamples";
import { sharePassport } from "../lib/passport";
import { formatPi } from "../lib/format";
import type { User } from "../types/models";

export default function MyPassport() {
  const user = useQueryClient().getQueryData<User>(["me"]);
  const { data: passport, isPending, error, refetch } = useMyPassport();
  const askReview = useAskReview();
  const { hash } = useLocation();

  // "Finished jobs" in the avatar menu links to #finished, so scroll there once the page has loaded
  useEffect(() => {
    if (passport && hash === "#finished") document.getElementById("finished")?.scrollIntoView({ behavior: "smooth" });
  }, [passport, hash]);

  if (isPending) return <p className="min-h-dvh bg-[#E9E6DC] pt-24 text-center text-[#4F5F57]">Opening your passport…</p>;
  if (error || !passport || !user) {
    return (
      <div className="min-h-dvh bg-[#E9E6DC] px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">We couldn't open your passport.</p>
        <button type="button" onClick={() => refetch()} className="mt-3 h-11 underline">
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
          <PassportHeader passport={passport} />
          {passport.type === "client" ? (
            <>
              <div className="mt-2.5">
                <OpenJobs passport={passport} />
              </div>
            </>
          ) : (
            <>
              <div className="mt-2.5">
                <HeadlineEditor />
              </div>
              <div className="mt-2.5">
                <StampPage
                  passport={passport}
                  intro={passport.stamps.length ? "Your newest stamps" : "Your first paid job gets stamped here."}
                />
              </div>
            </>
          )}
        </div>

        {/* Same order as the public passport: stamps, then reviews, then work samples */}
        {passport.type !== "client" && <Reviews passport={passport} />}
        {passport.type !== "client" && <WorkSamples samples={passport.samples} owner={user.username} linkable={passport.linkable} />}

        <div className="mt-4">
          <Link
            to={`/p/${user.username}`}
            className="flex items-center justify-between border-b border-[#D9D2C3] px-4 py-3.5 font-semibold"
          >
            {passport.type === "client" ? "See what freelancers see" : "See what clients see"} <span aria-hidden="true">›</span>
          </Link>

          {passport.type !== "client" && (
            <>
              {/* Reviews only grow if we ask, so we prompt right after a finished job */}
              {passport.askReview && (
                <div className="border-b border-[#D9D2C3] px-4 py-3.5">
                  <p className="font-semibold">Ask {passport.askReview.client} for a review</p>
                  <p className="mt-0.5 text-[13px] text-[#4F5F57]">
                    You just finished {passport.askReview.jobTitle} for {passport.askReview.client}.
                  </p>
                  <button
                    type="button"
                    disabled={askReview.isPending}
                    onClick={() =>
                      askReview.mutate(passport.askReview!.jobId, {
                        onSuccess: () => toast(`We asked ${passport.askReview!.client} for a review`),
                        onError: (e) => toast(e.message),
                      })
                    }
                    className="mt-2.5 h-11 w-full rounded-btn border-[1.5px] border-ink text-sm font-bold active:scale-[0.98] disabled:opacity-70"
                  >
                    {askReview.isPending ? "Asking…" : "Ask for a review"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {passport.type !== "client" && (
          <section id="finished" className="mt-5 scroll-mt-4 px-4">
            <h2 className="text-[15px] font-bold">Finished jobs</h2>
            {passport.finishedJobs.length === 0 ? (
              <p className="mt-2 text-sm text-[#4F5F57]">Your finished jobs will show up here.</p>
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
            <p className="mt-2 text-xs text-[#4F5F57]">Only you can see these amounts.</p>
          </section>
        )}
      </div>
      <TabBar />
    </div>
  );
}

// The one line clients read first in Find freelancers. Freelancers only.
function HeadlineEditor() {
  const { data: profile } = useMyProfile();
  const save = useSaveProfile();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");

  if (!profile) return null;
  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setText(profile.headline);
          setEditing(true);
        }}
        className="flex w-full items-center justify-between gap-3 rounded-[14px] bg-white p-4 text-left"
      >
        <span className="min-w-0">
          <span className="block text-[11px] font-semibold tracking-[0.14em] text-[#6F7C75]">HEADLINE</span>
          <span className={`mt-1 block text-sm ${profile.headline ? "" : "text-[#6F7C75]"}`}>
            {profile.headline || "Add one line about your work, e.g. Logos for food businesses"}
          </span>
        </span>
        <span className="shrink-0 text-sm font-semibold underline">{profile.headline ? "Edit" : "Add"}</span>
      </button>
    );
  }
  return (
    <div className="rounded-[14px] bg-white p-4">
      <label className="block">
        <span className="text-[11px] font-semibold tracking-[0.14em] text-[#6F7C75]">HEADLINE</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={80}
          autoFocus
          placeholder="Logos for food businesses"
          className="mt-2 h-11 w-full rounded-btn border border-line px-3 text-base outline-none focus:border-2 focus:border-ink"
        />
      </label>
      <p className="mt-1 text-right text-xs tabular-nums text-[#6F7C75]">{text.length}/80</p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={save.isPending}
          onClick={() =>
            save.mutate(
              { headline: text.trim() },
              { onSuccess: () => setEditing(false), onError: () => toast("Couldn't save. Try again.") },
            )
          }
          className="h-10 flex-1 rounded-full bg-ink text-sm font-semibold text-paper disabled:opacity-70"
        >
          {save.isPending ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={() => setEditing(false)} className="h-10 rounded-full border border-[#CFC9BA] px-4 text-sm">
          Cancel
        </button>
      </div>
    </div>
  );
}
