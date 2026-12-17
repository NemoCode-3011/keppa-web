import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "../../types/models";

// Wraps any page that needs a signed-in person. No user yet means back to the welcome page.
export function RequireAuth({ children }: { children: ReactNode }) {
  const user = useQueryClient().getQueryData<User>(["me"]);
  if (!user) return <Navigate to="/" replace />;
  return children;
}