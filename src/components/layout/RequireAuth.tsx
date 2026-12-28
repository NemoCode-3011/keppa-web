import type { ReactNode } from "react";
import { Link, Navigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import type { AccountType, User } from "../../types/models";

// Wraps any page that needs a signed-in person. No user yet means back to the welcome page.
// With `only`, the page is for one account type; the other type gets a plain explanation.
// The backend checks the same thing, so this only saves people a confusing screen.
export function RequireAuth({ children, only }: { children: ReactNode; only?: AccountType }) {
  const user = useQueryClient().getQueryData<User>(["me"]);
  if (!user) return <Navigate to="/" replace />;
  if (only && user.type && user.type !== only) {
    return (
      <div className="min-h-dvh bg-paper px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">This is for {only} accounts.</p>
        <p className="mt-2 text-sm text-[#4F5F57]">
          {only === "client" ? "Only clients post jobs and hire." : "Only freelancers apply for jobs and answer offers."}
        </p>
        <Link to="/home" className="mt-4 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-paper">
          Back to Home
        </Link>
      </div>
    );
  }
  return children;
}
