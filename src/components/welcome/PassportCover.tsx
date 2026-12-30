import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useSignIn } from "../../api/auth";
import { canUsePi } from "../../lib/pi";
import type { User } from "../../types/models";
import { HowItWorks } from "./HowItWorks";
import { DemoPicker } from "../demo/DemoPicker";
import { currentUser } from "../../api/mock/db";

// One row in the holder block
function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] tracking-wider text-[#6F7C75]">{label}</dt>
      <dd className="text-[15px] font-bold">{value}</dd>
    </div>
  );
}

// A short passport number made from the account id, so it never changes and reveals nothing private
function passportNumber(id: string) {
  let n = 0;
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) % 10000;
  return `KP-${String(n).padStart(4, "0")}`;
}

// The passport as a real object. On laptops it tilts toward the pointer,
// the emblem's foil catches the light, and signing in swings the cover open.
export function PassportCover() {
  const navigate = useNavigate();
  const signIn = useSignIn();
  const inPi = canUsePi();
  const bookRef = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<User | null>(null);
  // Which story the "how it works" opens on, or null when it's closed
  const [showHow, setShowHow] = useState<"freelancer" | "client" | null>(null);

  // Move the tilt and the foil without re-rendering React on every pointer move
  useEffect(() => {
    const book = bookRef.current;
    if (!book) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function setLight(x: number, y: number) {
      // x and y run from -0.5 to 0.5
      book!.style.setProperty("--fx", `${50 + x * 120}%`);
      book!.style.setProperty("--fy", `${50 + y * 120}%`);
    }

    function onPointer(e: PointerEvent) {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      book!.style.setProperty("--ry", `${x * 18}deg`);
      book!.style.setProperty("--rx", `${-y * 14}deg`);
      setLight(x, y);
    }

    // Phones: tilting the phone moves the foil. If the browser doesn't
    // report tilt, the foil just stays still, which is fine.
    function onTilt(e: DeviceOrientationEvent) {
      if (e.gamma === null || e.beta === null) return;
      // Real tilt is coming in, so let it drive the foil instead of the automatic sweep
      book!.classList.add("tilting");
      setLight(
        Math.max(-0.5, Math.min(0.5, e.gamma / 60)),
        Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 60)),
      );
    }

    window.addEventListener("pointermove", onPointer);
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, []);

  // Mock mode: pick a demo account first, the way Pi would ask who you are
  const [picking, setPicking] = useState(false);
  function handleSignIn() {
    if (import.meta.env.VITE_USE_MOCKS === "true" && !currentUser() && (canUsePi())) {
      setPicking(true);
      return;
    }
    signInNow();
  }

  function signInNow() {
    signIn.mutate(undefined, {
      onSuccess: (signedIn) => {
        setUser(signedIn);
        // Returning users get the quick open, then go straight to their dashboard
        if (!signedIn.isNew) setTimeout(() => navigate("/home"), 1100);
      },
    });
  }

  const open = user !== null;
  const issuedOn = new Date().toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="relative z-10 shrink-0 perspective-[1400px]">
      <div
        ref={bookRef}
        className={`book relative h-dvh w-full md:h-[min(640px,calc(100dvh-4rem))] md:w-100 ${open ? "is-open" : ""}`}
      >
        {/* Page 1, revealed when the cover opens: the ID page of your new passport */}
        <section className="absolute inset-0 flex flex-col bg-[#FBFAF6] px-6 pb-8 pt-10 text-ink tabular-nums md:rounded-[6px_16px_16px_6px] md:border md:border-line">
          <div className="fade-up flex justify-between text-[11px] font-semibold tracking-[0.2em] text-[#6F7C75]">
            <span>WORK PASSPORT</span>
            <span>KEPPA</span>
          </div>

          <h2 className="fade-up mt-4 text-[30px] font-extrabold leading-[1.05] tracking-tight [animation-delay:100ms]">
            {user?.isNew ? "Welcome," : "Welcome back,"}
            <br />
            {user?.username}.
          </h2>

          {/* The holder block, like the details page of a real passport */}
          <div className="fade-up relative mt-5 flex gap-4 rounded-card border-[1.5px] border-line p-3.5 [animation-delay:200ms]">
            <div className="flex h-22 w-18 shrink-0 items-center justify-center rounded-[10px] bg-ink text-4xl font-black text-lime">
              {user?.username.charAt(0).toUpperCase()}
            </div>
            <dl className="grid content-start gap-1.5">
              <Detail label="HOLDER" value={`@${user?.username ?? ""}`} />
              <Detail label="ISSUED" value={issuedOn} />
              <Detail label="PASSPORT NO." value={user ? passportNumber(user.id) : ""} />
            </dl>
            {open && user?.isNew && (
              <span
                className="slam absolute -bottom-3.5 right-3 rounded-stamp border-[3px] border-ink bg-lime px-2.5 py-1 text-[15px] font-black tracking-[0.12em] [animation-delay:1s]"
                aria-label="Passport issued"
              >
                ISSUED
              </span>
            )}
          </div>

          {user?.isNew ? (
            <>
              {/* Empty stamp slots: what you're working towards */}
              <div className="fade-up mt-7 [animation-delay:350ms]">
                <p className="text-[13px] text-[#4F5F57]">Your first paid job gets stamped here.</p>
                <div className="mt-2.5 flex gap-2.5" aria-hidden="true">
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className="size-12.5 rounded-full border-[1.5px] border-dashed border-[#B9B2A2]" />
                  ))}
                </div>
              </div>

              <div className="fade-up mt-auto [animation-delay:500ms]">
                {/* Next: find work or hire */}
                <button
                  onClick={() => navigate("/start")}
                  className="h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98]"
                >
                  Continue
                </button>
              </div>
            </>
          ) : (
            <p className="fade-up mt-6 text-base text-[#3F5148] [animation-delay:350ms]">Opening your jobs…</p>
          )}
        </section>

        {/* The cover: a front you see closed, and an inside you see once it opens */}
        <div className="cover absolute inset-0">
          {/* Inside of the cover */}
          <div className="cover-back absolute inset-0 flex flex-col items-center justify-center bg-[#0B3227] px-6 text-center md:rounded-[16px_6px_6px_16px]">
            <div
              className="pointer-events-none absolute inset-3 rounded-[12px_4px_4px_12px] border border-lime/15"
              aria-hidden="true"
            />
            <p className="text-xs font-extrabold tracking-[0.16em] text-lime/70 font-stretch-62%">
              THIS PASSPORT BELONGS TO
            </p>
            <p className="mt-2 text-2xl font-extrabold text-paper font-stretch-115%">
              {user?.username}
            </p>
            <p className="mt-6 max-w-55 text-xs text-[#8FA89B]">
              Every stamp inside comes from a completed project with a verified Pi payment.
            </p>
          </div>

          {/* Front of the cover */}
          <section className="cover-front absolute inset-0 flex flex-col overflow-hidden bg-[radial-gradient(ellipse_90%_55%_at_50%_38%,#1B5E46_0%,transparent_70%),linear-gradient(180deg,#0E3B2E,#0A2C22)] px-6 pb-8 pt-10 text-paper md:rounded-[6px_16px_16px_6px] md:shadow-[inset_4px_0_0_#0a2c22]">
            {/* The embossed frame just inside the edge, like a real passport cover */}
            <div
              className="pointer-events-none absolute inset-3 rounded-[4px_12px_12px_4px] border border-paper/15"
              aria-hidden="true"
            />

            {/* Same quiet label style as the laptop: the label on the left, Pi on the right */}
            <div className="rise relative mb-8 flex items-center justify-between">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-paper/60">WORK PASSPORT</p>
              <p className="text-xs text-paper/55">Works on Pi Network</p>
            </div>

            {/* The emblem, with its holographic foil. mt-auto here and on the headline split the spare
                height evenly, so tall and short phones both get an even gap instead of one big one */}
            <div className="relative mx-auto mt-auto flex h-23 w-23 items-center justify-center overflow-hidden rounded-3xl border-[1.5px] border-lime shadow-[0_0_44px_rgba(200,242,90,.18)]">
              <svg
                width="58"
                height="58"
                viewBox="0 0 96 96"
                role="img"
                aria-label="Keppa"
              >
                <path
                  d="M32 22V74"
                  stroke="#F4F2EC"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M66 22L36 50"
                  stroke="#F4F2EC"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  className="draw-check"
                  d="M40 52L52 66L72 40"
                  stroke="#C8F25A"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <div className="foil" />
            </div>
            {/* The wordmark rises letter by letter, the same signature move as the laptop welcome */}
            <p
              className="relative mt-3 flex justify-center overflow-hidden py-[0.08em] text-[38px] font-black leading-none tracking-[-0.01em] font-stretch-125%"
              aria-label="Keppa"
            >
              {"KEPPA".split("").map((letter, i) => (
                <span
                  key={i}
                  className="letter-up"
                  style={{ animationDelay: `${400 + i * 70}ms` }}
                  aria-hidden="true"
                >
                  {letter}
                </span>
              ))}
            </p>

            {/* One glass chip in the middle: the product working, like on the laptop */}
            <div className="glass rise relative mx-auto mt-6 flex items-center gap-2.5 rounded-xl py-2 pl-2 pr-3.5 [animation-delay:1.1s]">
              <span className="flex size-8 items-center justify-center rounded-full bg-lime text-sm font-black text-ink">✓</span>
              <span>
                <span className="block text-[11px] text-paper/65">You sent the logo</span>
                <span className="block text-sm font-extrabold">300 Pi paid to you</span>
              </span>
            </div>

            <div className="relative mt-auto pt-8">
              {/* Say plainly what Keppa does, same promise as the laptop welcome */}
              <h1 className="text-[30px] font-extrabold leading-[1.03] tracking-tight font-stretch-115%">
                <span className="rise block [animation-delay:0.8s]">
                  Freelance work,
                </span>
                <em className="rise block text-lime [animation-delay:1s]">
                  safe with Keppa.
                </em>
              </h1>
              <p className="rise mt-2 text-sm leading-relaxed text-paper/70 [animation-delay:1.2s]">
                {/* The same promise as the laptop welcome, word for word */}
                Find work or hire on Pi. Agree the price, scope and milestones. Keppa holds the payment for each milestone until it's
                approved or settled.
              </p>

              <div className="rise mt-5 [animation-delay:1.4s]">
                {inPi ? (
                  <button
                    onClick={handleSignIn}
                    disabled={signIn.isPending || open}
                    className="h-[50px] w-full rounded-full bg-paper text-base font-bold text-ink transition-transform active:scale-[0.98] disabled:opacity-70"
                  >
                    {signIn.isPending ? "Signing in…" : "Sign in with Pi"}
                  </button>
                ) : (
                  // Normal browser: say what to do instead of showing a button that can't work
                  <p className="rounded-card border border-paper/25 p-4 text-center text-sm">
                    Open Keppa in Pi Browser to sign in and get paid.
                  </p>
                )}

                {signIn.error && (
                  // Softer red here, because brick red disappears on dark green
                  <p
                    className="mt-3 text-center text-sm text-[#F08A7E]"
                    role="alert"
                  >
                    {signIn.error.message}
                  </p>
                )}

                {/* One big button; looking around and the story are quiet links under it */}
                <p className="mt-4 flex items-center justify-center gap-3 text-sm text-paper/85">
                  <Link to="/jobs" className="underline underline-offset-4">
                    Browse jobs
                  </Link>
                  <span className="text-paper/40" aria-hidden="true">
                    ·
                  </span>
                  <button type="button" onClick={() => setShowHow("freelancer")} className="underline underline-offset-4">
                    See how it works
                  </button>
                </p>
              </div>
            </div>
          </section>
        </div>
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
        signIn={
          inPi
            ? {
                label: "Sign in with Pi",
                onClick: () => {
                  setShowHow(null);
                  handleSignIn();
                },
              }
            : undefined
        }
      />
    </div>
  );
}