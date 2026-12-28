// Pretend the network takes a moment, so loading states get tested too.
// The demo data itself lives in api/mock/db.ts.
export const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));
