import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { Lock, X } from "lucide-react";

type Who = "freelancer" | "client";
type Frame = { visual: ReactNode; title: ReactNode; text: string };
type Props = {
  open: boolean;
  onClose: () => void;
  who?: Who; // which story opens first
  signIn?: { label: string; onClick: () => void }; // the button at the end of the client story
};

// Longer than a social story, because each frame has a real sentence to read
const FRAME_MS = 5500;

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
const Lime = ({ children }: { children: ReactNode }) => <em className="text-lime">{children}</em>;
const Message = ({ from, children }: { from: string; children: ReactNode }) => (
  <div className="story-in max-w-60">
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

// One job, told from both sides: Tunde the designer, Ada's bakery, 900 Pi in 3 parts
const freelancerFrames: Frame[] = [
  {
    visual: <Message from="Client · 2:14 PM">Looks great! I'll pay you next week.</Message>,
    title: <>You finish the work.<br /><Lime>Then you wait to get paid.</Lime></>,
    text: "Clients say \"I'll pay next week\". Some never pay. Keppa fixes that.",
  },
  {
    visual: (
      <Chip className="story-in w-60">
        <span className="inline-block rounded-full bg-[#E3EED8] px-2 py-0.5 text-[11px] text-moss">✓ Ada · paid 12 jobs</span>
        <p className="mt-2">Logo, colours and menu for a bakery</p>
        <div className="mt-2.5 flex items-baseline justify-between border-t border-[#E3DED2] pt-2">
          <span className="text-xs font-semibold text-[#6F7C75]">Your price</span>
          <span className="text-2xl font-black">900 Pi</span>
        </div>
      </Chip>
    ),
    title: <>Find a job.<br /><Lime>Send your price.</Lime></>,
    text: "Ada needs a bakery logo, colours and a menu. You offer to do it for 900 Pi, in 3 parts called milestones.",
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
    text: "Before you draw anything, Ada puts 300 Pi for the logo into Keppa. You can see it's there.",
  },
  {
    visual: (
      <div className="relative w-52.5 rounded-[10px] bg-paper px-4 py-4 text-ink">
        <p className="text-lg font-extrabold">Logo</p>
        <p className="mt-1.5 font-bold">300 Pi</p>
        <Stamp className="story-slam absolute -right-2 -top-3 rotate-[-10deg]" />
      </div>
    ),
    title: <>Send the logo.<br /><Lime>Get your 300 Pi.</Lime></>,
    text: "When Ada says it's good, the 300 Pi goes to your Pi wallet. No answer in 3 days? You still get it.",
  },
  {
    visual: (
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
    ),
    title: <>Every paid job counts.<br /><Lime>Clients can see it.</Lime></>,
    text: "Your Keppa passport lists every job you were paid for. It helps you win the next one.",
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
        <p className="mt-1 text-xs font-semibold text-moss">23 jobs paid · 96% on time</p>
        <p className="mt-1 text-xs font-semibold text-[#6F7C75]">Logo · Colours and fonts · Menu</p>
      </Chip>
    ),
    title: <>Post your job for free.<br /><Lime>Freelancers send their price.</Lime></>,
    text: "You need a logo, colours and a menu. Tunde offers to do it for 900 Pi, in 3 parts called milestones.",
  },
  {
    visual: (
      <Chip className="story-in w-60 space-y-1.5">
        <Row left="Logo" right="300 Pi" />
        <Row left="Keppa fee" right="15 Pi" muted />
        <div className="flex items-center justify-between border-t border-[#E3DED2] pt-2">
          <span className="flex items-center gap-1.5 text-sm">
            <Lock size={15} aria-hidden /> You pay
          </span>
          <span className="text-2xl font-black">315 Pi</span>
        </div>
      </Chip>
    ),
    title: <>Pay for one part at a time.<br /><Lime>Keppa holds it.</Lime></>,
    text: "For the logo, you pay 315 Pi: 300 Pi for Tunde and 15 Pi Keppa fee. Tunde sees the money is there and starts.",
  },
  {
    visual: (
      <div className="flex flex-col items-center gap-2.5">
        <Chip className="story-in bg-lime">Pay Tunde 300 Pi</Chip>
        <Chip className="story-in font-semibold [animation-delay:0.5s]">Pause payment</Chip>
      </div>
    ),
    title: <>Happy? Tunde gets paid.<br /><Lime>Not happy? Pause the payment.</Lime></>,
    text: "Nothing goes to Tunde until you say yes. Tell Tunde what to fix. Can't agree in 7 days? Keppa will review it.",
  },
];

