# Status

**V1 is complete.** All milestones, M0 to M7, are built, reviewed and live at
https://anoopibrampur.github.io/first-hour/

- **Rules are frozen** at `e76f29c`. The third held-out set has been run. Any change to
  `src/lib/detector` that alters results needs a new held-out set. See `EVALUATION.md`.
- **Checker:** 92% of held-out scams flagged (goal 90%), no genuine message rated High risk.
- **Weak spot:** the rules notice only half of the people in danger. The check page asks
  about danger first, and every result shows when to call 911.
- **Front-desk sheet:** at `/front-desk`. One printed page on Letter and A4 in Chrome. Safari's engine
  measures the same height. Firefox and a real printer have not been tried.
- **Demo tour:** at `/demo`. Four stops on the real pages with a made-up story. Browser tests confirm
  that it leaves a saved plan and saved reports unchanged. No one outside the project has tried it.
- **Source check:** every Monday, GitHub looks for our 14 phone numbers on the official pages and for
  changed words. It opens an issue when a person should look. ReportFraud.ftc.gov and IdentityTheft.gov
  cannot be read this way and need checking by hand.
- **Work for people:** see `NEEDS_HUMAN.md`.
- **To resume:** read `CLAUDE.md`, `SAFETY.md` and this file, then run `npm install` and
  `npm run check`.
