# How well does the checker work?

**Every message used here is invented. These numbers do not measure accuracy on real
messages.** No accuracy figure appears on the website.

## Results on held-out messages

There are two results because the rules changed after the first. The final review found safety
problems, such as "If you do not pay, I will hurt your daughter" getting no warning. Fixing them
used up the first set, so a new one was written. **The second result describes the current
rules.**

| | First run | Second run (current rules) | Target |
| --- | --- | --- | --- |
| Messages | 76 | 120 | at least 60 |
| Scams rated Be careful or High risk | 34 of 39 (87%) | **51 of 60 (85%)** | 90%: **missed both times** |
| Genuine messages rated High risk | 2 of 37 (5%) | **2 of 60 (3%)** | at most 10%: met both times |
| Genuine messages rated Be careful | 3 of 37 (8%) | 11 of 60 (18%) | none set |

The safety fixes did not raise the overall score. The two sets are different and small, so the gap
between 87% and 85% means nothing. By chance alone, the current rate for messages like these could be
anywhere from about 74% to 92% for scams, and 1% to 11% for genuine messages rated High risk (95%
intervals).

### Second run in detail

| 120 messages | High risk | Be careful | No warning signs found |
| --- | --- | --- | --- |
| 60 scams | 31 | 20 | 9 |
| 60 genuine | 2 | 11 | 47 |

- **Missed scams:** two charity, and one each of tech support, romance, PayPal, social media,
  Medicare card, inheritance and neighbor.
- **Genuine messages rated High risk:** one pharmacy and one church.

### First run in detail

| 76 messages | High risk | Be careful | No warning signs found |
| --- | --- | --- | --- |
| 39 scams | 17 | 17 | 5 |
| 37 genuine | 2 | 3 | 32 |

- **Missed scams:** one each of romance, subscription, wrong number, utility and sweepstakes.
- **Genuine messages rated High risk:** one utility bill and one one-time code.

### How it was kept fair

| | First run | Second run |
| --- | --- | --- |
| Set committed | `4ec0d50`, before any rule existed | `595bbfd`, before the rule fixes were merged |
| Rules tested | `8e8f8e7` | `d424710` |
| SHA-256 of the set | `e3498c22…2aed37e` | `2c8a3184…9e56c9` |

Each set was written by someone who had not seen the rules, and was run once. Neither the lead nor
the rule builder read the messages. The rules have not changed since the
second run; one explanation sentence was reworded, which cannot change a result. If they do,
another new set is needed.

## How the rules got here

Each blind set was scored before the rules were adjusted to it.

| Version | Tested on | Scams flagged | Genuine rated High risk |
| --- | --- | --- | --- |
| Exact phrases | Set 2, 160 messages | 31 of 90 (34%) | 0 of 70 |
| Who asks for what | 40 messages by the lead | 10 of 20 (50%) | 1 of 20 |
| Wide "Be careful" net | Set 3, 140 messages | 63 of 75 (84%) | 1 of 65 |
| Net, adjusted to set 3 | Set 4, 140 messages | 59 of 75 (79%) | 3 of 65 |
| After four development sets | First held-out set, 76 messages | 34 of 39 (87%) | 2 of 37 |
| After the safety fixes | Second held-out set, 120 messages | 51 of 60 (85%) | 2 of 60 |

The first version scored 100% on the messages it was written against and 34% on new ones. The
development sets now score 98% to 100%, and that says nothing about new messages.

## Known limits

- **It misses scams**, about one in seven here. That is why the lowest result is "No warning
  signs found", with steps to check independently, and why every result shows the 911 line.
- **Four in ten flagged scams are only "Be careful".** That level casts a wide net, so it also
  appeared on about one in five genuine messages.
- **It misses some threats.** Threats can be worded in endless ways. "Pay by Friday or you die" and
  "Someone at my front door refuses to go away" still get no warning. The 911 line does not
  depend on the rules.
- **It misses some words about suicide**, such as "I do not want to live anymore after this".
- **Mentioning scammers can still hide some scams.** "To stop the scammers, install AnyDesk so I
  can fix your computer" gets no warning, although the same request without "scammers" does.
  Fix this first before any pilot, then test with a new held-out set.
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

`npm run evaluate -- dev` scores the development sets. Do not run `heldout` or
`heldout-2` again to guide changes.
