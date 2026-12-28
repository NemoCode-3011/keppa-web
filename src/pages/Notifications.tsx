import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { useMarkNotesRead, useNotifications } from "../api/people";
import { timeAgo } from "../lib/format";
import { TabBar } from "../components/layout/TabBar";

// Everything that happened on your jobs that you didn't do yourself, newest first.
// Tapping one opens the chat for that job, where the full story is.
export default function Notifications() {
  const { data: notes, isPending, isError, refetch } = useNotifications();
  const markRead = useMarkNotesRead();
  const unread = notes?.some((n) => n.unread) ?? false;

  return (
    <div className="min-h-dvh bg-paper pb-28 text-ink">
      <div className="mx-auto max-w-md px-4 pt-4 lg:max-w-2xl lg:pt-12">
        <Link to="/home" className="inline-flex items-center gap-1.5 text-[13px] text-[#4F5F57]">
          <ArrowLeft size={15} aria-hidden /> Home
        </Link>
        <div className="mt-3 flex items-end justify-between gap-3">
          <h1 className="text-[40px] font-extrabold uppercase leading-[0.9] font-stretch-[62%] lg:text-[60px]">Notifications</h1>
          {unread && (
            <button type="button" onClick={() => markRead.mutate()} className="pb-1 text-sm underline">
              Mark all read
            </button>
          )}
        </div>

        {isPending ? (
          <p className="mt-10 text-center text-[#4F5F57]">Loading…</p>
        ) : isError ? (
          <div className="mt-10 text-center">
            <p className="font-semibold">Couldn't load notifications.</p>
            <button type="button" onClick={() => refetch()} className="mt-3 h-11 underline">
              Try again
            </button>
          </div>
        ) : notes.length === 0 ? (
          <p className="mt-10 text-center text-sm text-[#4F5F57]">Nothing yet. Offers, payments and invites will show up here.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {notes.map((n) => (
              <li key={n.id}>
                <Link to={n.to} className={`block rounded-xl bg-white px-3.5 py-3 ${n.unread ? "" : "text-[#4F5F57]"}`}>
                  <span className={`flex items-center gap-2 text-sm ${n.unread ? "font-semibold text-ink" : ""}`}>
                    {n.unread && <span className="size-2 shrink-0 rounded-full bg-ink" aria-label="New" />}
                    {n.text}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-[#6F7C75]">
                    {n.context} · {timeAgo(n.at).toLowerCase()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <TabBar />
    </div>
  );
}
