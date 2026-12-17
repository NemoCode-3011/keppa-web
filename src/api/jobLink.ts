import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { delay } from "./mocks";
import { startPayment } from "../lib/pi";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

// What a client sees when they open a job link. Readable before signing in.
export interface JobLink {
  jobId: string;
  title: string;
  clientName: string;
  status: "awaiting_payment" | "paid";
  freelancer: { username: string; jobsCount: number; onTimeRate: number };
  stages: { title: string; amount: string; dueAt: string }[];
  total: string; // what the client pays, fee included (7-decimal string)
  fee: string;
}

// Mock mode remembers a payment until the page reloads, so the paid screen can be tested
let mockPaid = false;
const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

async function getJobLink(slug: string): Promise<JobLink> {
  if (useMocks) {
    await delay();
    return {
      jobId: "job-new",
      title: "Brand kit for Ada",
      clientName: "Ada",
      status: mockPaid ? "paid" : "awaiting_payment",
      freelancer: { username: "tunde", jobsCount: 23, onTimeRate: 96 },
      stages: [
        { title: "Logo", amount: "25.0000000", dueAt: daysFromNow(3) },
        { title: "Brand kit", amount: "40.0000000", dueAt: daysFromNow(10) },
        { title: "Social pack", amount: "55.0000000", dueAt: daysFromNow(17) },
      ],
      total: "120.0000000",
      fee: "0",
    };
  }
  return api<JobLink>(`/links/${slug}`);
}

export function useJobLink(slug: string) {
  return useQuery({ queryKey: ["link", slug], queryFn: () => getJobLink(slug), enabled: Boolean(slug) });
}

// How far along a payment is, so the screen can say what's happening
export type PayStep = "idle" | "waiting" | "confirming" | "done";

// The full Pi payment, as one promise:
// Pi's sheet opens → our backend approves it → the person confirms → our backend completes it.
// Pi may call the approval step more than once, so the backend must treat repeats as fine.
export function payForJob(link: JobLink, onStep: (step: PayStep) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    onStep("waiting");
    startPayment(
      { amount: link.total, memo: `Keppa: ${link.title}`, metadata: { jobId: link.jobId } },
      {
        onReadyForServerApproval: (paymentId) => {
          if (useMocks) return;
          api("/payments/approve", { method: "POST", body: { paymentId, jobId: link.jobId } }).catch(reject);
        },
        onReadyForServerCompletion: (paymentId, txid) => {
          onStep("confirming");
          const finish = () => {
            onStep("done");
            resolve();
          };
          if (useMocks) {
            mockPaid = true;
            setTimeout(finish, 800);
            return;
          }
          // If this fails, the money may already have moved, so the screen must not suggest paying again
          api("/payments/complete", { method: "POST", body: { paymentId, txid } }).then(finish, (err) =>
            reject(Object.assign(err, { afterSigning: true })),
          );
        },
        onCancel: () => reject(Object.assign(new Error("Payment cancelled. Nothing was taken."), { cancelled: true })),
        onError: (err) => reject(err),
      },
    ).catch(reject);
  });
}