// Mock mode only: a small tag on every page, so demo records are never taken for real ones.
// Top centre on phones; bottom-left on laptops, where the top holds the nav.
// On laptops it's bigger and solid lime, so the example payments on the welcome page are never taken for real ones.
export function DemoTag() {
  if (import.meta.env.VITE_USE_MOCKS !== "true") return null;
  return (
    <div
      className="pointer-events-none fixed left-1/2 top-1 z-[60] -translate-x-1/2 rounded-full bg-ink/85 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-lime lg:bottom-4 lg:left-4 lg:top-auto lg:translate-x-0 lg:bg-lime lg:px-3.5 lg:py-1.5 lg:text-[13px] lg:font-bold lg:text-ink lg:shadow-[0_4px_14px_rgba(0,0,0,.25)]"
      role="note"
    >
      DEMO · no real Pi
    </div>
  );
}
