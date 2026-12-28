import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { ChevronLeft, ChevronRight, Lock, Pause, Play, X } from "lucide-react";

type Who = "freelancer" | "client";
type Frame = { visual: ReactNode; title: ReactNode; text: string };
type Props = {
  open: boolean;
  onClose: () => void;
  who?: Who; // which story opens first
  signIn?: { label: string; onClick: () => void }; // the button at the end of the client story
};

// Long enough to read a real sentence. Paused, it never moves on by itself.
const FRAME_MS = 7000;

// Small pieces the frames are built from
const Chip = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-[14px] bg-paper px-3.5 py-2.5 text-[15px] font-bold text-ink shadow-[0_12px_26px_rgba(0,0,0,.3)] ${className}`}>
    {children}
  </div>
);
const Stamp = ({ className = "" }: { className?: string }) => (
  <span className={`rounded-stamp border-[3px] border-ink bg-lime px-3 py-1 text-[22px] font-black tracking-widest text-ink ${className}`}>
    PAID
  </span>
);
const Ring = () => (
  <svg width="150" height="150" viewBox="0 0 90 90" aria-hidden="true">
    <circle cx="45" cy="45" r="38" fill="none" stroke="rgba(244,242,236,.18)" strokeWidth="7" />
    <circle className="story-ring" cx="45" cy="45" r="38" fill="none" stroke="#F4F2EC" strokeWidth="7" strokeLinecap="round" strokeDasharray="239" transform="rotate(-90 45 45)" />
    <text x="45" y="50" textAnchor="middle" fontWeight="800" fontSize="15" fill="#F4F2EC">3 days</text>
  </svg>
);
const Lime = ({ children }: { children: ReactNode }) => <em className="text-lime">{children}</em>;
const Message = ({ from, children, className = "" }: { from: string; children: ReactNode; className?: string }) => (
  <div className={`story-in max-w-60 ${className}`}>
    <p className="mb-1 ml-1.5 text-[11px] text-paper/60">{from}</p>
    <Chip className="rounded-bl-[4px] font-semibold">{children}</Chip>
  </div>
);
const Row = ({ left, right, muted = false }: { left: string; right: string; muted?: boolean }) => (
  <div className={`flex justify-between gap-6 text-sm ${muted ? "text-[#4F5F57]" : ""}`}>
    <span>{left}</span>
    <span>{right}</span>
  </div>
);
const Offer = () => (
  <Chip className="story-in w-60 space-y-1">
    <p className="text-xs font-semibold text-[#6F7C75]">Offer · Brand kit for a bakery</p>
    <Row left="1 · Logo" right="300 Pi" />
    <Row left="2 · Colours and fonts" right="200 Pi" />
    <Row left="3 · Menu design" right="400 Pi" />
  </Chip>
);
const ThreeChoices = () => (
  <div className="flex flex-col items-center gap-2">
    <Chip className="story-in bg-lime">Approve</Chip>
    <Chip className="story-in font-semibold [animation-delay:0.4s]">Ask for changes</Chip>
    <Chip className="story-in font-semibold [animation-delay:0.8s]">Raise a dispute</Chip>
  </div>
);
const Stamps = () => (
  <div className="story-stamps grid grid-cols-3 gap-3">
    {[-10, 8, -4, 12, -8, 5, -6, 9, -3].map((r, i) => (
      <span
        key={i}
        style={{ rotate: `${r}deg`, animationDelay: `${0.2 + i * 0.12}s` }}
        className={`flex size-13 items-center justify-center rounded-full border-[2.5px] text-[10px] font-black tracking-[0.08em] ${
          i === 8 ? "border-ink bg-lime text-ink" : "border-paper"
        }`}
      >
        PAID
      </span>
    ))}
  </div>
);

// One job, told from both sides: Tunde the designer, Ada's bakery, 900 Pi in 3 milestones
const freelancerFrames: Frame[] = [
  {
    visual: <Message from="Client · 2:14 PM">Looks great! I'll pay you next week.</Message>,
    title: <>You finish the work.<br /><Lime>Then you wait to get paid.</Lime></>,
    text: "Clients say \"I'll pay next week\". Some never pay. Keppa fixes that.",
  },
  {
    visual: (
      <Chip className="story-in w-60">
        <p>Logo, colours and menu for a bakery</p>
        <div className="mt-2.5 flex items-baseline justify-between border-t border-[#E3DED2] pt-2">
          <span className="text-xs font-semibold text-[#6F7C75]">Your price</span>
          <span className="text-2xl font-black">900 Pi</span>
        </div>
      </Chip>
    ),
    title: <>Find a job.<br /><Lime>Send your price.</Lime></>,
    text: "Ada needs a bakery logo, colours and a menu. You offer to do it for 900 Pi, in 3 milestones.",
  },
  {
    visual: (
      <div className="flex flex-col items-center gap-3">
        <Message from="Ada">Can you do green and gold?</Message>
        <Offer />
      </div>
    ),
    title: <>Talk it through.<br /><Lime>Get a clear offer.</Lime></>,
    text: "You and Ada agree the details in messages. Ada sends an offer with the scope, price and milestones, and you accept it.",
  },
  {
    visual: (
      <div className="flex flex-col items-center gap-4">
        <Chip className="story-drop">Ada paid 300 Pi for the logo</Chip>
        <span className="flex h-37.5 w-27.5 items-center justify-center rounded-[6px_12px_12px_6px] bg-[linear-gradient(140deg,#1F6A50,#0B3327)] text-xl font-extrabold shadow-[0_24px_40px_rgba(0,0,0,.4),inset_0_0_0_1px_rgba(200,242,90,.3)]">
          keppa
        </span>
      </div>
    ),
    title: <>Ada pays before you start.<br /><Lime>Keppa keeps the money.</Lime></>,
    text: "Ada puts 300 Pi for the logo into Keppa. You start once the payment is confirmed.",
  },
  {
    visual: <Ring />,
    title: <>Send the logo.<br /><Lime>Ada has 3 days to review it.</Lime></>,
    text: "Ada can approve it, ask for changes, or raise a dispute if a problem can't be sorted out. No reply in 3 days? You're paid automatically.",
  },
  {
    visual: (
      <div className="relative w-52.5 rounded-[10px] bg-paper px-4 py-4 text-ink">
        <p className="text-lg font-extrabold">Logo</p>
        <p className="mt-1.5 font-bold">300 Pi</p>
        <Stamp className="story-slam absolute -right-2 -top-3 rotate-[-10deg]" />
      </div>
    ),
    title: <>Approved?<br /><Lime>The 300 Pi is yours.</Lime></>,
    text: "It goes to your Pi wallet. If there's a dispute you can't sort out together, Keppa aims to decide within 7 days.",
  },
  {
    visual: <Stamps />,
    title: <>Every finished project counts.<br /><Lime>Clients can see it.</Lime></>,
    text: "Your Work Passport records completed projects with verified payments. It helps you win the next one.",
  },
];

const clientFrames: Frame[] = [
  {
    visual: <Message from="You · 9:02 AM">Hello? Did you start the logo? ✓✓</Message>,
    title: <>You pay a freelancer.<br /><Lime>Then they disappear.</Lime></>,
    text: "Paying for work you haven't seen is risky. Keppa holds your money until you're happy.",
  },
  {
    visual: (
      <Chip className="story-in w-60">
        <p>@tunde · 900 Pi</p>
        <p className="mt-1 text-xs font-semibold text-[#6F7C75]">Logo · Colours and fonts · Menu</p>
      </Chip>
    ),
    title: <>Post your job for free.<br /><Lime>Freelancers send their price.</Lime></>,
    text: "You need a logo, colours and a menu. Proposals come in with prices and milestones.",
  },
  {
    visual: <Stamps />,
    title: <>Check their Work Passport.<br /><Lime>See finished projects.</Lime></>,
    text: "Tunde's passport shows completed projects with verified payments. You talk through the details in messages.",
  },
  {
    visual: <Offer />,
    title: <>Send an offer.<br /><Lime>Agree it together.</Lime></>,
    text: "The scope, price and milestones go in one offer. Tunde accepts it or asks for changes first.",
  },
  {
    visual: (
      <Chip className="story-in w-64 space-y-1.5">
        <Row left="Logo, for Tunde" right="300 Pi" />
        <Row left="Keppa platform fee (5%)" right="15 Pi" muted />
        <div className="flex items-center justify-between border-t border-[#E3DED2] pt-2">
          <span className="flex items-center gap-1.5 text-sm">
            <Lock size={15} aria-hidden /> You pay
          </span>
          <span className="text-2xl font-black">315 Pi</span>
        </div>
      </Chip>
    ),
    title: <>Pay for one milestone.<br /><Lime>It's safe with Keppa.</Lime></>,
    text: "For the logo you pay 315 Pi: 300 Pi for Tunde and a 15 Pi Keppa platform fee (5%). Tunde starts once it's in.",
  },
  {
    visual: <ThreeChoices />,
    title: <>Review the work.<br /><Lime>You have 3 days.</Lime></>,
    text: "Approve it, ask for changes, or raise a dispute if a problem can't be sorted out. No reply in 3 days? Tunde is paid automatically.",
  },
  {
    visual: <Chip className="story-in max-w-60 font-semibold">"Clear, fast, and on time. Would hire again."</Chip>,
    title: <>All done?<br /><Lime>Leave a review.</Lime></>,
    text: "Your review goes on Tunde's passport, and your own record shows you pay. If a dispute ever comes up, Keppa aims to decide within 7 days.",
  },
];

// A short story you can tap through, pause, or step back and forward in.
// Only mounted while open, so it always starts from the first frame.
export function HowItWorks({ open, ...rest }: Props) {
  if (!open) return null;
  return createPortal(<Story {...rest} />, document.body);
}

function Story({ onClose, who = "freelancer", signIn }: Omit<Props, "open">) {
  const navigate = useNavigate();
  const [side, setSide] = useState<Who>(who);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const frames = side === "client" ? clientFrames : freelancerFrames;
  const last = index === frames.length - 1;
  const frame = frames[index];

  const back = () => setIndex((i) => Math.max(i - 1, 0));
  const next = () => setIndex((i) => Math.min(i + 1, frames.length - 1));

  // Move on by itself, unless paused or on the last frame
  useEffect(() => {
    if (last || paused) return;
    const t = window.setTimeout(() => setIndex((i) => i + 1), FRAME_MS);
    return () => window.clearTimeout(t);
  }, [index, last, paused]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, frames.length - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, frames.length]);

  function pick(nextSide: Who) {
    setSide(nextSide);
    setIndex(0);
  }

  // Tapping the picture works like stories elsewhere: left third goes back, the rest goes forward
  function onTap(e: MouseEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    if (e.clientX - box.left < box.width * 0.35) back();
    else next();
  }

  // Freelancers can look at jobs straight away; clients need to sign in to post one
  const cta =
    side === "freelancer"
      ? { label: "Browse jobs", onClick: () => navigate("/jobs") }
      : signIn
        ? { label: signIn.label, onClick: signIn.onClick }
        : null;

  const control = "flex size-11 items-center justify-center rounded-full bg-white/10 disabled:opacity-30";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70" role="dialog" aria-modal="true" aria-label="How Keppa works">
      <div className="relative flex h-dvh w-full max-w-md select-none flex-col bg-[radial-gradient(ellipse_90%_55%_at_50%_42%,#1B5E46_0%,transparent_70%),linear-gradient(180deg,#0E3B2E,#0A2C22)] px-6 pb-6 pt-14 text-paper md:h-[min(780px,94dvh)] md:rounded-3xl">
        {/* Progress bars, one per frame. They stop filling while paused. */}
        <div className="absolute inset-x-4 top-4 flex gap-1" aria-hidden="true">
          {frames.map((_, i) => (
            <span key={`${side}-${i}`} className="h-0.75 flex-1 overflow-hidden rounded-full bg-paper/25">
              <span
                key={`${side}-${i}-${index}`}
                className={`block h-full bg-paper ${i < index ? "w-full" : i === index && !last ? "story-bar" : i === index ? "w-full" : "w-0"}`}
                style={i === index ? { animationDuration: `${FRAME_MS}ms`, animationPlayState: paused ? "paused" : "running" } : undefined}
              />
            </span>
          ))}
        </div>

        {/* Which story: the freelancer's or the client's */}
        <div className="absolute left-4 top-8 flex gap-1 rounded-full bg-white/10 p-0.5 text-xs">
          {(["freelancer", "client"] as const).map((w) => (
            <button
              key={w}
              type="button"
              aria-pressed={side === w}
              onClick={() => pick(w)}
              className={`rounded-full px-3 py-1.5 ${side === w ? "bg-paper font-bold text-ink" : "text-paper/75"}`}
            >
              {w === "freelancer" ? "I'm a freelancer" : "I'm a client"}
            </button>
          ))}
        </div>

        <button type="button" onClick={onClose} className="absolute right-3 top-7 flex size-11 items-center justify-center" aria-label="Close">
          <X size={22} strokeWidth={1.75} />
        </button>

        {/* key makes the animations replay on every frame */}
        <div key={`${side}-${index}`} className="mt-6 flex flex-1 flex-col">
          <div className="flex flex-1 cursor-pointer items-center justify-center" onClick={onTap}>
            {frame.visual}
          </div>
          <div aria-live="polite">
            <p className="sr-only">
              Step {index + 1} of {frames.length}.
            </p>
            <h2 className="text-[28px] font-extrabold leading-[1.08] font-stretch-115%">{frame.title}</h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-paper/75">{frame.text}</p>
          </div>
        </div>

        {last && cta && (
          <button type="button" onClick={cta.onClick} className="mt-5 h-12 w-full rounded-full bg-paper font-bold text-ink active:scale-[0.98]">
            {cta.label}
          </button>
        )}

        {/* Back, pause and next, for anyone who wants to read at their own pace */}
        <div className="mt-4 flex items-center justify-between">
          <button type="button" onClick={back} disabled={index === 0} className={control} aria-label="Previous step">
            <ChevronLeft size={20} />
          </button>
          <span className="flex items-center gap-3 text-xs text-paper/60">
            {index + 1} / {frames.length}
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className={control}
              aria-label={paused ? "Play" : "Pause"}
              disabled={last}
            >
              {paused || last ? <Play size={18} /> : <Pause size={18} />}
            </button>
          </span>
          <button type="button" onClick={next} disabled={last} className={control} aria-label="Next step">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
