import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type Frame = { visual: ReactNode; title: ReactNode; text: string };
type Props = {
  open: boolean;
  onClose: () => void;
  who?: "freelancer" | "client";
  cta?: { label: string; onClick: () => void }; // the button on the last frame
};

const FRAME_MS = 4200;

// Small pieces the frames are built from
const Chip = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-[14px] bg-paper px-3.5 py-2.5 text-[15px] font-bold text-ink shadow-[0_12px_26px_rgba(0,0,0,.3)] ${className}`}>
    {children}
  </div>
);
const Stamp = ({ className = "" }: { className?: string }) => (
  <span className={`rounded-stamp border-[3px] border-ink bg-lime px-3 py-1 text-[22px] font-black tracking-[0.1em] text-ink ${className}`}>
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

const freelancerFrames: Frame[] = [
  {
    visual: (
      <div className="story-in max-w-[230px]">
        <p className="mb-1 ml-1.5 text-[11px] text-paper/60">Client · 2:14 PM</p>
        <Chip className="rounded-bl-[4px] font-semibold">Looks great! I'll pay you next week.</Chip>
      </div>
    ),
    title: <>You agreed the job.<br /><Lime>Now the worry starts.</Lime></>,
    text: "Every freelancer knows this message.",
  },
  {
    visual: (
      <div className="flex flex-col items-center gap-4">
        <Chip className="story-drop">Ada paid 120 Pi</Chip>
        <span className="flex h-[150px] w-[110px] items-center justify-center rounded-[6px_12px_12px_6px] bg-[linear-gradient(140deg,#1F6A50,#0B3327)] shadow-[0_24px_40px_rgba(0,0,0,.4),inset_0_0_0_1px_rgba(200,242,90,.3)] text-xl font-extrabold">
          keppa
        </span>
      </div>
    ),
    title: <>So they pay first.<br /><Lime>It's safe with Keppa.</Lime></>,
    text: "Before you start any work, the money is already there.",
  },
  {
    visual: (
      <div className="relative w-[210px] rounded-[10px] bg-paper px-4 py-4 text-ink">
        <p className="text-xs text-[#4F5F57]">1 of 3</p>
        <p className="text-lg font-extrabold">Logo</p>
        <p className="mt-1.5 font-bold">25 Pi</p>
        <Stamp className="story-slam absolute -right-2 -top-3 rotate-[-10deg]" />
      </div>
    ),
    title: <>Send each part.<br /><Lime>They're happy. You're paid.</Lime></>,
    text: "Part by part, straight to your Pi wallet.",
  },
  {
    visual: (
      <div className="relative flex items-center justify-center">
        <Ring />
        <Stamp className="story-slam-late absolute rotate-[-10deg]" />
      </div>
    ),
    title: <>They go quiet?<br /><Lime>You still get paid.</Lime></>,
    text: "No reply within 3 days of getting a part? You're paid automatically.",
  },
  {
    visual: (
      <div className="story-stamps grid grid-cols-3 gap-3">
        {[-10, 8, -4, 12, -8, 5, -6, 9, -3].map((r, i) => (
          <span
            key={i}
            style={{ rotate: `${r}deg`, animationDelay: `${0.2 + i * 0.12}s` }}
            className={`flex size-[52px] items-center justify-center rounded-full border-[2.5px] text-[10px] font-black tracking-[0.08em] ${
              i === 8 ? "border-ink bg-lime text-ink" : "border-paper"
            }`}
          >
            PAID
          </span>
        ))}
      </div>
    ),
    title: <>Every payment<br /><Lime>becomes proof.</Lime></>,
    text: "Your passport shows real, paid jobs. Send it to your next client.",
  },
];

const clientFrames: Frame[] = [
  {
    visual: <Chip className="story-drop">You pay 120 Pi</Chip>,
    title: <>You pay first.<br /><Lime>It's safe with Keppa.</Lime></>,
    text: "The freelancer can see the money is there, so they can start work.",
  },
  {
    visual: (
      <div className="relative w-[210px] rounded-[10px] bg-paper px-4 py-4 text-ink">
        <p className="text-xs text-[#4F5F57]">Tunde sent it</p>
        <p className="text-lg font-extrabold">Logo</p>
        <p className="mt-1.5 font-bold">25 Pi</p>
        <Stamp className="story-slam absolute -right-2 -top-3 rotate-[-10deg]" />
      </div>
    ),
    title: <>They send a part.<br /><Lime>You're happy? Pay for it.</Lime></>,
    text: "Money only moves when you say so.",
  },
  {
    visual: <Chip className="story-in">Something's wrong</Chip>,
    title: <>Not right?<br /><Lime>Put the payment on hold.</Lime></>,
    text: "They won't get paid until you both sort it out.",
  },
  {
    visual: <Ring />,
    title: <>Nothing happens?<br /><Lime>You get your money back.</Lime></>,
    text: "If a problem isn't sorted within 7 days, the money for that part comes back to you.",
  },
];

// A short story you tap through, like WhatsApp or Instagram stories
export function HowItWorks({ open, onClose, who = "freelancer", cta }: Props) {
  const frames = who === "client" ? clientFrames : freelancerFrames;
  const [index, setIndex] = useState(0);
  const last = index === frames.length - 1;

  // Start from the beginning each time it opens
  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  // Move on by itself, except on the last frame
  useEffect(() => {
    if (!open || last) return;
    const t = window.setTimeout(() => setIndex((i) => i + 1), FRAME_MS);
    return () => window.clearTimeout(t);
  }, [open, index, last]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, frames.length - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, frames.length]);

  if (!open) return null;
  const frame = frames[index];

  // Tap the left third to go back, anywhere else to go forward
  function onTap(e: MouseEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const goBack = e.clientX - box.left < box.width * 0.35;
    setIndex((i) => (goBack ? Math.max(i - 1, 0) : Math.min(i + 1, frames.length - 1)));
  }

  // Rendered at the top of the page, so parents with 3D or transforms can't trap it
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70" role="dialog" aria-modal="true" aria-label="How Keppa works">
      <div
        onClick={onTap}
        className="relative flex h-dvh w-full max-w-md cursor-pointer select-none flex-col bg-[radial-gradient(ellipse_90%_55%_at_50%_42%,#1B5E46_0%,transparent_70%),linear-gradient(180deg,#0E3B2E,#0A2C22)] px-6 pb-8 pt-14 text-paper md:h-[min(760px,92dvh)] md:rounded-[24px]"
      >
        {/* Progress bars, one per frame */}
        <div className="absolute inset-x-4 top-4 flex gap-1" aria-hidden="true">
          {frames.map((_, i) => (
            <span key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-paper/25">
              <span
                key={`${i}-${index}`}
                className={`block h-full bg-paper ${i < index ? "w-full" : i === index && !last ? "story-bar" : i === index ? "w-full" : "w-0"}`}
                style={i === index ? { animationDuration: `${FRAME_MS}ms` } : undefined}
              />
            </span>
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
        <div key={index} className="flex flex-1 flex-col">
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
    </div>,
    document.body,
  );
}