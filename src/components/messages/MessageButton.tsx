import { useNavigate } from "react-router";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { useOpenConversation } from "../../api/messages";

type Props = { kind: "proposal" | "contract"; id: string; other: string; jobTitle: string; className?: string };

// "Message @kola": opens the conversation for this proposal or job, creating it the first time
export function MessageButton({ kind, id, other, jobTitle, className = "" }: Props) {
  const navigate = useNavigate();
  const open = useOpenConversation();

  return (
    <button
      type="button"
      disabled={open.isPending}
      onClick={() =>
        open.mutate(
          { kind, id, other, jobTitle },
          { onSuccess: (convId) => navigate(`/messages/${convId}`), onError: () => toast("Couldn't open messages. Try again.") },
        )
      }
      className={`flex h-12 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-ink font-semibold active:scale-[0.98] disabled:opacity-70 ${className}`}
    >
      <MessageCircle size={17} aria-hidden /> Message @{other}
    </button>
  );
}
