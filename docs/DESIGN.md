# Design direction

**The model is a good hospital discharge sheet.** One sheet, clear order, large type, and
nothing competing with the next thing to do. A staff member should be able to glance down,
read one line aloud to a resident, and look up again.

## Type

- **Atkinson Hyperlegible Next**, self-hosted. The Braille Institute drew it for low-vision
  readers, so easily confused letters and numbers (I, l, 1, 0, O) look different.
  That matters when someone reads a phone number aloud.
- Body 20px on 1.55 line height, 18px absolute minimum, including captions and sources.
- Scale: 18 / 20 / 24 / 30 / 38. Headings are weight 700, sentence case, never all caps.
- Line length stops at about 65 characters. Text is left-aligned.

## Color

| Token | Value | Use |
|---|---|---|
| `page` | `#EDF1F2` | Background behind the sheet |
| `sheet` | `#FFFFFF` | The sheet itself |
| `ink` | `#17252B` | Text |
| `ink-soft` | `#46585F` | Secondary text (7:1 on white) |
| `rule` | `#C3CED2` | Decorative dividers |
| `edge` | `#6B7D84` | Input and checkbox borders (at least 3:1) |
| `action` | `#0B5A6B` | Buttons, links, focus |
| `action-tint` | `#E1EEF1` | Selected answers |
| `urgent` | `#A3281C` | High risk, call 911 |
| `urgent-tint` | `#FBEBE8` | |
| `caution` | `#7A4B00` | Be careful |
| `caution-tint` | `#FFF3DA` | |
| `done` | `#2B6140` | Completed steps |

Red is rare. It marks danger and nothing else, so it still means something when it shows
up. "No warning signs found" is **not** green, because green says "safe". It uses ink on
`page`.

## Layout

- A single sheet, 760px wide at most. The staff list may run to 1040px.
- Recovery plan: a time label sits in the left margin (Right now, Within the hour, Today,
  This week) with numbered steps beside it. On phones the label sits above its steps. The
  numbering is real: it is the order to act in.
- Square-ish corners (6px). Rules and space separate things, not shadows or nested cards.
- Spacing steps: 8 / 16 / 24 / 40 / 64.
- Header: name on the left, "Something already happened" always on the right and always
  visible, including on phones.

## Controls

- Touch targets at least 48px, primary buttons 56px. Each screen has one filled button.
- Answers are full-width rows with a visible checkbox or radio, tappable anywhere.
- Focus is a 3px `action` outline with a 2px gap, never removed.
- Status always has an icon and words as well as color.
- Motion: none beyond short color changes. None at all with reduced motion.

## Tone

- Sixth-grade reading level. Short sentences. Say the action first.
- Calm and factual. "This happens to careful people" is fine. "Don't panic" is not.
- No blame: "If you shared a code", never "if you fell for it".
- Buttons say what happens: "Check this message", "Print this plan".
- Errors say what happened and what to do next.

## Avoid

Shields, padlocks, neon, dark "security" screens, purple gradients, stock photos,
warning stripes, all-caps labels, decorative numbers, countdown timers.
