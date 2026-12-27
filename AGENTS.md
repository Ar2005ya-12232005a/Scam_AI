<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Scam Vaccine: rules for AI agents

An app where parents practise telling real calls from scams, in Hindi or English. Four people build it in parallel, each on their own part. If your user has not told you which part is theirs, ask, and work only on that one.

- **AI chooses words; plain code decides branches and scores.** The app must work with no API keys.
- Change only the files that belong to your user's part. If you need something else changed, stop and tell your user whom to ask.
- `src/lib/types.ts` is the shared contract. Do not change it, or the names and signatures of functions other people call.
- A comment marked `PLACEHOLDER` means that part is not built yet. Delete the comment when you replace the code. The team uses it to see what is finished.
- Do not add packages. Everything needed is installed.
- Never commit keys. They go in `.env.local`.
- Never tell the user whether a contact is real before the replay.
- Fictional names only: no real banks, phone numbers, links or account numbers in scenarios. Say 1930 and cybercrime.gov.in only in help text.
- Before every PR: `npm run check` and `npm run build`.
- Your user must try the result and be able to explain it before you open a PR. Fill in the PR template honestly, including the AI tools used.
