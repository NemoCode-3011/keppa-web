type Tone = "ink" | "paper" | "bare";

type Props = {
  size?: number;
  animated?: boolean;
  // ink: green square (default). paper: light square for dark backgrounds. bare: just the mark, no square.
  tone?: Tone;
};

// The K whose leg ends in a check. Always a rounded square, never a circle.
export function Logo({ size = 32, animated = false, tone = "ink" }: Props) {
  const square = tone === "paper" ? "#F4F2EC" : "#0E3B2E";
  const k = tone === "paper" ? "#0E3B2E" : "#F4F2EC";
  const check = tone === "paper" ? "#0E3B2E" : "#C8F25A";

  return (
    <svg width={size} height={size} viewBox="0 0 96 96" role="img" aria-label="Keppa">
      {tone !== "bare" && <rect width="96" height="96" rx="24" fill={square} />}
      <path d="M32 22V74" stroke={k} strokeWidth="10" strokeLinecap="round" />
      <path d="M66 22L36 50" stroke={k} strokeWidth="10" strokeLinecap="round" />
      <path
        className={animated ? "draw-check" : undefined}
        d="M40 52L52 66L72 40"
        stroke={check}
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}