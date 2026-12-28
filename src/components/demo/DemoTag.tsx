// Mock mode only: a small tag on every page, so demo records are never taken for real ones
export function DemoTag() {
  if (import.meta.env.VITE_USE_MOCKS !== "true") return null;
  return (
    <div
      className="pointer-events-none fixed left-1/2 top-1 z-[60] -translate-x-1/2 rounded-full bg-ink/85 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-lime"
      role="note"
    >
      DEMO · no real Pi
    </div>
  );
}
