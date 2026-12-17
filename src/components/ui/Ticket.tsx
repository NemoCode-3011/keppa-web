import type { CSSProperties, ReactNode } from "react";

// A ticket: the main part on the left, a stub on the right, with a perforated
// line between them. "hot" turns the stub lime for things that need you now.
export function Ticket({
  children,
  stub,
  stubWidth = 92,
  hot = false,
  className = "",
}: {
  children: ReactNode;
  stub: ReactNode;
  stubWidth?: number;
  hot?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`ticket flex rounded-card bg-white ${className}`}
      style={{ "--stub": `${stubWidth}px` } as CSSProperties}
    >
      <div className="min-w-0 flex-1 p-3">{children}</div>
      <div
        className={`flex shrink-0 flex-col items-center justify-center border-l-2 border-dashed px-2 py-3 text-center ${
          hot ? "border-ink bg-lime" : "border-line"
        }`}
        style={{ width: stubWidth }}
      >
        {stub}
      </div>
    </div>
  );
}