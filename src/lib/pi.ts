import type {
  PiAuthResult,
  PiPaymentCallbacks,
  PiPaymentData,
  PiPaymentDTO,
  PiScope,
} from "../types/pi";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";
const sandbox = import.meta.env.VITE_PI_SANDBOX === "true";

// What Keppa asks for at sign-in. in_app_notifications comes from Pi's platform
// docs but isn't in the SDK reference yet. If sign-in fails on Testnet, remove it first.
const SCOPES: PiScope[] = ["username", "payments", "in_app_notifications"];

let initPromise: Promise<boolean> | null = null;

// Start the SDK once. Every other function waits for this, so the order never matters.
// Resolves false when the SDK isn't there, which usually means a normal browser.
export function initPi(): Promise<boolean> {
  if (useMocks) return Promise.resolve(true);
  if (!window.Pi) return Promise.resolve(false);
  if (!initPromise) {
    initPromise = window.Pi.init({ version: "2.0", sandbox }).then(() => true);
  }
  return initPromise;
}

// True when sign-in and payments can work (Pi Browser, or mock mode)
// Set VITE_PRETEND_NO_PI=true to see what normal-browser visitors see (the QR codes).
export function canUsePi(): boolean {
  if (import.meta.env.VITE_PRETEND_NO_PI === "true") return false;
  return useMocks || Boolean(window.Pi);
}

// Sign in with Pi. If Pi finds a payment that got stuck last time,
// it hands it to onIncomplete so the backend can finish it off.
// The accessToken goes to our backend, which checks it with Pi before trusting anyone.
export async function signIn(
  onIncomplete: (payment: PiPaymentDTO) => void
): Promise<PiAuthResult> {
  if (useMocks) {
    // The demo account is picked on the welcome page and read by api/auth.ts
    return { accessToken: "mock-token", user: { uid: "mock-uid", username: "demo" } };
  }
  if (!(await initPi())) throw new Error("Open Keppa in Pi Browser to sign in.");
  return window.Pi!.authenticate(SCOPES, onIncomplete);
}

// Start a payment. The backend gives us the amount as a string like "120.0000000",
// and this is the only place it becomes a number, because Pi's SDK wants one.
// The backend checks the amount again when it approves, so it can't be changed here.
export async function startPayment(
  payment: { amount: string; memo: string; metadata: Record<string, unknown> },
  callbacks: PiPaymentCallbacks
): Promise<void> {
  const data: PiPaymentData = { ...payment, amount: Number(payment.amount) };

  if (useMocks) {
    // Pretend to be Pi: ready to approve after a second, finished a second later
    const id = "mock-payment-" + Date.now();
    setTimeout(() => callbacks.onReadyForServerApproval(id), 1000);
    setTimeout(() => callbacks.onReadyForServerCompletion(id, "mock-txid"), 2000);
    return;
  }

  if (!(await initPi())) {
    callbacks.onError(new Error("Open Keppa in Pi Browser to pay."));
    return;
  }
  window.Pi!.createPayment(data, callbacks);
}

// Open the phone's share sheet through Pi, for job links and reminders.
// Outside Pi Browser we copy the message instead, so the button still does something.
export async function share(title: string, message: string): Promise<"shared" | "copied"> {
  if (!useMocks && (await initPi())) {
    window.Pi!.openShareDialog(title, message);
    return "shared";
  }
  await navigator.clipboard.writeText(message);
  return "copied";
}