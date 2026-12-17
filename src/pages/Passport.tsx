import { useParams } from "react-router";
import { usePublicPassport } from "../api/passport";
import {
  PassportHeader,
  StampPage,
} from "../components/passport/PassportView.tsx";
import { Logo } from "../components/ui/Logo";

// The passport anyone can open from a shared link. Proof only: no amounts, no job details.
export default function Passport() {
  const { username = "" } = useParams();
  const { data: passport, isPending, error } = usePublicPassport(username);

  if (isPending)
    return (
      <p className="min-h-dvh bg-[#E9E6DC] pt-24 text-center text-[#4F5F57]">
        Opening the passport…
      </p>
    );
  if (error || !passport) {
    return (
      <div className="min-h-dvh bg-[#E9E6DC] px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">We couldn't find this passport.</p>
        <p className="mt-2 text-sm text-[#4F5F57]">
          Check the link, or ask for it again.
        </p>
      </div>
    );
  }

  const name = passport.username;

  return (
    <div className="min-h-dvh bg-[#E9E6DC] pb-10 text-ink">
      <div className="mx-auto max-w-md">
        <div className="flex items-center gap-2 px-5 pb-3 pt-6">
          <Logo size={26} />
          <span className="font-bold">keppa</span>
        </div>

        <div className="px-3">
          <PassportHeader
            passport={passport}
            vouchLabel={`vouch for ${name}`}
          />
          <div className="mt-2.5">
            <StampPage
              passport={passport}
              intro={
                passport.stamps.length
                  ? "Every stamp is a real payment on Pi. Nobody can fake one. ✓ means on time."
                  : `${name} is new on Keppa. Every paid job will be stamped here.`
              }
            />
          </div>
        </div>

        {passport.vouches.length > 0 && (
          <section className="mt-5 px-4">
            <h2 className="text-[15px] font-bold">
              People who vouch for {name}
            </h2>
            <div className="mt-2 space-y-3">
              {passport.vouches.map((v, i) => (
                <p key={i} className="text-sm leading-relaxed">
                  "{v.text}"{" "}
                  <span className="text-[#4F5F57]">
                    · {v.from}, paid for {v.jobsPaid}{" "}
                    {v.jobsPaid === 1 ? "job" : "jobs"}
                  </span>
                </p>
              ))}
            </div>
          </section>
        )}

        {/* No contact button: Pi apps shouldn't send people to other sites, so we explain how hiring works */}
        <div className="mx-3 mt-6 rounded-card bg-ink p-4 text-sm leading-relaxed text-paper">
          Want to hire {name}? Agree the job with {name}, and you'll get a Keppa
          link. Your money stays safe until you're happy.
        </div>
      </div>
    </div>
  );
}
