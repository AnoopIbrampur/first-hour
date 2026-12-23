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

- Have someone reread each source page and update `checkedOn` in
  `src/content/recovery/sources.ts`. Phone numbers and pages change.

## Complete the open source notices before a commercial release

The screenshot reader contains Leptonica, libpng, libjpeg, libtiff and zlib. Its package does
not include their notice texts, and the English language data package names MIT without a
licence file. Both gaps are stated in `public/licenses.txt`. Before selling the product:

1. Copy each notice from that project's official repository into `public/licenses/`.
2. Have whoever handles your legal work confirm the list.
