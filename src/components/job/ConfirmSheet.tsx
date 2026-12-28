import { Sheet } from "../ui/Sheet";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  body: string;
  confirm: string;
  pending: boolean;
  onConfirm: () => void;
};

// A plain "are you sure?" for money moves that can't be undone
export function ConfirmSheet({ open, onClose, title, body, confirm, pending, onConfirm }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-[15px] leading-relaxed text-[#3F5148]">{body}</p>
      <button
        type="button"
        disabled={pending}
        onClick={onConfirm}
        className="mt-5 h-12 w-full rounded-full bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
      >
        {pending ? "One moment…" : confirm}
      </button>
      <button type="button" onClick={onClose} className="mt-1 h-11 w-full text-sm underline">
        Not now
      </button>
    </Sheet>
  );
}
