# How well does the checker work?

**Every message used here is invented. These numbers do not measure accuracy on real
messages.** No accuracy figure appears on the website.

## Results on held-out messages

There are three results because the rules changed after the first two. Each change used up a set,
so a new one was written. **The third result describes the current rules.**

| | First run | Second run | Third run (current rules) | Target |
| --- | --- | --- | --- | --- |
| Messages | 76 | 120 | 120 | at least 60 |
| Scams rated Be careful or High risk | 34 of 39 (87%) | 51 of 60 (85%) | **55 of 60 (92%)** | 90%: missed twice, then met |
| Genuine messages rated High risk | 2 of 37 (5%) | 2 of 60 (3%) | **0 of 60** | at most 10%: met each time |
| Genuine messages rated Be careful | 3 of 37 (8%) | 11 of 60 (18%) | 10 of 60 (17%) | none set |

Read the 92% with care. The sets are small and different, and this was the third try. By chance
alone, the rate for messages like these could be anywhere from about 82% to 96% (95% interval), so
the true figure may still be below 90%.

### Spotting danger: weak

The third run also tested whether the next step says to call 911 when someone is at risk.

| 60 invented descriptions | Next step says 911 |
| --- | --- |
| 30 people in danger: threats, intruders, abuse, suicidal words | **15 (50%)** |
| 30 harmless lookalikes | 1 (3%) |

**The rules miss about half of the people in danger, including 6 of the 10 entries about suicide.** On
the messages they were built with they score 100%, so they learned those examples more than the
idea. More phrases will not fix this. For that reason every result shows a fixed line, whatever
the rules find: "If someone is threatening or hurting you, will not leave, or might hurt
themselves, call 911." When nothing is found, the page also says it cannot tell whether someone
is in danger. Since this run, the check page also asks "Is anyone in danger right now?" first. That
was not part of the test, and it does not change the rules.

### Third run in detail

| 120 messages | High risk | Be careful | No warning signs found |
| --- | --- | --- | --- |
| 60 scams | 27 | 28 | 5 |
| 60 genuine | 0 | 10 | 50 |

- **Missed scams:** a fake fraud alert, a "detective" asking for secrecy, a distraction burglary, a
  stranger isolating a resident and a police fund.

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

| | First run | Second run | Third run |
| --- | --- | --- | --- |
| Set committed | `4ec0d50`, before any rule existed | `595bbfd`, before the rule fixes were merged | `ebe733a`, before the rule fixes were merged |
| Rules tested | `8e8f8e7` | `d424710` | `e76f29c` |
| SHA-256 of the set | `e3498c22…2aed37e` | `2c8a3184…9e56c9` | `11f8c229…619677`; danger `fae03857…d98773` |

Each set was written by someone who had not seen the rules, and was run once. Neither the lead nor
the rule builder read the messages. The rules have not changed since the third run. If they do,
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
| Same rules plus the first gap fixes | Set 5, 140 messages | 61 of 70 (87%) | 5 of 70 |
| After the gap fixes | Third held-out set, 120 messages | 55 of 60 (92%) | 0 of 60 |

The first version scored 100% on the messages it was written against and 34% on new ones. The
development sets now score 98% to 100%, and that says nothing about new messages.

## Known limits

- **It misses scams**, about one in twelve here. That is why the lowest result is "No warning
  signs found", with steps to check independently, and why every result shows the 911 line.
- **Half of the flagged scams are only "Be careful".** That level casts a wide net, so it also
  appeared on about one in six genuine messages.
- **It misses about half of the people in danger.** See "Spotting danger" above. The fixed 911 line
  is the safeguard, not the rules.
- **It sometimes sees danger in a joke or a harmless remark**, such as "If you tell Mom about the
  party I will kill you, haha".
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

`npm run evaluate -- dev` scores the development sets. Do not run `heldout`,
`heldout-2` or `heldout-3` again to guide changes.
