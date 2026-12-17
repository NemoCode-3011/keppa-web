import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, hasToken, setToken } from "./client";
import { signIn } from "../lib/pi";
import type { User } from "../types/models";
import type { PiPaymentDTO } from "../types/pi";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// If Pi finds a payment that never finished, hand it to the backend to sort out.
// We don't wait on it, because sign-in shouldn't hang on an old payment.
function finishStuckPayment(payment: PiPaymentDTO) {
  if (useMocks) return;
  api("/payments/incomplete", { method: "POST", body: { payment } }).catch(() => {
    // The backend can also find these itself through Pi's API, so a miss here isn't fatal
  });
}

export async function signInWithPi(): Promise<User> {
  const auth = await signIn(finishStuckPayment);
  setToken(auth.accessToken);
if (useMocks) return { id: "mock-user", username: auth.user.username, isNew: import.meta.env.VITE_MOCK_USER !== "returning" };
  return api<User>("/auth/pi", { method: "POST" });
}

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: signInWithPi,
    // Remember who signed in, so other screens don't have to ask again
    onSuccess: (user) => queryClient.setQueryData(["me"], user),
  });
}

// The signed-in person. Only asks the backend if we have a token.
export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => api<User>("/me"),
    enabled: hasToken() && !useMocks,
    staleTime: Infinity,
  });
}