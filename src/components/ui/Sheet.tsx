import { useEffect, type ReactNode } from "react";

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode };

// A panel that slides up from the bottom. Tap outside or press Escape to close.
// Long content scrolls inside it, so the top never goes off screen.
export function Sheet({ open, onClose, title, children }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="sheet-fade absolute inset-0 bg-ink/40" onClick={onClose} aria-label="Close" />
      <div className="sheet-up relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-sheet bg-paper px-5 pb-6 pt-3 text-ink">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" aria-hidden="true" />
        <h2 className="text-lg font-bold">{title}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}