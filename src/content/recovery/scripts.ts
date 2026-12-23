import { SOURCES } from './sources';
import type { CallScript, ScriptId } from './types';

/** Words to read aloud. They never ask the reader to write down or say a full number. */
export const CALL_SCRIPTS: Record<ScriptId, CallScript> = {
  bank: {
    id: 'bank',
    title: 'Call to the bank or card company',
    findNumber: 'Use the number on the back of the card or on a statement.',
    lines: [
      'Hello. I need the fraud department, please.',
      'I was contacted by a scammer. It happened on ____ at about ____.',
      'Here is what happened: ____.',
      'The amount was ____. (Skip this if no money was sent.)',
      'Please protect my accounts and tell me about any payments that are still pending.',
      'I did not make or allow this payment. (Say this only if it is true.)',
      'I am asking you to reverse the payment and refund the money. (Skip this if no money was sent.)',
    ],
    askBeforeHangingUp: [
      'What is my case or reference number?',
      'What will happen next, and when?',
      'Do you need anything from me in writing?',
    ],
    sources: [SOURCES.ftcScammed, SOURCES.cfpbUnauthorized],
  },
  wire_company: {
    id: 'wire_company',
    title: 'Call to the wire company',
    findNumber: 'Use the number on your receipt or on the company’s own website.',
    lines: [
      'Hello. I need to report a fraudulent transfer.',
      'A scammer tricked me into sending money on ____.',
      'The amount was ____. The name I sent it to was ____.',
      'Please stop the transfer if you can, and refund my money.',
    ],
    askBeforeHangingUp: ['Has the money been picked up?', 'What is my case or reference number?'],
    sources: [SOURCES.ftcScammed],
  },
  payment_app: {
    id: 'payment_app',
    title: 'Message or call to the payment app',
    findNumber: 'Open the app yourself and use its help section.',
    lines: [
      'I need to report a payment to a scammer.',
      'I sent ____ on ____ to an account named ____.',
      'Please reverse the payment and refund my money.',
      'Please help me protect my account.',
    ],
    askBeforeHangingUp: ['What is my case or reference number?', 'When will I hear back?'],
    sources: [SOURCES.ftcScammed],
  },
  gift_card: {
    id: 'gift_card',
    title: 'Call to the gift card company',
    findNumber: 'Use the number on the back of the gift card.',
    lines: [
      'Hello. I need to report a gift card scam.',
      'A scammer tricked me into giving them the card number and PIN on ____.',
      'I bought the card at ____ for ____. I have the card and the receipt. (Say only what is true.)',
      'Is there still money on the card? If so, please freeze it.',
      'I am asking for my money back.',
    ],
    askBeforeHangingUp: ['What is my case or reference number?', 'Do you need a copy of the card or receipt?'],
    sources: [SOURCES.ftcGiftCards, SOURCES.ftcScammed],
  },
  crypto: {
    id: 'crypto',
    title: 'Call to the crypto company or ATM operator',
    findNumber: 'Use the number on the ATM or receipt, or open the company’s app yourself.',
    lines: [
      'Hello. I need to report a fraudulent transaction.',
      'I sent ____ on ____ at about ____.',
      'I have the receipt with the wallet address and transaction details.',
      'This was fraud. Please reverse the transaction and refund my money.',
    ],
    askBeforeHangingUp: ['What is my case or reference number?', 'What records can you give me for a police report?'],
    sources: [SOURCES.ftcScammed, SOURCES.ic3Crypto],
  },
};
