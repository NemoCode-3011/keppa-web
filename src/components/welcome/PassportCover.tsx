import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useSignIn } from "../../api/auth";
import { canUsePi } from "../../lib/pi";
import type { User } from "../../types/models";

// The passport as a real object. On laptops it tilts toward the pointer,
// the emblem's foil catches the light, and signing in swings the cover open.
export function PassportCover() {
  const navigate = useNavigate();
  const signIn = useSignIn();
  const inPi = canUsePi();
  const bookRef = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<User | null>(null);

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

  function handleSignIn() {
    signIn.mutate(undefined, {
      onSuccess: (signedIn) => {
        setUser(signedIn);
        // Returning users get the quick open, then go straight to their dashboard
        if (!signedIn.isNew) setTimeout(() => navigate("/home"), 1100);
      },
    });
  }

  const open = user !== null;

  return (
    <div className="relative z-10 shrink-0 [perspective:1400px]">
      <div
        ref={bookRef}
        className={`book relative h-dvh w-screen md:h-[640px] md:w-[400px] ${open ? "is-open" : ""}`}
      >
        {/* Page 1, revealed when the cover opens */}
        <section className="absolute inset-0 flex flex-col bg-[#FBFAF6] px-6 pb-8 pt-10 text-ink md:rounded-[6px_16px_16px_6px] md:border md:border-line">
          <p className="text-xs font-extrabold tracking-[0.14em] text-[#5A6B62] [font-stretch:62%]">
            PAGE 1 · HOLDER
          </p>
          <h2 className="mt-4 text-[32px] font-extrabold leading-[1.05] tracking-tight [font-stretch:115%]">
            {user?.isNew ? "Welcome," : "Welcome back,"}
            <br />
            {user?.username}.
          </h2>

          {user?.isNew ? (
            <>
              <p className="mt-3 text-base text-[#3F5148]">
                Your passport is open. Every job you finish gets stamped here.
              </p>
              {open && (
                <span
                  className="slam mt-8 self-end rounded-stamp border-[2.5px] border-ink px-3 py-1.5 font-extrabold tracking-[0.14em] [animation-delay:0.9s] [font-stretch:62%]"
                  aria-label="Passport issued"
                >
                  ISSUED
                </span>
              )}
              <div className="mt-auto space-y-2">
                <button
                  onClick={() => navigate("/jobs/new")}
                  className="h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98]"
                >
                  Create your first job
                </button>
                <button
                  onClick={() => navigate("/home")}
                  className="h-11 w-full underline"
                >
                  Go to dashboard
                </button>
              </div>
            </>
          ) : (
            <p className="mt-3 text-base text-[#3F5148]">Opening your jobs…</p>
          )}
        </section>

        {/* The cover */}
        {/* The cover: a front you see closed, and an inside you see once it opens */}
        <div className="cover absolute inset-0">
          {/* Inside of the cover */}
          <div className="cover-back absolute inset-0 flex flex-col items-center justify-center bg-[#0B3227] px-6 text-center md:rounded-[16px_6px_6px_16px]">
            <div
              className="pointer-events-none absolute inset-3 rounded-[12px_4px_4px_12px] border border-lime/15"
              aria-hidden="true"
            />
            <p className="text-xs font-extrabold tracking-[0.16em] text-lime/70 [font-stretch:62%]">
              THIS PASSPORT BELONGS TO
            </p>
            <p className="mt-2 text-2xl font-extrabold text-paper [font-stretch:115%]">
              {user?.username}
            </p>
            <p className="mt-6 max-w-[220px] text-xs text-[#8FA89B]">
              Every stamp inside is a real payment on Pi. Nobody can fake one.
            </p>
          </div>

          {/* Front of the cover */}
          <section className="cover-front absolute inset-0 flex flex-col overflow-hidden bg-ink px-6 pb-8 pt-10 text-paper md:rounded-[6px_16px_16px_6px] md:shadow-[inset_4px_0_0_#0a2c22]">
            {/* everything that was inside the old cover section goes here, unchanged:
        the frame, WORK PASSPORT, the emblem with foil, keppa, the headline,
        the subline, the button, the error and "Works on Pi Network" */}
          </section>
        </div>
      </div>
    </div>
  );
}
