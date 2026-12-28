import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { usePublicPassport } from "../api/passport";
import { ClientRecord, OpenJobs, PassportHeader, StampPage } from "../components/passport/PassportView.tsx";
import { InviteSheet } from "../components/people/InviteSheet";
import { WorkSamples } from "../components/passport/WorkSamples";
import type { User } from "../types/models";
import { Logo } from "../components/ui/Logo";

// The passport anyone can open from a shared link. Proof only: no amounts, no job details.
export default function Passport() {
  const { username = "" } = useParams();
  const { data: passport, isPending, error } = usePublicPassport(username);
  const viewer = useQueryClient().getQueryData<User>(["me"]);
  const [inviting, setInviting] = useState(false);

  if (isPending) return <p className="min-h-dvh bg-[#E9E6DC] pt-24 text-center text-[#4F5F57]">Opening the passport…</p>;
  if (error || !passport) {
    return (
      <div className="min-h-dvh bg-[#E9E6DC] px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">We couldn't find this passport.</p>
        <p className="mt-2 text-sm text-[#4F5F57]">Check the link, or ask for it again.</p>
      </div>
    );
  }

  const name = passport.username;
  const isClient = passport.type === "client";
  // A signed-in client looking at a freelancer can invite them to one of their jobs
  const canInvite = viewer?.type === "client" && !isClient && viewer.username !== name;

  return (
    <div className="min-h-dvh bg-[#E9E6DC] pb-10 text-ink">
      <div className="mx-auto max-w-md">
        <div className="flex items-center gap-2 px-5 pb-3 pt-6">
          <Logo size={26} />
          <span className="font-bold">keppa</span>
        </div>

        <div className="px-3">
          <PassportHeader passport={passport} />
          <div className="mt-2.5">
            <ClientRecord passport={passport} />
          </div>
          {isClient && (
            <div className="mt-2.5">
              <OpenJobs passport={passport} />
            </div>
          )}
          {!isClient && (
            <div className="mt-2.5">
              <StampPage
                passport={passport}
                intro={
                  passport.stamps.length
                    ? passport.demo
                      ? "Sample stamps for the demo. On the live app, each stamp is a completed milestone with a Pi payment checked by Keppa. ✓ means on time."
                      : "Each stamp is a completed milestone with a Pi payment checked by Keppa. ✓ means on time."
                    : `${name} is new on Keppa. Every paid job will be stamped here.`
                }
              />
            </div>
          )}
        </div>

        {passport.reviews.length > 0 && (
          <section className="mt-5 px-4">
            <h2 className="text-[15px] font-bold">Reviews</h2>
            <div className="mt-2 space-y-3">
              {passport.reviews.map((v, i) => (
                <p key={i} className="text-sm leading-relaxed">
                  "{v.text}"{" "}
                  <span className="text-[#4F5F57]">
                    · {v.from}, paid for {v.jobsPaid} {v.jobsPaid === 1 ? "job" : "jobs"}
                  </span>
                </p>
              ))}
            </div>
          </section>
        )}

        {/* Portfolio last: what they can do, after what Keppa can prove */}
        <WorkSamples samples={passport.samples} owner={name} />

        {canInvite && (
          <div className="mx-3 mt-6">
            <button
              type="button"
              onClick={() => setInviting(true)}
              className="h-[52px] w-full rounded-full bg-ink text-[15px] font-bold text-paper active:scale-[0.99]"
            >
              Invite to a job
            </button>
          </div>
        )}
        {inviting && <InviteSheet freelancer={name} open onClose={() => setInviting(false)} />}

        {/* Someone not signed in as a client: how to work with them on Keppa */}
        {!canInvite && !isClient && viewer?.username !== name && (
          <div className="mx-3 mt-6 rounded-card bg-ink p-4 text-paper">
            <p className="text-sm leading-relaxed">
              Want to hire {name}? Post your job on Keppa and {name} can send a proposal. You only pay for work you approve.
            </p>
            <Link to="/jobs/new" className="mt-3 flex h-11 items-center justify-center rounded-full bg-paper text-sm font-bold text-ink">
              Post a job
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
