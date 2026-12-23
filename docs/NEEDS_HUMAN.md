# Needs a human

Nothing blocks the demo. The items below matter before real use.

## Worth knowing

- The repository is public because free GitHub Pages requires it. To make it private:
  GitHub > `first-hour` > Settings > General > Danger Zone > Change visibility. On a free
  account that also takes the live site down.

## Claims left out because no official page could be read for them

- **"Disconnect the computer from the internet" after remote access.** Common advice, but
  none of the official pages read says it. The plan says instead not to bank on the
  device and to shut down a locked screen, which IC3 supports. If you find an FTC, FBI or
  CISA page that says it, add it to `src/content/recovery/steps.ts`.
- **The FBI's own tech support scam page** (fbi.gov) showed a bot check, so it was not used.
  IC3 pages, also run by the FBI, cover the same ground.
- **Adult Protective Services and state reporting duties for staff.** Senior living staff
  may have legal duties to report financial exploitation. These vary by state and are
  outside the approved sources. **Ask a lawyer or the community's compliance lead before
  a pilot.**

## Before a pilot

- **Have a care lead review the danger question.** The check page asks "Is anyone in danger right
  now?" and shows a fixed 911 line on every result. The wording has not been tried with residents
  or staff. The rules alone notice only about half of the people in danger, so do not say in a demo
  that the checker catches them.
- **Reprint the front-desk sheet when anything changes.** Paper does not update itself. The sheet shows
  the date its sources were last checked. If a phone number, a step or the site address changes, every
  printed copy has to be replaced.
- Have someone reread each source page and update `checkedOn` in
  `src/content/recovery/sources.ts`. Phone numbers and pages change.

## When the weekly source check opens an issue

Every Monday, GitHub visits the official pages and opens an issue if a phone number is missing or a page
changed. It cannot tell whether our wording is still right, so read the page yourself.

1. Open the page named in the issue and compare it with our step.
2. If something is wrong, correct it in `src/content/recovery/` and reprint the front-desk sheet.
3. Update `checkedOn` for the pages you reread.
4. Run `npm run sources:accept`, then commit `data/source-pages.json`. The issue closes at the next run.

Two things it cannot do:

- **Read ReportFraud.ftc.gov or IdentityTheft.gov.** Open those two yourself every three months.
- **Keep running in a quiet project.** GitHub pauses scheduled checks in a public repository after 60
  days without activity. To restart it: GitHub > `first-hour` > Actions > Source check > Enable workflow.

## Complete the open source notices before a commercial release

The screenshot reader contains Leptonica, libpng, libjpeg, libtiff and zlib. Its package does
not include their notice texts, and the English language data package names MIT without a
licence file. Both gaps are stated in `public/licenses.txt`. Before selling the product:

1. Copy each notice from that project's official repository into `public/licenses/`.
2. Have whoever handles your legal work confirm the list.

## Decide what the site should say to someone who may hurt themselves

Losing savings to a scam can put a person at risk. The allowed sources for this project do not
include a crisis service, so the site only says to call 911 and stay with someone they trust.
Before a pilot, ask a clinician or your community's care lead what to show, which crisis line to
list, and read that service's own page before adding its number.

## Try it with real people and a real screen reader

Automated accessibility checks pass. No one has yet used the site with VoiceOver, NVDA or
TalkBack, and no older adult or staff member has tried it. Do both before a pilot.
