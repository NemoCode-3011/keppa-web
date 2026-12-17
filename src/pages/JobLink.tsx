import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useJobLink, payForJob, type JobLink as JobLinkData, type PayStep } from "../api/jobLink";
import { useSignIn } from "../api/auth";
import { canUsePi } from "../lib/pi";
import { formatPi } from "../lib/format";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { Logo } from "../components/ui/Logo";
import { KeppaQR } from "../components/ui/KeppaQR";
import { HowItWorks } from "../components/welcome/HowItWorks";
import type { User } from "../types/models";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

const showDate = (iso: string) => new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <Logo size={26} />
      <span className="font-bold">keppa</span>
    </div>
  );
}

// Who sent the job. New freelancers get a badge, never "0% on time".
function SentBy({ link }: { link: JobLinkData }) {
  const f = link.freelancer;
  return (
    <div>
      <p className="text-sm text-[#4F5F57]">{f.username} sent you a job</p>
      {f.jobsCount === 0 ? (
        <span className="mt-1 inline-block rounded-full bg-lime px-2 py-0.5 text-[11px] font-bold">New on Keppa</span>
      ) : (
        <p className="mt-0.5 text-xs text-[#4F5F57]">
          Work passport · {f.jobsCount} jobs · {f.onTimeRate}% on time
        </p>
      )}
    </div>
  );
}

// The job as a receipt. After paying, it gets the PAID stamp.
function Receipt({ link, paid }: { link: JobLinkData; paid: boolean }) {
  return (
    <div className="receipt-paper relative bg-paper px-4 pb-8 pt-4">
      <p className={`text-[22px] font-extrabold leading-tight font-stretch-110% ${paid ? "pr-20" : ""}`}>{link.title}</p>
      {paid && (
        <>
          <span className="stamp-land absolute right-4 top-3 rounded-stamp border-[2.5px] border-ink bg-lime px-2.5 py-1 text-sm font-black tracking-[0.12em]">
            PAID
          </span>
          <p className="mt-1 text-[13px] text-[#4F5F57]">All {link.stages.length} parts are paid for</p>
        </>
      )}

      <div className="my-3 border-t-[1.5px] border-dashed border-[#CFC8B8]" />
      <div className="space-y-2.5">
        {link.stages.map((s, i) => (
          <div key={i} className="flex items-baseline justify-between text-sm">
            <span>
              <span className="mr-2 text-xs font-bold text-[#4F5F57] tabular-nums">{i + 1}</span>
              {s.title}
              {!paid && <span className="block pl-7 text-xs text-[#4F5F57]">Due {showDate(s.dueAt)}</span>}
            </span>
            <span className="tabular-nums">{formatPi(s.amount)} Pi</span>
          </div>
        ))}
      </div>
      <div className="my-3 border-t-[1.5px] border-dashed border-[#CFC8B8]" />

      {Number(link.fee) > 0 && (
        <div className="mb-1 flex justify-between text-sm text-[#4F5F57]">
          <span>Keppa fee</span>
          <span className="tabular-nums">{formatPi(link.fee)} Pi</span>
        </div>
      )}
      <div className="flex justify-between text-base font-extrabold">
        <span>{paid ? "Safe with Keppa" : "You pay"}</span>
        <span className="tabular-nums">{formatPi(link.total)} Pi</span>
      </div>
    </div>
  );
}

