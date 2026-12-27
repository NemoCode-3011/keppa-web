import type { ApiErrorBody } from "../types/models";

// Pi's access token lives in memory only. A reload means signing in again,
// which inside Pi Browser is quick and quiet. Nothing is saved in the browser.
let accessToken: string | null = null;

export function setToken(token: string | null) {
  accessToken = token;
}

export function hasToken() {
  return accessToken !== null;
}

// One error type for the whole app, so screens can show the backend's
// human message and react to the code ("signed_out", "offline" and so on).
export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 0) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export async function api<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown } = {}
): Promise<T> {
  let res: Response;

  try {
    res = await fetch("/api" + path, {
      method: options.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    // fetch only throws when the request never got out, so the network is the problem
    throw new ApiError("offline", "You're offline. Your Pi is safe where it is.");
  }

  // Pi tokens expire. Forget ours so the app sends the person back to sign in.
  if (res.status === 401) {
    setToken(null);
    throw new ApiError("signed_out", "Session ended. Sign in with Pi to pick up where you left off.", 401);
  }

  // Some endpoints return nothing on success
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const err = (data as ApiErrorBody | null)?.error;
    throw new ApiError(
      err?.code ?? "unknown",
      err?.message ?? "Something went wrong on our side. Try again in a moment.",
      res.status
    );
  }

  return data as T;
}