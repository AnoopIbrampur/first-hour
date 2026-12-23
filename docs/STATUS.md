# Status

**V1 is complete.** All milestones, M0 to M7, are built, reviewed and live at
https://anoopibrampur.github.io/first-hour/

- **Rules are frozen** at `e76f29c`. The third held-out set has been run. Any change to
  `src/lib/detector` that alters results needs a new held-out set. See `EVALUATION.md`.
- **Checker:** 92% of held-out scams flagged (goal 90%), no genuine message rated High risk.
- **Weak spot:** the rules notice only half of the people in danger. A fixed 911 line covers this.
- **Work for people:** see `NEEDS_HUMAN.md`.
- **To resume:** read `CLAUDE.md`, `SAFETY.md` and this file, then run `npm install` and
  `npm run check`.
