// The K whose leg ends in a check. Always a rounded square, never a circle.
export function Logo({ size = 32, animated = false }: { size?: number; animated?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" role="img" aria-label="Keppa">
      <rect width="96" height="96" rx="24" fill="#0E3B2E" />
      <path d="M32 22V74" stroke="#F4F2EC" strokeWidth="10" strokeLinecap="round" />
      <path d="M66 22L36 50" stroke="#F4F2EC" strokeWidth="10" strokeLinecap="round" />
      <path
        className={animated ? "draw-check" : undefined}
        d="M40 52L52 66L72 40"
        stroke="#C8F25A"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}