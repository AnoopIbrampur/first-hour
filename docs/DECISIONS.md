# Decisions

Newest at the bottom. Two or three lines each.

**D1. Separate folder and repository.** The build session started inside an unrelated
project, so First Hour lives in its own folder and its own GitHub repository,
`first-hour`. No other repository was touched.

**D2. Public repository.** GitHub Pages on a free account serves only from public
repositories, and the brief requires Pages. Nothing private goes in the repo.

**D3. Hash routing.** Pages has no server-side fallback, so URLs look like `/#/recover`.
They survive a refresh with no 404 workaround. In-page anchors must move focus with
script, because the hash belongs to the router.

**D4. TypeScript 6, not 7.** `typescript-eslint` supports TypeScript below 6.1 today.
Linting matters more here than the newest compiler.

**D5. One config file.** `src/config.ts` holds the product name, contact address and
demo wording. The HTML title is filled from it at build time.

**D6. The deployed base path comes from the repository name** through the Pages workflow
(`BASE_PATH`). Local builds use `/`.

**D7. One bank call, not five.** Several events lead to the same call, so `call-bank` is
one step whose points grow with what happened. Duplicates cannot appear by design.

**D8. After remote access: change key passwords now from another device, then scan.** IC3
says to contact the bank and change passwords right away. The FTC says to scan the
device first. Using a different device satisfies both. "Different device" is our reading, not
a quote. With no other device, passwords wait until after the scan.

**D9. Only a few gift card phone numbers are listed,** copied from the FTC page, with a
link to the full FTC list. The number on the card itself always comes first.

**D10. ESLint 9, not 10.** The accessibility lint plugin supports ESLint up to 9.

**D11. "Not sure" is an answer of its own.** It leads to a bank call, a scan and account
checks. Only "None of these" means nothing was shared. The bank call also appears for a
shared password and for payment apps, because either can reach a bank account.

**D12. Masking hides receiving account numbers too.** IC3 asks for them, but the tool cannot
tell a scammer's account from the resident's. The page says to type it into the official form.

**D13. The site publishes only after CI passes.** Before this, a push that broke a safety
test would still have gone live. Publishing takes a few minutes longer as a result.

**D14. The check page does not mask text before checking it.** It neither saves nor exports
the text, and masking would change the exact words it quotes. Masking applies to saved
incidents, reports, print and CSV.

**D15. Every check result shows the 911 line.** Rules will always miss some threats, so the
line cannot depend on the rules finding one.

**D16. "Be careful" is a wide net.** Rules that matched exact phrases caught every scam they
were written against and about half of new ones. "Be careful" now needs only an outsider
asking for something of value. "High risk" still needs a clear combination.

**D17. A bare nine-digit number after "case" or "reference" is not masked.** It is more likely
a report number than a Social Security number, and staff need report numbers. Numbers
written in Social Security shape, and valid card numbers, are always masked.

**D18. Monthly totals leave out sample reports once real ones exist.** The page says how many
were left out.

**D19. The script limit per page is 145 kB compressed, up from 120.** The warning-sign rules
grew twice. The check page is the only one near the limit. All others are far below it.

**D20. The checker recognises things that already happened.** People will describe a loss on
the check page. "I gave the man my code" is rated high and points to the recovery steps.

**D21. Danger is handled by a fixed line, not by more rules.** Three rounds of rules did not carry
over to new wording. Every result shows when to call 911, and "No warning signs found" says the
tool cannot tell whether someone is in danger.

**D22. The check page first asks "Is anyone in danger right now?"** Asking does not depend on how
someone words a message, so it covers what the rules miss. "No" is one tap. "Yes" and "I am not
sure" show 911 first, and the result repeats it whatever the rules find. It asks again for each new
check. The answer is not saved.

**D23. The front-desk sheet is one paper page with blanks for a pen.** Contacts are not typed on the
site, so there is nothing to store and nothing personal on screen. Each line repeats a recovery step
and names it in the code, and phone numbers are read from that step, so the sheet cannot drift from
its sources. The QR code always opens the live site (`siteUrl` in `src/config.ts`), even when the
sheet is printed from a test copy. If the site moves, change `siteUrl` and print the sheet again.

**D24. The demo is a tour of the real pages, not a copy of them.** Each stop at `/demo` opens the
working page with a made-up example, so the demo cannot drift from the product. It runs in memory: it
never reads or writes the saved plan or the staff records, and a browser test compares both before and
after the whole tour. Every stop, printout and copied plan says it is an example. The front-desk sheet
is the exception: it holds no story, so a copy printed from the tour is a real one.

**D25. The printed plan keeps two spare lines, and four warnings always print.** GitHub's Linux
machines wrapped one line differently and pushed the tour's example onto a second page. Real plans had
the same thin margin. The paper plan now aims for 55 lines, so most lose one general tip, which stays on
screen. Tips marked `alwaysPrint` in `src/content/recovery/steps.ts` are never left off: use the number
on the card, not one from the message or an ad, and do not hand anything to a person who comes to
collect it. Of 173 plans with one to three problems, 165 now leave two lines or more on Letter (28
before). Two still need a second page, because the steps that must print do not fit on one.

**D26. A weekly check watches the official pages, and a person decides.** `npm run sources` visits every
source page and official website, looks for each phone number we print, and compares the words with the
last time a person accepted them. It keeps short fingerprints in `data/source-pages.json`, not page text.
When something changes it opens one GitHub issue. It never edits a step or a number, because a changed
page needs reading. It names itself honestly and does not work around sites that refuse automatic
visits. ReportFraud.ftc.gov and IdentityTheft.gov build their pages in the browser, so a person has to
check those two.