export default function JobLink() {
  const { slug = "" } = useParams();
  const { data: link, isPending, error } = useJobLink(slug);
  const queryClient = useQueryClient();
  const user = queryClient.getQueryData<User>(["me"]);
  const signIn = useSignIn();
  const inPi = canUsePi();
  const isLaptop = useMediaQuery("(min-width: 1024px)");

  const [step, setStep] = useState<PayStep>("idle");
  const [unsure, setUnsure] = useState(false); // the money may have moved, but we couldn't confirm it
  const [showHow, setShowHow] = useState(false);

  if (isPending) {
    return <p className="min-h-dvh bg-[#E9E6DC] pt-24 text-center text-[#4F5F57]">Opening the job…</p>;
  }
  if (error || !link) {
    return (
      <div className="min-h-dvh bg-[#E9E6DC] px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">We couldn't find this job.</p>
        <p className="mt-2 text-sm text-[#4F5F57]">The link may be wrong or the job was cancelled. Ask for a new link.</p>
      </div>
    );
  }

  const paid = link.status === "paid" || step === "done";
  const name = link.freelancer.username;
  // In mock mode everyone signs in as tunde, so we skip this check there
  const isOwnLink = !useMocks && user?.username === link.freelancer.username;

  async function handlePay() {
    if (!link) return;
    try {
      await payForJob(link, setStep);
      queryClient.invalidateQueries({ queryKey: ["link", slug] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    } catch (err) {
      const e = err as Error & { cancelled?: boolean; afterSigning?: boolean };
      setStep("idle");
      if (e.afterSigning) setUnsure(true);
      else toast(e.message || "Something went wrong. Nothing was taken.");
    }
  }

  // Laptop in a normal browser: show the receipt and a QR to pay on the phone
  if (isLaptop && !inPi && !paid) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-20 bg-[#E9E6DC] px-10 text-ink">
        <div className="w-[440px]">
          <Brand />
          <div className="mt-10">
            <SentBy link={link} />
          </div>
          <div className="mt-4">
            <Receipt link={link} paid={false} />
          </div>
        </div>
        <div className="w-[380px] rounded-[18px] bg-ink p-9 text-center text-paper">
          <p className="text-2xl font-extrabold">Pay on your phone</p>
          <p className="mt-2.5 text-[15px] leading-relaxed text-paper/75">
            Pi payments only work in the Pi Browser. Scan this to open the job there.
          </p>
          <div className="mx-auto mt-6 w-fit rounded-[18px] bg-paper p-4">
            <KeppaQR value={window.location.href} size={168} />
          </div>
          <p className="mt-4 text-[13px] text-paper/60">Your money stays safe with Keppa. It only goes to the freelancer when you're happy with the work.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#E9E6DC] pb-44 text-ink">
      <div className="mx-auto max-w-md">
        <div className="px-5 pb-3 pt-6">
          <Brand />
        </div>

        <div className="px-5 pb-3">
          {paid ? (
            <>
              <p className="text-xl font-extrabold">Paid. Your money is safe with Keppa.</p>
              <p className="mt-1 text-[13px] text-[#4F5F57]">{name} can start the work now.</p>
            </>
          ) : (
            <SentBy link={link} />
          )}
        </div>

        <div className="px-3.5">
          <Receipt link={link} paid={paid} />
        </div>

        <p className="mx-5 mt-4 text-sm leading-relaxed text-[#3F5148]">
          {paid
            ? `We'll tell you when ${name} sends each part. Take a look, and if you're happy, pay for that part.`
            : `Your money stays safe with Keppa. ${name} only gets paid for each part when you're happy with it. If you don't reply within 3 days of getting a part, ${name} is paid automatically.`}
        </p>

        {!paid && (
          <button type="button" onClick={() => setShowHow(true)} className="mx-5 mt-1 h-10 text-sm font-semibold underline">
            Is my money safe?
          </button>
        )}

        {unsure && (
          <p className="mx-5 mt-4 rounded-card bg-slate-bg p-3 text-sm text-slate" role="alert">
            We're still checking your payment with Pi. Don't pay again. This page will update once it's confirmed.
          </p>
        )}
      </div>

      <footer className="fixed inset-x-0 bottom-0 border-t border-line bg-[#E9E6DC]">
        <div className="mx-auto max-w-md px-4 pb-4 pt-3">
          {paid ? (
            <Link
              to={`/jobs/${link.jobId}`}
              className="flex h-12 items-center justify-center rounded-btn bg-ink font-semibold text-paper"
            >
              Open the job
            </Link>
          ) : !inPi ? (
            // A phone in a normal browser: Pi can't pay from here
            <p className="rounded-card border border-ink/20 p-3 text-center text-sm">
              Open this link in the Pi Browser to pay.
            </p>
          ) : isOwnLink ? (
            <p className="text-center text-sm text-[#4F5F57]">This is your job link. Send it to {link.clientName || "your client"}.</p>
          ) : !user ? (
            <button
              type="button"
              onClick={() => signIn.mutate()}
              disabled={signIn.isPending}
              className="h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
            >
              {signIn.isPending ? "Signing in…" : "Sign in with Pi to pay"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePay}
              disabled={step !== "idle" || unsure}
              className="h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
            >
              {step === "waiting"
                ? "Waiting for Pi…"
                : step === "confirming"
                  ? "Confirming your payment…"
                  : `Pay ${formatPi(link.total)} Pi`}
            </button>
          )}

          {!paid && (
            <p className="mt-2 text-center text-xs leading-snug text-[#4F5F57]">
              {step === "confirming" ? (
                "This can take a few seconds. Don't pay again."
              ) : (
                <>
                  {Number(link.fee) > 0 ? "Includes Keppa's fee." : "No Keppa fee while we launch."}
                  <br />
                  Something not right? Don't pay. Ask {name} for a new link.
                </>
              )}
            </p>
          )}
        </div>
      </footer>

      <HowItWorks open={showHow} onClose={() => setShowHow(false)} who="client" cta={{ label: "Got it", onClick: () => setShowHow(false) }} />
    </div>
  );
}