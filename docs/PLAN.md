# Plan

First Hour helps an older adult, a family member, or senior living staff **check** a
suspicious message and **recover** in the first hour after something went wrong.
Recovery is the reason the product exists: when effort must be chosen, it goes there.

Primary user: a senior living staff member sitting next to a worried resident, with a
phone or tablet, little time, and no security training.

V1 exists to show 10 senior living managers a working demo and learn whether they would
pay for a pilot.

## Architecture

Static Vite + React + TypeScript site. No backend, accounts, tracking or remote scripts.

| Path | What it holds |
|---|---|
| `src/config.ts` | Product name, contact, demo wording |
| `src/content/recovery/` | Sourced recovery steps, sources, call scripts (lead-owned) |
| `src/lib/recovery/` | Pure plan logic: answers in, ordered steps out; report draft |
| `src/lib/detector/` | `Detector` interface and the rules engine |
| `src/lib/privacy/` | Masking of likely card, account and Social Security numbers |
| `src/lib/ocr/` | In-browser screenshot reading |
| `src/lib/incidents/` | `IncidentStore` interface, browser-local store, patterns, CSV |
| `src/components/`, `src/pages/` | Interface |
| `e2e/` | Playwright and axe |
| `data/` | Invented development and held-out messages |

## Milestones

Each one is finished before the next starts.

- **M0 Setup:** docs, agents, scaffold, lint, types, unit and end-to-end tests, CI.
- **M1 Research and content:** read official sources, write steps, schema test.
- **M2 Recovery flow:** plan logic, questions, plan page, scripts, report draft, print.
- **M3 Checker:** rules engine, development data, result page, link analysis.
- **M4 Screenshots:** in-browser text reading, review step, errors.
- **M5 Staff view:** incidents, patterns, summary, export, deletion, sample data.
- **M6 Hardening:** communities page, axe, held-out evaluation, review, performance.
- **M7 Ship:** Pages, README, status report, demo script.

If time runs short, protect: M0, M1, M2, M3, M7, M5, M6, M4.

Loop: brief, build, test, `npm run check` and Playwright, look at 375px and 1280px,
review, fix, update status, commit, push, check CI.