// A short story you tap through, like WhatsApp or Instagram stories.
// Only mounted while open, so it always starts from the first frame.
export function HowItWorks({ open, ...rest }: Props) {
  if (!open) return null;
  return createPortal(<Story {...rest} />, document.body);
}

function Story({ onClose, who = "freelancer", signIn }: Omit<Props, "open">) {
  const navigate = useNavigate();
  const [side, setSide] = useState<Who>(who);
  const [index, setIndex] = useState(0);
  const frames = side === "client" ? clientFrames : freelancerFrames;
  const last = index === frames.length - 1;
  const frame = frames[index];

  // Move on by itself, except on the last frame
  useEffect(() => {
    if (last) return;
    const t = window.setTimeout(() => setIndex((i) => i + 1), FRAME_MS);
    return () => window.clearTimeout(t);
  }, [index, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, frames.length - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, frames.length]);

  function pick(next: Who) {
    setSide(next);
    setIndex(0);
  }

  // Tap the left third to go back, anywhere else to go forward
  function onTap(e: MouseEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const goBack = e.clientX - box.left < box.width * 0.35;
    setIndex((i) => (goBack ? Math.max(i - 1, 0) : Math.min(i + 1, frames.length - 1)));
  }

  // Freelancers can look at jobs straight away; clients need to sign in to post one
  const cta =
    side === "freelancer"
      ? { label: "Browse jobs", onClick: () => navigate("/jobs") }
      : signIn
        ? { label: signIn.label, onClick: signIn.onClick }
        : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70" role="dialog" aria-modal="true" aria-label="How Keppa works">
      <div
        onClick={onTap}
        className="relative flex h-dvh w-full max-w-md cursor-pointer select-none flex-col bg-[radial-gradient(ellipse_90%_55%_at_50%_42%,#1B5E46_0%,transparent_70%),linear-gradient(180deg,#0E3B2E,#0A2C22)] px-6 pb-8 pt-14 text-paper md:h-[min(760px,92dvh)] md:rounded-3xl"
      >
        {/* Progress bars, one per frame */}
        <div className="absolute inset-x-4 top-4 flex gap-1" aria-hidden="true">
          {frames.map((_, i) => (
            <span key={`${side}-${i}`} className="h-0.75 flex-1 overflow-hidden rounded-full bg-paper/25">
              <span
                key={`${side}-${i}-${index}`}
                className={`block h-full bg-paper ${i < index ? "w-full" : i === index && !last ? "story-bar" : i === index ? "w-full" : "w-0"}`}
                style={i === index ? { animationDuration: `${FRAME_MS}ms` } : undefined}
              />
            </span>
          ))}
        </div>

        {/* Which story: the freelancer's or the client's */}
        <div className="absolute left-4 top-8 flex gap-1 rounded-full bg-white/10 p-0.5 text-xs" onClick={(e) => e.stopPropagation()}>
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

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="absolute right-3 top-7 flex size-11 items-center justify-center"
          aria-label="Close"
        >
          <X size={22} strokeWidth={1.75} />
        </button>

        {/* key makes the animations replay on every frame */}
        <div key={`${side}-${index}`} className="mt-6 flex flex-1 flex-col">
          <div className="flex flex-1 items-center justify-center">{frame.visual}</div>
          <h2 className="text-[28px] font-extrabold leading-[1.08] font-stretch-115%">{frame.title}</h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-paper/75">{frame.text}</p>
        </div>

        {last && cta && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              cta.onClick();
            }}
            className="mt-6 h-12 w-full rounded-full bg-paper font-bold text-ink active:scale-[0.98]"
          >
            {cta.label}
          </button>
        )}
      </div>
    </div>
  );
}
