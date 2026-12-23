# Test data

This folder holds two sets of invented messages used to measure the message checker.

## `data/dev/` (development set)

`messages.json` is the set used while building and tuning the checker. Developers may read
it, run the checker against it, and change rules based on what it shows. Each entry has:

- `id`: `dev-001`, `dev-002`, and so on
- `label`: `scam` or `genuine`
- `kind`: `message` (text or email) or `call` (a description written by staff)
- `category`: a short tag such as `gift-card` or `hard-genuine-link`
- `text`: the message or call description

Categories that start with `hard-` are deliberately difficult cases: polished scams with no
typos, and genuine messages that look urgent, mention codes or money, or contain links.

## `data/heldout/` (held-out set)

A separate set that is never used for tuning. Nobody changes a rule after looking at how
the checker does on it. It is run once near the end and the result is reported as it comes
out, including bad results. Do not copy messages between the two sets.

## Limits

All text in both sets is invented. People, businesses, phone numbers (555-01XX), and web
addresses are made up; links use reserved or obviously invented domains. Scores on these
sets show how the checker behaves on these examples. They do not measure accuracy on real
scams, which change constantly and are written by people trying to avoid detection.

`heldout-2/` was written on December 22, 2026, after the first held-out run and before the rule
fixes that followed the final review. Its writer had not seen the rules, the other sets or the
review. It is run once, like the first.

`heldout-3/` was written on December 22, 2026, before the rule changes that close the gaps listed
in `docs/EVALUATION.md`. Its writer had not seen the rules or the other sets. It adds
`danger.json`: people at risk (`danger`) and harmless lookalikes (`ordinary`), to test whether
the next step says to call 911 when it should. It is run once, like the others.
