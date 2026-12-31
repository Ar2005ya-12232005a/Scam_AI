# Scam Vaccine

**Practise telling real calls from scams, in Hindi or English, before a real one comes.**

[Open the app](https://scam-vaccine.vercel.app) · [Who did what, and the AI tools used](CONTRIBUTIONS.md)

Scam Vaccine is for parents and older adults, and for the children who worry about them. You get a practice call or message and answer it in your own words. Some contacts are scams and some are genuine, and the app does not say which until you have decided. Treating everything as a scam does not work: you have to judge.

Built by Team codeHack for CodeSolstice 2026. Theme: **Trust Issues**.

| Home | Practice call | Replay |
|---|---|---|
| ![Home page](docs/screenshots/home.png) | ![A practice call](docs/screenshots/call.png) | ![The replay marks where to stop](docs/screenshots/replay.png) |

## What it does

- **Practice calls and chats.** 11 stories, each in Hindi and English: 8 scams and 3 genuine contacts, as 6 calls and 5 chats.
- **A replay that asks why.** It marks the first message where you should have stopped, then asks a question before explaining.
- **A trust compass.** It shows whether you lean towards trusting everyone, or no one.
- **Practice that adapts.** The next round uses the trick you miss most, and a genuine contact turns up regularly.
- **Family reports.** A child sends a practice link. If the parent agrees, the child sees results, never conversations. The parent can stop at any time.
- **Help for real life.** Check a suspicious call or message, practise on three short messages a day, talk a friend out of a scam, or see what to do if you have been cheated.

## How it works

**AI only chooses words. Plain code decides every branch and score.**

```mermaid
flowchart LR
  A[You speak or type] --> B[Secret check]
  B --> C[Gemini: what did they mean, and what would the caller say?]
  C --> D[Safety check on the caller's line]
  D --> E[Our rules choose the next step]
  E --> F[Cartesia speaks the line]
  E --> G[Our rules score the round]
```

1. **Secret check:** typed replies are checked on the phone for things that look like an OTP, PIN or card number, and stopped before they are sent. Spoken replies are turned into text by a speech service first, then checked.
2. **Safety check:** a line from the AI is dropped if it has a link, a long number, a real company's name or the wrong script.
3. **Always a fallback:** without Gemini, simple rules and the written script keep the round going. Without Cartesia, calls use recordings made in advance.

| Part | Where |
|---|---|
| Shared types | `src/lib/types.ts` |
| Stories | `src/scenarios/` |
| Branching, scoring, next round | `src/lib/engine/` |
| Secret check | `src/lib/secrets.ts` |
| AI replies and safety check | `src/lib/ai/` |
| Live caller voices | `src/lib/ai/voice.ts`, `src/components/speaker.ts` |
| Recordings | `public/audio/`, made by `scripts/` |
| Family sharing | `src/lib/family/`, `supabase/` |
| Screens | `src/components/` |

**Built with:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Google Gemini, Cartesia, Supabase, Zod, Vitest and Vercel.

## Run it

Needs Node 22.12 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. It works without any keys. To turn on the optional parts, create `.env.local`:

| Setting | Turns on |
|---|---|
| `GEMINI_API_KEY` | AI replies |
| `CARTESIA_API_KEY` | Live voices, and turning speech into text |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Family sharing. Allow anonymous sign-ins in Supabase, then run `supabase/schema.sql` and `supabase/invites.sql` |

## Check it

```
npm run check
npm run build
```

`npm run check` runs lint, type checks and 311 automated tests. All of them, and the build, also run on every pull request.

## Privacy and limits

- We do not store voices or conversations. Cartesia and Google process them under their own rules.
- Results stay on the phone unless the parent agrees to share them.
- Banks, callers and numbers in the stories are made up.
- This is practice and general advice. It cannot promise that a call or message is safe.

**If you have been scammed, call 1930 or report it at [cybercrime.gov.in](https://cybercrime.gov.in).**
