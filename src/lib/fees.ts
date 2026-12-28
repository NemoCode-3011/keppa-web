// Keppa's fee, in one place. Every screen and the mock data get it from here,
// so two parts of the app can never show different numbers.
//
// The 5% is confirmed. WHO pays it is still a working assumption, not final policy:
// for now the client pays it on top, so the freelancer gets the full agreed amount.
// If that changes (say, taken from the freelancer's side), change clientPays() and
// freelancerGets() here and nothing else.

export const FEE_PERCENT = 5;

// Whole hundredths of a Pi, so 300 + 5% is exactly 315, never 314.99999
const toCents = (pi: string | number) => Math.round(Number(pi) * 100);
const fromCents = (cents: number) => (cents / 100).toFixed(7);

// The fee on an amount of work
export function feeOn(amount: string | number): string {
  return fromCents(Math.round((toCents(amount) * FEE_PERCENT) / 100));
}

// What the client pays to fund an amount of work (current assumption: work + fee)
export function clientPays(amount: string | number): string {
  return fromCents(toCents(amount) + toCents(feeOn(amount)));
}

// What the freelancer receives for an amount of work (current assumption: all of it)
export function freelancerGets(amount: string | number): string {
  return fromCents(toCents(amount));
}
