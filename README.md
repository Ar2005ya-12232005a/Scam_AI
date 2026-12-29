# Scam Vaccine

Scam Vaccine helps parents and older adults practise telling **real calls from scams**, in Hindi or English. Some of the contacts are genuine, so assuming everything is a scam does not work: you have to judge.

You get a message or call and decide what to do. The replay marks where you should have stopped and asks you why. A trust compass shows whether you lean towards trusting everyone, or no one.

Built for CodeSolstice 2026, theme: Trust Issues. In progress.

## Run it

Needs Node 22.12 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. It works without any keys. To add AI replies or family sharing (run the files in `supabase/`), copy `.env.example` to `.env.local` and fill it in.

## Check it

```
npm run check
npm run build
```

## How it works

| Part | Where |
|---|---|
| Shared types | `src/lib/types.ts` |
| Scenarios | `src/scenarios/` |
| Branching, scoring, next round | `src/lib/engine/` |
| Secret check, before anything is sent | `src/lib/secrets.ts` |
| AI replies | `src/lib/ai/` |
| Live caller voices | `src/lib/ai/voice.ts` and `src/components/speaker.ts` |
| Caller recordings | `public/audio/`: openings from `scripts/record-openings.py`, backups from `scripts/record-voices.py` |
| Family sharing | `src/lib/family/` |
| Screens | `src/components/` |

AI only chooses words. Plain code decides every branch and score.

**If you have been scammed, call 1930 or report at [cybercrime.gov.in](https://cybercrime.gov.in).**
