import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Ellipsis, FileCheck, Lock, Pause, Send, ShieldCheck, Undo2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useConversation, useSendMessage, type EventKind, type Message } from "../api/messages";
import { ApiError } from "../api/client";
import { Avatar } from "../components/jobboard/People";
import { ReportSheet } from "../components/messages/ReportSheet";
import type { User } from "../types/models";

const MAX_LENGTH = 2000;
const EVENT_ICON: Record<EventKind, typeof Lock> = { offer: FileCheck, fund: Lock, pay: Wallet, pause: Pause, refund: Undo2 };
const time = (iso: string) => new Date(iso).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });

// One conversation about one job: text only, with money moments shown inline
export default function Conversation() {
  const { id = "" } = useParams();
  const me = useQueryClient().getQueryData<User>(["me"])?.username ?? "";
  const { data: chat, isPending, error } = useConversation(id);
  const send = useSendMessage(id, me);
  const [text, setText] = useState("");
  const [menu, setMenu] = useState(false);
  const [reporting, setReporting] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const count = chat?.messages.length ?? 0;

  // Keep the newest message in view when one arrives
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [count]);

  if (isPending) return <p className="min-h-dvh bg-paper pt-24 text-center text-[#4F5F57]">Opening the conversation…</p>;
  if (error || !chat) {
    return (
      <div className="min-h-dvh bg-paper px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">Couldn't open this conversation.</p>
        <Link to="/messages" className="mt-4 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-paper">
          Back to Messages
        </Link>
      </div>
    );
  }

  const linkTo = chat.link.kind === "proposal" ? `/proposals/${chat.link.id}` : `/contracts/${chat.link.id}`;

  function submit(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || send.isPending) return;
    send.mutate(body, {
      onSuccess: () => setText(""),
      onError: (err) =>
        toast(err instanceof ApiError && err.status === 429 ? "You're sending messages too fast. Wait a moment." : "Couldn't send. Try again."),
    });
  }

  return (
    <div className="flex h-dvh flex-col bg-paper text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5 px-3 py-2.5">
          <Link to="/messages" className="flex size-10 items-center justify-center" aria-label="Back to Messages">
            <ArrowLeft size={20} />
          </Link>
          <Avatar name={chat.other} size={34} />
          <span className="min-w-0 flex-1">
            <b className="block text-sm">@{chat.other}</b>
            <span className="block truncate text-xs text-[#6F7C75]">
              {chat.jobTitle} ·{" "}
              <Link to={linkTo} className="underline">
                {chat.link.kind === "proposal" ? "View proposal" : "View job"}
              </Link>
            </span>
          </span>
          <div className="relative">
            <button type="button" onClick={() => setMenu((m) => !m)} className="flex size-10 items-center justify-center" aria-label="More" aria-expanded={menu}>
              <Ellipsis size={20} />
            </button>
            {menu && (
              <>
                <button type="button" className="fixed inset-0 z-30 cursor-default" onClick={() => setMenu(false)} aria-label="Close menu" />
                <div className="absolute right-0 top-11 z-40 w-48 rounded-xl bg-white p-1.5 shadow-[0_14px_34px_rgba(0,0,0,.18)]">
                  <button
                    type="button"
                    onClick={() => {
                      setMenu(false);
                      setReporting(true);
                    }}
                    className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-fail hover:bg-[#F6F4EE]"
                  >
                    Report @{chat.other}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-3 pb-4 pt-3">
          {/* The scam this stops: being talked into paying outside Keppa */}
          <p className="flex items-start gap-2 rounded-xl bg-white px-3 py-2.5 text-xs text-[#3F5148]">
            <ShieldCheck size={15} className="mt-px shrink-0 text-moss" aria-hidden />
            Keep payments on Keppa. Never send Pi outside the app.
          </p>

          {chat.messages.length === 0 && (
            <p className="mt-8 text-center text-sm text-[#6F7C75]">Say hello to @{chat.other}. Messages here are only about this job.</p>
          )}

          <ol className="mt-3 space-y-1.5">
            {chat.messages.map((m) => (
              <MessageRow key={m.id} message={m} mine={m.from === me} />
            ))}
          </ol>
          <div ref={bottom} />
        </div>
      </main>

      <form onSubmit={submit} className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-2xl items-end gap-2 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-2.5">
          <label className="flex-1">
            <span className="sr-only">Message @{chat.other}</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // Enter sends on a laptop; Shift+Enter makes a new line
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(e);
                }
              }}
              rows={1}
              maxLength={MAX_LENGTH}
              placeholder={`Message @${chat.other}`}
              className="max-h-32 w-full resize-none rounded-[20px] bg-white px-4 py-2.5 text-[15px] outline-none ring-2 ring-transparent focus:ring-ink"
            />
          </label>
          <button
            type="submit"
            disabled={!text.trim() || send.isPending}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-paper disabled:opacity-50"
            aria-label="Send"
          >
            <Send size={18} />
          </button>
        </div>
      </form>

      <ReportSheet open={reporting} onClose={() => setReporting(false)} username={chat.other} conversationId={chat.id} />
    </div>
  );
}

function MessageRow({ message, mine }: { message: Message; mine: boolean }) {
  if (message.kind === "event") {
    const Icon = EVENT_ICON[message.event ?? "offer"];
    return (
      <li className="flex items-center gap-2 py-2 text-[11px] text-[#6F7C75]">
        <span className="h-px flex-1 bg-line" />
        <span className="flex items-center gap-1">
          <Icon size={13} aria-hidden /> {message.text}
        </span>
        <span className="h-px flex-1 bg-line" />
      </li>
    );
  }
  return (
    <li className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <span
        className={`max-w-[78%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm leading-relaxed ${
          mine ? "rounded-br-[4px] bg-ink text-paper" : "rounded-bl-[4px] bg-white"
        }`}
      >
        {message.text}
        <span className={`ml-2 align-bottom text-[10px] ${mine ? "text-paper/60" : "text-[#8A958F]"}`}>{time(message.at)}</span>
      </span>
    </li>
  );
}
