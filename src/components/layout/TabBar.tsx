import { NavLink } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Briefcase, House, IdCard, MessageCircle, Users } from "lucide-react";
import type { User } from "../../types/models";

const TABS = [
  { to: "/home", label: "Home", Icon: House },
  { to: "/jobs", label: "Jobs", Icon: Briefcase },
  { to: "/messages", label: "Messages", Icon: MessageCircle },
  { to: "/me", label: "Passport", Icon: IdCard },
];

// Clients can't apply for jobs, so their second tab is Find freelancers instead of the job board.
// It also keeps the laptop nav to four links, so it fits on one line.
function useTabs() {
  const me = useQueryClient().getQueryData<User>(["me"]);
  if (!me) return null;
  if (me.type !== "client") return TABS;
  return TABS.map((t) => (t.to === "/jobs" ? { to: "/freelancers", label: "Freelancers", Icon: Users } : t));
}

// The main way around the app on a phone, on every tab page.
// Signed-out visitors don't get it, because every tab but Jobs needs a sign-in.
export function TabBar() {
  const tabs = useTabs();
  if (!tabs) return null;
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md justify-around rounded-[22px] bg-ink px-1 py-2 lg:hidden"
    >
      {tabs.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1 text-[11px] ${
              isActive ? "bg-lime font-semibold text-ink" : "text-[#A9BDB3]"
            }`
          }
        >
          <Icon size={20} aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

// The same places as a row of links for laptops. "dark" sits on the green panels, "light" on paper.
export function SideNav({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const tabs = useTabs();
  if (!tabs) return null;
  const idle = tone === "dark" ? "text-[#C9D6CF] hover:bg-white/10" : "text-ink hover:bg-ink/5";
  return (
    <nav aria-label="Main" className="flex gap-1">
      {tabs.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] ${isActive ? "bg-lime font-semibold text-ink" : idle}`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
