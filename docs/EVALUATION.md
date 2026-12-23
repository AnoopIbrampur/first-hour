# How well does the checker work?

**Every message used here is invented. These numbers do not measure accuracy on real
messages.** No accuracy figure appears on the website.

## Held-out result

Run once, on December 22, 2026, against commit `8e8f8e7`. The set was written and committed
(`4ec0d50`) before any rule existed, and neither the lead nor the rule builder opened it.
Its SHA-256 is `e3498c2230f662318b7563c2b6920c1086b20da9c80432f49fed145d32aed37e`.

| 76 messages | High risk | Be careful | No warning signs found |
| --- | --- | --- | --- |
| 39 scams | 17 | 17 | 5 |
| 37 genuine | 2 | 3 | 32 |

| Target | Result | Met? |
| --- | --- | --- |
| At least 90% of scams rated Be careful or High risk | 34 of 39 (87%) | **No** |
| At most 10% of genuine messages rated High risk | 2 of 37 (5%) | Yes |

The set is small. By chance alone, the true rates for messages like these could be anywhere
from about 73% to 94% for scams, and 2% to 18% for genuine messages (95% intervals).

**Missed scams:** one each of romance, subscription, wrong number, utility and sweepstakes.

**Genuine messages rated High risk:** a utility bill and a one-time code. Both are common in
real life, so these matter more than two misses out of 37 suggests.

The rules were not changed after this run. If they are, this set can no longer be used, and a
new one must be written and both results reported.

## How the rules got here

Each blind set was scored before the rules were adjusted to it.

| Version | Tested on | Scams flagged | Genuine rated High risk |
| --- | --- | --- | --- |
| Exact phrases | Set 2, 160 messages | 31 of 90 (34%) | 0 of 70 |
| Who asks for what | 40 messages by the lead | 10 of 20 (50%) | 1 of 20 |
| Wide "Be careful" net | Set 3, 140 messages | 63 of 75 (84%) | 1 of 65 |
| Net, adjusted to set 3 | Set 4, 140 messages | 59 of 75 (79%) | 3 of 65 |
| Final rules | Held-out, 76 messages | 34 of 39 (87%) | 2 of 37 |

The first version scored 100% on the messages it was written against and 34% on new ones. The
development sets now score 98% to 100%, and that says nothing about new messages.

## Known limits

- **It misses scams**, about one in eight here. That is why the lowest result is "No warning
  signs found", with steps to check independently, and why every result shows the 911 line.
- **Half of the flagged scams are only "Be careful".** That level casts a wide net, so it will
  also appear on some honest messages.
- **English only.** Other languages get "We could not judge this" when they are recognized.
  Short text in another language may slip through.
- **Word lists age.** New scams with new vocabulary will be missed until the lists are updated.
- **The test writers were AI models.** Their messages may resemble each other, and the rules,
  more than real ones do.
- **Screenshots add errors.** Misread words can hide a warning sign. This was not measured.

## Before relying on it

Collect real messages, with permission and with private details removed, and score them. Until
then, treat the checker as a prompt to slow down, not as a judge.

## Run it

`npm run evaluate -- dev` scores the development sets. Do not run `heldout` again to guide
changes.
