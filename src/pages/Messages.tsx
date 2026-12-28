import { Link } from "react-router";
import { useConversations } from "../api/messages";
import { Avatar } from "../components/jobboard/People";
import { SideNav, TabBar } from "../components/layout/TabBar";
import { timeAgo } from "../lib/format";

// Every conversation, newest first. Each one belongs to a job.
export default function Messages() {
  const { data: conversations, isPending, isError, refetch } = useConversations();

  return (
    <div className="min-h-dvh bg-paper pb-28 text-ink lg:pb-12">
      <div className="mx-auto max-w-md px-3.5 pt-5 lg:max-w-2xl lg:pt-12">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[44px] font-extrabold uppercase leading-[0.9] font-stretch-[62%] lg:text-[72px]">Messages</h1>
          <div className="hidden lg:block">
            <SideNav tone="light" />
          </div>
        </div>

        {isPending ? (
          <p className="mt-10 text-center text-[#4F5F57]">Loading messages…</p>
        ) : isError ? (
          <div className="mt-10 text-center">
            <p className="font-semibold">Couldn't load your messages.</p>
            <button type="button" onClick={() => refetch()} className="mt-3 h-11 underline">
              Try again
            </button>
          </div>
        ) : conversations.length === 0 ? (
          <div className="mt-10 text-center">
            <p className="font-semibold">No messages yet.</p>
            <p className="mt-1 text-sm text-[#4F5F57]">Messages start from a proposal or a job you're working on.</p>
          </div>
        ) : (
          <ul className="mt-4 overflow-hidden rounded-2xl bg-white">
            {conversations.map((c) => (
              <li key={c.id} className="border-b border-[#EEEAE0] last:border-0">
                <Link to={`/messages/${c.id}`} className="flex items-center gap-2.5 p-3">
                  <Avatar name={c.other} strong={c.unread} />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2">
                      <b className="text-sm">@{c.other}</b>
                      {c.last && <span className="shrink-0 text-xs text-[#6F7C75]">{timeAgo(c.last.at)}</span>}
                    </span>
                    <span className="block truncate text-xs text-[#6F7C75]">{c.jobTitle}</span>
                    <span className={`block truncate text-[13px] ${c.unread ? "font-semibold" : "text-[#4F5F57]"}`}>
                      {c.last?.text ?? "No messages yet"}
                    </span>
                  </span>
                  {c.unread && <span className="size-2.5 shrink-0 rounded-full bg-lime ring-[1.5px] ring-ink" aria-label="Unread" />}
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
