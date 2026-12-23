# First Hour

What to do in the first hour after a scam, for older adults, their families and senior living
staff.

**Try it: https://anoopibrampur.github.io/first-hour/**

**Just looking?** [Take the tour](https://anoopibrampur.github.io/first-hour/#/demo). It walks through
each part with a made-up example, and nothing you do in it is saved.

This is an early demo. It gives general information, not legal or financial advice.

![A first-hour plan with numbered steps under the heading Right now](docs/images/plan.png)

## What it does

**Something already happened.** Answer up to five questions and get steps in order: right now,
within the hour, today, this week. Each step shows its official source (FTC, IdentityTheft.gov,
FBI IC3, CFPB, SSA) and the date it was checked. There are call scripts, a report draft to copy
into the official forms, and a large-type page to print.

**Check something suspicious.** It asks first whether anyone is in danger. Then paste a message,
describe a call, or add a screenshot. It shows a risk level, one next step, and the exact words
that raised it. It never says a message is safe.

| Check a message | Staff view, with sample data |
| --- | --- |
| ![A message rated High risk, with reasons](docs/images/check.png) | ![A list of sample incidents with a notice about three similar reports](docs/images/staff.png) |

**Staff view.** A simple incident list that points out similar reports within a week, with a
monthly summary to print or download.

**Front-desk sheet.** [One page to print](https://anoopibrampur.github.io/first-hour/#/front-desk)
and keep at the desk: the first steps, a code that opens the plan on a phone, and blanks for the
community's own contacts.

## Privacy

Everything runs in the browser. There is no server, account, analytics or tracking. What you
type or add is not sent anywhere. Staff records stay in one browser, and the demo should not
hold real resident records.

## Limits

- The checker uses written rules and **misses some scams**. In a one-time test on 120 invented
  messages it flagged 55 of 60 scams (92%) and rated no genuine message High risk. Two earlier
  versions scored 87% and 85%. This says little about real messages.
- **It is poor at noticing danger.** It pointed to 911 for only 15 of 30 invented people at risk. So
  every result shows a fixed line about when to call 911. See [the evaluation](docs/EVALUATION.md).
- English only, and written for the United States.
- It has not been tested with older adults, or with a screen reader by a person who uses one.
- State rules on reporting financial abuse are not covered.

## Run it

Needs Node 22.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run check` | Lint, types, unit tests and build |
| `npm run e2e` | Browser tests, including accessibility (first: `npx playwright install chromium`) |
| `npm run evaluate -- dev` | Scores the checker on the development messages |
| `npm run sources` | Visits the official pages and looks for phone numbers or words that changed |
| `npm run sources:accept` | Records the pages as they are now, after a person has reread them |

## Where things are

| Path | Contents |
| --- | --- |
| `src/content/recovery` | Recovery steps, scripts and sources |
| `src/content/frontDesk.ts` | The front-desk sheet, built from the recovery steps |
| `src/content/demo.ts` | The story and examples for the tour |
| `src/lib/recovery` | Turns answers into an ordered plan |
| `src/lib/detector` | Warning-sign rules, behind a `Detector` interface |
| `src/lib/incidents` | Browser storage for staff records, behind an `IncidentStore` interface |
| `src/lib/privacy` | Hides card, Social Security and account numbers, codes and passwords |
| `scripts/sources` | The weekly check of official pages and phone numbers |
| `docs/SAFETY.md` | The rules that outrank every feature |
| `docs/DECISIONS.md` | Choices made, and why |
| `docs/NEEDS_HUMAN.md` | What a person still has to do |
| `docs/DEMO.md` | A five-minute demo script |

Third-party parts and their licenses are listed in
[`public/licenses.txt`](public/licenses.txt).
