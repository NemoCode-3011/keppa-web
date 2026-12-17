import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { signInWithPi } from "../../api/auth";
import { canUsePi } from "../../lib/pi";
import type { User } from "../../types/models";

// After a reload the sign-in is gone, because we only keep it in memory.
// Inside the Pi Browser, signing in again is quiet (no popup), so we do it for people
// and keep them on the page they were on. The welcome page is left alone.
export function SessionGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  const [checking, setChecking] = useState(
    () => pathname !== "/" && !queryClient.getQueryData<User>(["me"]) && canUsePi(),
  );

  useEffect(() => {
    if (!checking) return;
    signInWithPi()
      .then((user) => queryClient.setQueryData(["me"], user))
      .catch(() => {
        // Couldn't sign in quietly. Pages that need a user will send people to the welcome page.
      })
      .finally(() => setChecking(false));
    // Only on first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (checking) {
    return <p className="min-h-dvh bg-[#E9E6DC] pt-24 text-center text-[#4F5F57]">One moment…</p>;
  }
  return children;
}