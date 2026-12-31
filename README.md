# Scam Vaccine

A web app that lets parents and older adults practise telling **real calls and messages from scams**, in Hindi or English.

**Live demo:** https://scam-vaccine.vercel.app  
**Event:** CodeSolstice 2026 (Theme: Trust Issues)  
**Team:** Team codeHack ([contributions breakdown](CONTRIBUTIONS.md))

---

## Why we built it

- Online scams in India (digital arrest, fake KYC, card alerts, urgent transfers) push people to act fast out of fear.
- Telling parents to "ignore every unknown call" does not work either — genuine bank alerts and family calls still need a response.
- This app mixes **real and scam** calls/chats without revealing which is which until after the user decides.

---

## My role (Arya Sankar Ram TS)

- Built the **Gemini reply handler** (`src/lib/ai/index.ts`) that classifies free-text user replies and rewords the caller's next line.
- Built the **AI output safety check** (`src/lib/ai/safety.ts`) to block links, emails, UPI IDs, long numbers (English/Hindi digits), real bank names, and wrong scripts.
- Added **per-visitor rate limiting** (`src/lib/ai/limits.ts`) and strict timeouts so failures fall back cleanly to scripted replies.
- Wrote **unit tests** covering AI parsing, safety filters, and rate limits (`tests/ai.test.ts`).
- Built the **initial voice generation script** for pre-recorded call audio.

---

## Key features

- **11 bilingual scenarios** (Hindi & English): 8 scams and 3 genuine contacts (6 calls, 5 chats).
- **4 scenario families:** Digital Arrest, Bank KYC, Card Alerts, and Urgent Transfers / Relatives.
- **Voice or text:** Speak, type, or tap replies. Live caller voices and speech-to-text run via Cartesia, with bundled MP3 backups.
- **Replay & Q&A:** Marks the first warning step the user moved past, asks why, and lets a talking helper explain the round.
- **Trust Compass:** Shows whether the user trusts too easily, trusts no one, or has calibrated judgement.
- **Adaptive practice:** Targets the scam tactic the user misses most while regularly mixing in genuine contacts.
- **Family sharing (opt-in):** A child sends a private practice link. Results (never audio or chat logs) are shared only if the parent agrees, and sharing can be stopped anytime.
- **Everyday tools:**
  - `/today` — 3 quick practice messages per day
  - `/check` — check a real suspicious call or message
  - `/friend` — practise talking a friend out of a scam
  - `/help` — steps to take if cheated (one-tap call to `1930`)

---

## Screenshots

| Home | Practice Call | Replay |
|---|---|---|
| ![Home page](docs/screenshots/home.png) | ![A practice call](docs/screenshots/call.png) | ![The replay marks where to stop](docs/screenshots/replay.png) |

| Daily Check | Check a Message | Save a Friend |
|---|---|---|
| ![Daily 3-message practice](docs/screenshots/today.png) | ![Scam check helper](docs/screenshots/check.png) | ![Save a friend](docs/screenshots/friend.png) |

---

## How it works

**Plain code decides every branch and score. AI only handles wording.**

```mermaid
flowchart LR
  A[Speak / type / tap] --> B[Secret check]
  B --> C[Gemini: classify & reword]
  C --> D[Safety filter]
  D --> E[Rule engine: next step & score]
  E --> F[Cartesia voice / MP3 backup]
```

- **Secret check (`src/lib/secrets.ts`):** Stops OTP, PIN, or card-like numbers on the phone before typed text is sent.
- **Safety filter (`src/lib/ai/safety.ts`):** Drops any AI line with links, domains, emails, UPI IDs, 4+ digits, real company names, or wrong script.
- **No-key fallback:** Without Gemini or Cartesia keys, rule-based matching and bundled MP3 files keep the app working.

---

## Tech stack

- **Frontend:** Next.js 16, React 19, TypeScript 5, Tailwind CSS 4
- **AI:** Google Gemini (`@google/genai`, `gemini-3.1-flash-lite` with `gemini-3.5-flash-lite` fallback)
- **Voice:** Cartesia TTS & STT (`ink-whisper`) + pre-recorded MP3 fallbacks
- **Backend & DB:** Next.js API routes, Zod 4, Supabase (anonymous auth + Row-Level Security)
- **Testing & CI:** Vitest 5, PGlite (local Postgres policy tests), ESLint, GitHub Actions
- **Hosting:** Vercel

---

## Testing

- **311 automated tests** passing (`npm run check` runs ESLint, TypeScript, and Vitest; CI also runs `npm run build` on every PR).
- **Android testing (29–30 Dec 2026):** Full flow tested on Chrome over 4G/5G — Hindi/English toggle, voice playback, Save a Friend, debrief audio, family link, and report view. No bugs found.
- **Parent testing:** Tried with **5+ parents** (tap replies, no names collected). Most started by assuming every call was a scam, then learned to separate genuine contacts from scams.
- Full notes: [docs/testing.md](docs/testing.md).

---

## Run locally

Requires Node.js **22.12+**. Works with **no API keys**.

```bash
git clone https://github.com/Ar2005ya-12232005a/Scam_AI.git
cd Scam_AI
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional `.env.local` keys

- `GEMINI_API_KEY` — enables AI reply classification, dynamic lines, debriefs, and Q&A
- `GEMINI_MODEL` — overrides the default Gemini model
- `CARTESIA_API_KEY` — enables live caller voices and speech-to-text
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — enables family sharing (turn on anonymous sign-ins, then run `supabase/schema.sql` and `supabase/invites.sql`)

### Checks

```bash
npm run check
npm run build
```

---

## Folder structure

- `src/app/` — pages (`/`, `/today`, `/check`, `/friend`, `/family`, `/help`, `/privacy`) and API routes
- `src/components/` — UI screens, chat/call views, audio & recorder helpers
- `src/lib/ai/` — Gemini handler, safety check, rate limiter, voice & STT
- `src/lib/engine/` — branching, scoring, and adaptive scenario picker
- `src/lib/family/` & `supabase/` — consent-based sharing and SQL access rules
- `src/scenarios/` — 11 Hindi/English scenarios
- `public/audio/` — fallback MP3 recordings
- `tests/` — Vitest unit and database policy tests

---

## Privacy & notes

- We do not store voice recordings or chat transcripts.
- Results stay on the device unless the parent explicitly opts in to share summaries.
- All banks, numbers, and names in scenarios are fictional.
- This is practice only — it cannot guarantee whether a real call or message is safe.

**If you have been scammed in India, call `1930` or report at [cybercrime.gov.in](https://cybercrime.gov.in).**
