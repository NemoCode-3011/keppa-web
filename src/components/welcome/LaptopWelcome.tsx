import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { Logo } from "../ui/Logo";
import { KeppaQR } from "../ui/KeppaQR";
import { HowItWorks } from "./HowItWorks";
import { DemoPicker } from "../demo/DemoPicker";
import { currentUser } from "../../api/mock/db";
import { canUsePi } from "../../lib/pi";
import { useSignIn } from "../../api/auth";

const APP_URL = import.meta.env.VITE_APP_URL ?? window.location.origin;

// The passport leans gently toward the mouse and the light slides across the cover.
// We change styles directly so React doesn't re-render on every mouse move.
function usePassportTilt() {
  const tiltRef = useRef<HTMLDivElement>(null);
  const shineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function onMove(e: PointerEvent) {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      if (tiltRef.current) {
        tiltRef.current.style.transform = `rotate(-8deg) rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`;
      }
      if (shineRef.current) {
        shineRef.current.style.backgroundPosition = `${50 - x * 100}% 0`;
      }
    }

    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return { tiltRef, shineRef };
}

export function LaptopWelcome() {
  const { tiltRef, shineRef } = usePassportTilt();
  const navigate = useNavigate();
  const signIn = useSignIn();
  const inPi = canUsePi();
  const [showQr, setShowQr] = useState(false);
  // Which story the "how it works" opens on, or null when it's closed
  const [showHow, setShowHow] = useState<"freelancer" | "client" | null>(null);

  // In the Pi Browser we sign in. Anywhere else we show a QR to open Keppa on the phone.
  // Mock mode: pick a demo account first, the way Pi would ask who you are
  const [picking, setPicking] = useState(false);
  function handleCta() {
    if (import.meta.env.VITE_USE_MOCKS === "true" && !currentUser() && (canUsePi())) {
      setPicking(true);
      return;
    }
    signInNow();
  }

  function signInNow() {
    if (!inPi) {
      setShowQr((open) => !open);
      return;
    }
    signIn.mutate(undefined, {
      onSuccess: (user) => {
        toast(`Signed in as @${user.username}`);
        // First time here: ask whether they want to find work or hire
        navigate(user.isNew ? "/start" : "/home");
      },
    });
  }

  return (
    <div className="h-dvh overflow-hidden bg-[radial-gradient(ellipse_50%_60%_at_50%_50%,#17543F_0%,transparent_70%),linear-gradient(180deg,#0E3B2E,#0A2C22)] text-paper">
      {/* A normal centred container, sized to the window so the page never scrolls */}
      <div className="mx-auto flex h-full max-w-300 flex-col px-10">
        <header className="flex shrink-0 items-center justify-between py-[min(32px,4vh)]">
          <div className="flex items-center gap-2.5">
            <span className="rounded-[9px] ring-1 ring-paper/25">
              <Logo size={34} />
            </span>
            <span className="text-[22px] font-extrabold font-stretch-115%">keppa</span>
          </div>
          <span className="rounded-full border border-paper/40 px-4 py-2 text-[13px]">Works on Pi Network</span>
        </header>

        <main className="flex min-h-0 flex-1 flex-col pb-[min(48px,5vh)]">
          {/* The stage: the giant name, with the passport standing in front of it */}
          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            {/* Each letter rises out of a hidden line, one after another */}
            <p
              className="flex select-none overflow-hidden py-[0.06em] text-[min(260px,22vw,34vh)] font-black leading-[0.8] tracking-[-0.03em] font-stretch-125%"
              aria-hidden="true"
            >
              {"KEPPA".split("").map((letter, i) => (
                <span key={i} className="letter-up" style={{ animationDelay: `${i * 80}ms` }}>
                  {letter}
                </span>
              ))}
            </p>

            <div className="fade-up absolute left-1/2 top-1/2 z-10 -translate-x-1/2 translate-y-[-42%] [animation-delay:600ms] perspective-distant">
              <div
                ref={tiltRef}
                className="relative h-[min(340px,44vh)] w-[min(240px,31vh)] rotate-[-8deg] transition-transform duration-300 ease-out"
                aria-hidden="true"
              >
                <div className="absolute inset-0 flex flex-col items-center rounded-[8px_16px_16px_8px] bg-[linear-gradient(140deg,#1F6A50_0%,#10473A_45%,#0B3327_100%)] pt-[min(40px,5vh)] shadow-[0_40px_70px_rgba(0,0,0,.5),inset_6px_0_0_rgba(0,0,0,.2),inset_0_1px_0_rgba(255,255,255,.15)]">
                  <div className="pointer-events-none absolute inset-3 rounded-[5px_10px_10px_5px] border-[1.5px] border-lime/35" />
                  <p className="text-[11px] font-semibold tracking-[0.2em] text-lime">WORK PASSPORT</p>
                  <div className="mt-[min(40px,5vh)] flex size-[min(84px,11vh)] items-center justify-center rounded-[25%] border-2 border-lime">
                    <span className="size-[62%] [&>svg]:size-full">
                      <Logo size={52} tone="bare" />
                    </span>
                  </div>
                  <p className="mt-[min(32px,4vh)] text-[min(24px,3.1vh)] font-extrabold font-stretch-115%">keppa</p>
                  <p className="mt-1 text-xs opacity-60">Tunde Bakare</p>
                  <div
                    ref={shineRef}
                    className="absolute inset-0 rounded-[inherit] bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,.12)_50%,transparent_65%)] bg-size-[250%_100%] bg-position-[50%_0] transition-[background-position] duration-300 ease-out"
                  />
                </div>
              </div>

              {/* Two glass chips, placed over the giant letters so the glass has something to blur */}
              <div className="glass fade-up absolute -left-56 top-[64%] z-20 flex items-center gap-2.5 whitespace-nowrap rounded-[14px] py-2.5 pl-2.5 pr-4 [animation-delay:900ms]">
                <span className="flex size-8.5 items-center justify-center rounded-full bg-paper font-extrabold text-ink">A</span>
                <div>
                  <p className="text-xs text-paper/60">Ada paid before you started</p>
                  <p className="text-[17px] font-extrabold">300 Pi safe with Keppa</p>
                </div>
              </div>
              <div className="glass fade-up absolute -right-52 top-[6%] z-20 flex items-center gap-2.5 whitespace-nowrap rounded-[14px] py-2.5 pl-2.5 pr-4 [animation-delay:1050ms]">
                <span className="flex size-8.5 items-center justify-center rounded-full bg-lime font-black text-ink">✓</span>
                <div>
                  <p className="text-xs text-paper/60">You sent the logo</p>
                  <p className="text-[17px] font-extrabold">300 Pi paid to you</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom: the promise and button on the left, the small print on the right */}
          <div className="relative z-10 flex shrink-0 items-end justify-between gap-10">
            <div className="fade-up [animation-delay:700ms]">
              <h1 className="text-[clamp(30px,min(3.4vw,6vh),46px)] font-extrabold leading-[1.02] font-stretch-115%">
                Freelance work,
                <br />
                <em className="text-lime">safe with Keppa.</em>
              </h1>

              <div className="relative mt-[min(20px,2.5vh)] inline-block">
                {showQr && (
                  <div className="absolute bottom-full left-0 mb-3 flex w-75 items-center gap-4 rounded-2xl bg-paper p-4 text-ink shadow-[0_20px_40px_rgba(0,0,0,.35)]">
                    <KeppaQR value={APP_URL} size={110} />
                    <p className="text-sm font-semibold leading-snug">
                      Scan with your phone to open Keppa in the Pi Browser.
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleCta}
                  disabled={signIn.isPending}
                  className="rounded-full bg-paper px-7 py-4 text-base font-bold text-ink transition hover:brightness-95 active:scale-[0.98]"
                >
                  {inPi ? (signIn.isPending ? "Signing in…" : "Sign in with Pi") : "Open in Pi Browser"}
                </button>
              </div>
              {/* Anyone can look at jobs, no sign-in needed */}
              <Link
                to="/jobs"
                className="ml-3 inline-flex rounded-full border-[1.5px] border-paper/40 px-6 py-[14px] text-base font-semibold hover:bg-white/5"
              >
                Browse jobs
              </Link>
              <button type="button" onClick={() => setShowHow("freelancer")} className="ml-5 h-11 text-[15px] underline">
                See how it works
              </button>
            </div>

            <div className="fade-up w-85 text-right [animation-delay:800ms]">
              <p className="text-[15px] leading-normal text-paper/70">
                Find work or hire on Pi. Agree the price, scope and milestones. Keppa holds the payment for each milestone until it's approved or settled.
              </p>
              <p className="mt-3.5 text-[13px] text-paper/60">
                Hiring? Posting a job is free.{" "}
                <button type="button" onClick={() => setShowHow("client")} className="text-paper underline">
                  See how it works
                </button>
              </p>
            </div>
          </div>
        </main>
      </div>

      <DemoPicker
        open={picking}
        onClose={() => setPicking(false)}
        onPicked={() => {
          setPicking(false);
          signInNow();
        }}
      />
      <HowItWorks
        open={showHow !== null}
        who={showHow ?? "freelancer"}
        onClose={() => setShowHow(null)}
        signIn={{
          label: inPi ? "Sign in with Pi" : "Open in Pi Browser",
          onClick: () => {
            setShowHow(null);
            handleCta();
          },
        }}
      />
    </div>
  );
}