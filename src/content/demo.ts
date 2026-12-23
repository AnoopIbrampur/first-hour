import type { Answers } from './recovery';
import type { InputKind } from '@/lib/detector';

/**
 * Text and examples for the demo at /demo. Everything here is invented.
 * No real names, companies or incidents. Read docs/SAFETY.md before editing.
 */
export interface DemoStop {
  /** The part of the address after /demo/. */
  path: string;
  title: string;
  /** One line on the start page. */
  summary: string;
  /** Shown at the top of the stop. */
  story: string;
  tryThis: readonly string[];
}

export interface CheckExample {
  id: string;
  label: string;
  kind: InputKind;
  text: string;
}

export const DEMO = {
  title: 'See how it works',
  intro: 'This is a short tour with a made-up story. You use the real pages, with an example already filled in.',
  nothingSaved: 'Nothing you do in the tour is saved. It does not change a plan or records you already have here.',
  storyHeading: 'The story',
  story:
    'It is 4 p.m. Mrs.\u00a0K. comes to the front desk, upset. Someone who said they fixed computers was on her computer for an hour. She gave them a password and read them the numbers on two gift cards.',
  stopsHeading: 'The tour',
  startButton: 'Start the tour',
  /** At the top of every stop. */
  badge: 'Example',
  exampleNote: 'This is a made-up example. If something really happened, choose “Something already happened” at the top of the page.',
  realContacts: 'The phone numbers and report websites are real. Please do not call them or file a report for this example.',
  tryHeading: 'Things to try',
  nextLabel: 'Next',
  backLabel: 'Back',
  allStops: 'All stops',
  lastStop: 'That is the end of the tour.',
  communitiesButton: 'Read about using it in a community',
  /** Read out before the page heading, and used in the browser tab. */
  headingPrefix: 'Example: ',
  /** At the top of anything printed or copied from the tour. */
  printMark: 'EXAMPLE ONLY. This story is made up.',
  homeLink: 'Just looking? See how it works with a made-up example.',
  communitiesLink: 'Take the tour',
  stops: [
    {
      path: 'plan',
      title: 'The first-hour plan',
      summary: 'What to do for Mrs.\u00a0K., in order, starting right now.',
      story: 'The staff member answered five short questions about what happened. This is the plan for Mrs.\u00a0K.',
      tryThis: [
        'Tick a step when it is done.',
        'Open “Show what to say” for words to use on a call.',
        'Choose “Change answers” to see the questions, and how the plan changes.',
      ],
    },
    {
      path: 'check',
      title: 'Checking a message',
      summary: 'What it says about three messages, and what it will not say.',
      story: 'Later, Mrs.\u00a0K. shows the desk some other messages. Are they scams too?',
      tryThis: [
        'Pick an example below, then check it. Try all three.',
        'It asks about danger first. Choose “No, go to the check” to go on.',
        'Look at the pharmacy message. It never says a message is safe, even when it finds nothing.',
      ],
    },
    {
      path: 'staff',
      title: 'The staff list',
      summary: 'How a community could notice several residents getting the same call.',
      story: 'Mrs.\u00a0K. was not the only one. These are ten made-up reports from the past month.',
      tryThis: [
        'Read the “Similar reports” notice at the top.',
        'Open a report, or add one of your own.',
        'Choose “Monthly summary” to see the totals.',
      ],
    },
    {
      path: 'front-desk',
      title: 'The front-desk sheet',
      summary: 'One printed page, so staff know what to do before they open anything.',
      story: 'So the next person at the desk knows what to do first, the manager prints this and keeps it there.',
      tryThis: [
        'Print it. It fits on one page.',
        'Scan the code with a phone. It opens the real questions, not the example.',
      ],
    },
  ] satisfies DemoStop[],
  checkExamplesLabel: 'Pick an example',
  checkExamples: [
    {
      id: 'bank-text',
      label: 'A text about a bank account',
      kind: 'message',
      text: 'Your bank account is locked. Buy gift cards today and read me the numbers. Do not tell your bank.',
    },
    {
      id: 'prize-email',
      label: 'An email about a prize',
      kind: 'message',
      text: 'Congratulations, you won a prize! Reply with your details to claim your reward today.',
    },
    {
      id: 'pharmacy-text',
      label: 'A text from a pharmacy',
      kind: 'message',
      text: 'Hello from Oakdale Pharmacy. Your refill is ready. We are open until 6 p.m. today.',
    },
  ] satisfies CheckExample[],
} as const;

/** What the staff member answered about Mrs. K. */
export const DEMO_ANSWERS: Answers = {
  safety: 'neither',
  events: ['shared_password', 'remote_access', 'sent_money'],
  payments: ['gift_card'],
  when: 'within_hour',
  helper: 'staff',
};
