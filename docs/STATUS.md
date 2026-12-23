# Status

**V1 is complete.** All milestones, M0 to M7, are built, reviewed and live at
https://anoopibrampur.github.io/first-hour/

- **Rules are frozen** at `d424710`. The second held-out set has been run. Any change to
  `src/lib/detector` that alters results needs a new held-out set. See `EVALUATION.md`.
- **Missed target:** the checker flagged 85% of held-out scams. The goal was 90%.
- **Work for people:** see `NEEDS_HUMAN.md`.
- **To resume:** read `CLAUDE.md`, `SAFETY.md` and this file, then run `npm install` and
  `npm run check`.
