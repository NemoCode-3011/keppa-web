// Product rules in one place. Change them here and every screen follows.
// The backend checks all of these again, so these are only here to help people.

const onTestnet = import.meta.env.VITE_PI_NETWORK !== "mainnet";

// Small enough for a first "let's try each other" job, big enough to be real work.
// Lower on Testnet so testers and judges can try it without lots of Test-Pi.
export const MIN_JOB_PI = onTestnet ? 50 : 500;

// Stops silly stages like 0.5 Pi. An assumption until we see real jobs.
export const MIN_STAGE_PI = onTestnet ? 5 : 50;

export const MAX_STAGES = 5;
export const RELEASE_AFTER_DAYS = 3; // money auto-releases this long after delivery
export const REVIEW_AFTER_DAYS = 7; // a paused payment nobody has sorted out goes to Keppa to review

// Keppa's fee, paid by the client on top of each part, so the freelancer
// gets the full amount. The backend decides the real fee, so this is only for showing it.
export const FEE_PERCENT = 5;