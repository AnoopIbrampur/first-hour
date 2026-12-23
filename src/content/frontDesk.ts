import type { Phase } from './recovery';

/**
 * Text for the printed front-desk sheet. Every step repeats steps in `recovery/steps.ts`, named
 * in `from`, so it has the same official sources. Add no claim here that those steps do not make.
 * Phone numbers and web addresses are read from those steps, never typed here.
 */
export interface DeskStep {
  phase: Phase;
  action: string;
  detail: string;
  /** Ids of the recovery steps this line repeats. */
  from: [string, ...string[]];
}

export interface DeskReport {
  label: string;
  /** The recovery step that holds this contact, and its label there. */
  from: string;
  contacts: [string, ...string[]];
  note?: string;
}

export const FRONT_DESK = {
  title: 'Front-desk sheet',
  intro: 'One page to print and keep at the front desk. Write your own contacts on the paper by hand.',
  printButton: 'Print this sheet',
  sheetTitle: 'If a resident may have been scammed',
  sheetIntro: 'Start at the top. What happened is a crime, and it is not their fault.',
  steps: [
    {
      phase: 'now',
      action: 'If anyone is in danger, call 911 first.',
      detail:
        'This includes threats, a stranger who will not leave, someone being hurt, or someone who might hurt themselves.',
      from: ['call-911'],
    },
    {
      phase: 'now',
      action: 'Stop all contact. Hang up, and do not reply.',
      detail: 'Keep the messages. They may be needed for a report.',
      from: ['stop-contact'],
    },
    {
      phase: 'now',
      action: 'Do not send money, move money, or share another code.',
      detail: 'Do not hand cash, gold, or a card to anyone who comes to collect it.',
      from: ['send-nothing-more'],
    },
    {
      phase: 'now',
      action: 'If someone had access to a computer or phone, do not use it for banking.',
      detail: 'Use a different one for calls, and to change email and banking passwords.',
      from: ['no-banking-on-device', 'change-passwords-other-device'],
    },
    {
      phase: 'now',
      action: 'Call the bank or card company.',
      detail:
        'Do this if money, a card, an account, a password, a code, or a device was involved. Use the number on the card or a statement, never one from the message or caller.',
      from: ['call-bank'],
    },
    {
      phase: 'now',
      action: 'If gift cards were used, call the gift card company.',
      detail: 'Use the number on the back of the card. Keep the card and the store receipt.',
      from: ['call-gift-card-company'],
    },
    {
      phase: 'now',
      action: 'If a password or code was shared, change the password on that account.',
      detail: 'If the same password is used anywhere else, change it there too.',
      from: ['change-passwords', 'secure-code-account'],
    },
    {
      phase: 'hour',
      action: 'Ask the resident whom they trust, and if they want that person involved.',
      detail: 'Do not assume it is family.',
      from: ['trusted-person'],
    },
    {
      phase: 'hour',
      action: 'Keep everything, and write down what happened.',
      detail:
        'Keep texts, emails, receipts, and envelopes. Write down names, phone numbers, dates, times, and amounts.',
      from: ['keep-evidence'],
    },
    {
      phase: 'today',
      action: 'Report it.',
      detail: 'If money was sent or taken, call the local police too, on the non-emergency number.',
      from: ['report-ftc', 'report-ic3', 'report-police'],
    },
  ] satisfies DeskStep[],
  /** Shown under the last step. */
  reports: [
    { label: 'FTC', from: 'report-ftc', contacts: ['ReportFraud.ftc.gov', 'FTC Consumer Response Center'] },
    { label: 'FBI', from: 'report-ic3', contacts: ['FBI Internet Crime Complaint Center'] },
    {
      label: 'Elder Fraud Hotline',
      from: 'report-ic3',
      contacts: ['Elder Fraud Hotline'],
      note: 'For people 60 and older. Weekdays, 10 a.m. to 6 p.m. Eastern.',
    },
  ] satisfies DeskReport[],
  plan: {
    heading: 'Get the full plan',
    text: 'Scan this with a phone. Answer up to five short questions to get the steps in order, and what to say on calls.',
    covers: 'It also covers payment apps, wires, crypto, mailed cash, and Social Security or Medicare numbers.',
    typeIt: 'Or type this address, then choose “Something already happened”:',
    codeLabel: 'QR code that opens the recovery plan',
  },
  contacts: {
    heading: 'Our contacts',
    lines: [
      'Our street address, for 911',
      'Manager on duty',
      'Care lead',
      'Local police, non-emergency',
      'Who to tell about suspected financial abuse',
      'Sheet checked by, and date',
    ],
    note: 'Do not write resident details on this sheet.',
  },
  limits:
    'Acting quickly can help. No one can promise money will come back. This sheet does not cover your state’s rules on reporting financial abuse. Ask your compliance lead about those.',
} as const;
