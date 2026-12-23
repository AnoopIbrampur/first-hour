/** Text for the page managers read. Every number needs a linked primary source. */
export const COMMUNITIES = {
  title: 'For senior living communities',
  intro:
    'A resident comes to the front desk, upset. They just gave someone a code, or read out gift card numbers. What should your staff do first?',
  problem: {
    heading: 'The problem',
    paragraphs: [
      'When a resident has just been scammed, it is hard to know what to do first. The right steps depend on what was shared and how the money was sent. The official advice is good, but it is spread over many pages.',
    ],
    stat: {
      text: 'People 60 and older reported losing about $3 billion to fraud in 2025, up from about $600 million in 2020.',
      sourceTitle: 'Federal Trade Commission, October 2026',
      sourceUrl:
        'https://www.ftc.gov/news-events/news/press-releases/2026/10/ftc-issues-annual-report-congress-agencys-actions-protect-older-adults',
      checkedOn: '2026-12-22',
    },
  },
  how: {
    heading: 'How it works',
    items: [
      'If something already happened, staff answer up to five short questions. They get steps in order, from right now to this week.',
      'Each step names its official source, such as the FTC or the FBI. The printed plan usually fits on one page.',
      'Call scripts give staff and residents the words to say to a bank, a payment app, or a gift card company.',
      'If a message looks odd, staff can paste it in and see known warning signs, with the exact words that raised them.',
      'A one-page sheet for the front desk has the first steps, a code to scan, and space for your own contacts.',
      'A simple list helps a community notice when several residents get the same kind of call.',
    ],
  },
  does: {
    heading: 'What this demo does',
    items: [
      'Runs in the browser. What you type is not sent to us or anyone else.',
      'Works on a phone, a tablet, or a computer, with no account.',
      'Gives general steps taken from official government pages.',
    ],
  },
  doesNot: {
    heading: 'What it does not do',
    items: [
      'It does not get money back, and it cannot promise that anyone will.',
      'It does not contact banks, police, or family, and it does not file reports.',
      'It does not catch every scam. Finding no warning signs does not mean a message is real.',
      'It does not share records between computers. Please do not enter real resident records.',
      'It does not cover your state’s rules on reporting financial abuse. Ask your compliance lead about those.',
    ],
  },
  contact: {
    heading: 'Talk to us',
    paragraph:
      'We are looking for a few communities to tell us what would make this useful. A 20-minute call is enough.',
    button: 'Email us about a pilot',
  },
} as const;
