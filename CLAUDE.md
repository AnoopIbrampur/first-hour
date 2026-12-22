# First Hour

Scam checker and first-hour recovery guide for older adults and senior living staff.
After a restart or compaction read, in order: this file, `docs/STATUS.md`, `docs/PLAN.md`.

## Commands

- `npm run dev` starts the dev server
- `npm run check` runs lint, typecheck, unit tests and build. It must exit 0 before a commit
- `npm run e2e` runs Playwright against the production build

## Architecture

Static Vite + React + strict TypeScript + Tailwind. Hash routing. No backend. See
`docs/PLAN.md` for the folder map and `docs/DESIGN.md` for the look.
The product name lives only in `src/config.ts`; never hard-code it in the app.

## Roles

The lead plans, writes docs and safety content, reviews and commits. `builder` writes all
application code, `tester` writes tests and data, `reviewer` reviews each milestone.
Only the lead commits.

## Git

- Work on `main`. Push after every commit or small group. Check CI after each milestone.
- One complete, working unit per commit, in the form `feat(recovery): add gift card steps`.
- No empty, whitespace or padded commits. No force-push, no rewriting pushed history.
- No co-author lines, session links or "built with" lines anywhere.
- Never change the git identity. Never commit secrets. Never touch another repository.

## Safety (full list in `docs/SAFETY.md`; it outranks features)

- Never call a message safe, legitimate or verified. Lowest result: "No warning signs found".
- Never offer a phone number or link from the suspicious message. Links are plain text.
- Every recovery step has an official source that was actually read, with a checked date.
  No source means no claim; log it in `docs/NEEDS_HUMAN.md`.
- Never promise money back. Never ask for account numbers, passwords or codes; mask them.
- Danger or threats: "Call 911" comes first.
- Calm, no blame. Ask the resident whom they trust before involving family.
- Do not call the checker "AI". No analytics, remote fonts or scripts. User text never
  leaves the browser.
- Do not tune detection rules on the held-out data.
