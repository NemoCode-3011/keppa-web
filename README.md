# Keppa

**Freelance work, safe with Keppa.** Find work or hire on Pi. Agree the price, scope and milestones. Keppa holds the payment for each milestone until it's approved or settled.

Built for the Pi Network **Pi Next** hackathon.

## The problem

Freelancers and clients on Pi have the same worry from opposite sides. The freelancer doesn't want to do the work and then hear "I'll pay you next week". The client doesn't want to pay up front and then hear nothing. Most deals end up on trust between strangers, and there's no shared record of who has actually delivered and who has actually paid.

## How Keppa works

1. **A client posts a job.** Freelancers browse the board, or the client finds people and invites them to apply.
2. **A freelancer sends a proposal**, by project or by milestone. Each milestone says what the client gets for it.
3. **The client sends an offer.** Either side can counter as many times as they need. Every version is kept, and only the latest one can be accepted.
4. **The client funds one milestone at a time** with Pi. Keppa holds it. The freelancer only starts once the money is in.
5. **The freelancer sends the work**, with a link to it. The client has 3 days to approve it, ask for changes or raise a dispute. With no reply in 3 days, the freelancer is paid automatically.
6. **Asking for changes stops the timer.** The fixed version starts a new 3 days. A dispute gives both sides 7 days to sort it out, then Keppa reviews it. Refunds are never automatic.
7. **Every finished job builds the freelancer's Work Passport**: paid jobs, on-time rate, short client reviews and work samples. Anyone can see it through a shared link, without amounts.

Keppa's fee is 5%, shown as its own line. The client pays it on top of the agreed amount, so the freelancer gets the full price. (Who pays the fee is a working assumption for the hackathon.)

## What's demo and what's real

This repo is the frontend. It runs fully on **demo data** so judges can try every flow without a Pi wallet or a backend.

| Part | In this build |
| --- | --- |
| Every screen and flow (post, propose, offer, counter, fund, deliver, changes, dispute, refund, review, invites, notifications, passport, samples) | Real and working, on demo data |
| Two separate accounts (`@ada` the client, `@tunde` the freelancer) in two tabs, sharing one demo store | Real, saved in your browser |
| The money rules: fee maths, whose turn it is on an offer, who can press which button | Real code, covered by tests |
| Pi payments | **Demo.** No Pi moves. Pages show "DEMO · no real Pi" |
| "Pi account verified" badges, stamps and "Finished Keppa job" samples | **Demo.** They are labelled as demo and are not checked against Pi |
| The Go backend and the real Pi payment flow | In progress in the [backend repo](https://github.com/Davethompson01/keppa). The frontend already has the Pi SDK calls and the API layer for it |

A "✓ Paid on Keppa" badge only ever appears when the backend has checked the Pi payment, so the demo never shows one.

## Run it

You need Node.js 20.19 or newer.

```bash
git clone https://github.com/NemoCode-3011/keppa-web.git
cd keppa-web
npm install
cp .env.example .env        # on Windows: copy .env.example .env
npm run dev
```

Open http://localhost:5173. Demo mode is on by default (`VITE_USE_MOCKS=true`).

**Try it as two people:**

1. In the first tab, tap **Sign in with Pi** and pick **@ada** (client).
2. Open a second tab at the same address, sign in and pick **@tunde** (freelancer).
3. Each tab stays signed in as its own account, and changes in one tab show up in the other.
4. To start over, open the avatar menu and tap **Reset the demo**.

A good first run: as Tunde, open Ada's offer on Home and send a counter-offer. As Ada, accept it, fund milestone 1, then follow the contract through.

You can also pick **Start as a new account** to go through sign-up as a brand-new freelancer or client.

### Settings

| Variable | What it does |
| --- | --- |
| `VITE_USE_MOCKS` | `true` runs on demo data with no backend |
| `VITE_PI_SANDBOX` | `true` uses Pi's sandbox while developing |
| `VITE_PI_NETWORK` | `testnet` or `mainnet` |
| `VITE_APP_URL` | The public address, used in share links |
| `VITE_PRETEND_NO_PI` | `true` shows what people outside the Pi Browser see |

Nothing secret goes in these. The Pi API key and the app wallet's seed only ever live on the backend.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Starts the app at localhost:5173 |
| `npm test` | Runs the tests once: fees, the demo store, offer turns and the contract flow |
| `npm run lint` | Checks the code style |
| `npm run build` | Type-checks and builds for production |

## Tech stack

- **React 19** and **TypeScript**, built with **Vite**
- **Tailwind CSS 4** for styling, one type family (Archivo)
- **React Router** for pages, **TanStack Query** for data
- **React Hook Form** and **Zod** for forms
- **Pi SDK** (`Pi.init`, `Pi.authenticate`, `Pi.createPayment`) behind one small wrapper in `src/lib/pi.ts`
- **Vitest** for tests
- Backend (separate repo): **Go** with chi and PostgreSQL

Pi amounts are handled as 7-decimal strings and rounded to whole hundredths of a Pi, never with floating-point maths.

## Where things are

```
src/
  pages/        one file per screen
  components/   pieces used by the screens (job, offer, passport, welcome…)
  api/          every call to the backend, plus the demo store in api/mock/db.ts
  lib/          fees, Pi SDK wrapper, links, formatting, the app's rules
  types/        shared types
```

Every API call has a demo version and a real version side by side, so connecting the backend changes the API layer, not the screens.

## Team

- **Temilade Adeniyi**: product, design and frontend ([GitHub](https://github.com/NemoCode-3011), [LinkedIn](https://www.linkedin.com/in/temilade-adeniyi-vivian))
- **Dave** ([@Davethompson01](https://github.com/Davethompson01)): backend and Pi payments