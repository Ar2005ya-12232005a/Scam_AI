# Testing Notes

Live app tested: https://scam-vaccine.vercel.app/?lang=en

## What was tested (29–30 Dec 2026)

- **Android (Chrome on 4G/5G mobile data):** Verified home screen and Hindi/English toggle (`HomePage.jpeg`), practice message flow with read-aloud (`PraticejConditions.jpeg`), "Save a friend" mode (`Saveafriend.jpeg`), Hindi scam and genuine (`card-genuine`) debrief screens with audio/voice follow-up (`SeeingResult.jpeg`, `SeeingResult1.jpeg`), and parent practice link creation + family report after 3 completed rounds (`GeneratingLink.jpeg`, `Copyingandsendinglink.jpeg`, `ReportChecking.jpeg`).
- **Automated suite:** `npm run check` (ESLint, TypeScript, Vitest) and `npm run build`.

- **iPhone (mobile data):** Not tested on iPhone.
- **Parent sessions (5+ parents, tap replies, no names):** Parents mostly hesitated at first, thinking every call was a scam. Eventually they started enjoying it and were able to differentiate between the real ones and the scams.
- **Bugs filed (GitHub issues):** No bugs, every feature working as expected.
