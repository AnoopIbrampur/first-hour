import type { Signal } from '../types';
import { CL, GIFT_CARD, g } from './shared';

/**
 * Payment group. How a request for money is made matters more than the amount:
 * gift cards, crypto, cash by courier and gold are things no real bank, agency or
 * company asks for, because they cannot be taken back.
 */
export const paymentSignals: Signal[] = [
  {
    id: 'gift_card_payment',
    group: 'payment',
    title: 'Asks for payment by gift card',
    explanation: 'Real companies and agencies never ask to be paid with gift cards.',
    weight: 0.9,
    hard: true,
    // Not a present: "I will send you a gift card for your birthday".
    exclude: /\b(?:birthday|holiday|christmas|thank you|as a gift|a present|surprise|raffle|prize basket)\b|\b(?:send|give|gave|got|bought|sent)\s+(?:you|him|her|them|us)\s+an?\s+(?:\w+\s+)?gift/,
    patterns: g(
      String.raw`\b(?:buy|buying|bought|purchase|purchasing|get|getting|pay|paying|paid|payment|send|sending|use|using|load|loaded|scratch|read|accept|accepts|accepted|need|needs|want|wants)\b${CL}{0,50}?\b${GIFT_CARD}`,
      String.raw`\b(?:by|with|in|via|through|using)\s+(?:a\s+|an\s+|the\s+|some\s+)?(?:\w+\s+){0,2}?${GIFT_CARD}`,
      String.raw`\b${GIFT_CARD}\s+(?:numbers?|codes?|pins?|serial)\b`,
    ),
  },
  {
    id: 'crypto_payment',
    group: 'payment',
    title: 'Asks you to send crypto or use a bitcoin machine',
    explanation: 'Crypto payments cannot be taken back, and scammers ask for them for that reason.',
    weight: 0.9,
    hard: true,
    patterns: g(
      String.raw`\b(?:bitcoin|crypto(?:currency)?|digital currency|btc|ethereum|eth|usdt|tether)\s+(?:atm|kiosk|machine|teller|terminal)s?\b`,
      String.raw`\b(?:send|sending|pay|paying|deposit|depositing|transfer|buy|buying|put|convert|wire)\b${CL}{0,50}?\b(?:\d+(?:\.\d+)?\s*(?:btc|eth|bitcoin|usdt)\b|bitcoin|btc\b|ethereum|usdt\b|crypto(?:currency)?)`,
    ),
  },
  {
    id: 'crypto_wallet',
    group: 'payment',
    title: 'Gives a crypto wallet address',
    explanation: 'A wallet address in a message is a way to collect money that cannot be reversed.',
    weight: 0.5,
    patterns: g(String.raw`\bwallet(?: address)?\s*[:#]\s*\S{8,}`),
  },
  {
    id: 'courier_cash',
    group: 'payment',
    title: 'Sends someone to collect cash',
    explanation: 'No real agency or relative sends a courier to pick up cash or an envelope.',
    weight: 0.9,
    hard: true,
    patterns: g(
      String.raw`\b(?:courier|messenger|runner|driver|agent|someone|man|woman|person|representative)\b${CL}{0,60}?\b(?:pick(?:ing|s|ed)?\s*up|collect(?:ing)?)\b${CL}{0,50}?\b(?:cash|envelope|money|bail|payment)\b`,
      String.raw`\b(?:send|sending|mail|mailing|hand|give|deliver|ship|put)\b${CL}{0,40}?\bcash\b${CL}{0,40}?\b(?:courier|in the mail|by mail|to a (?:courier|man|driver|person|stranger)|envelope|overnight)\b`,
      String.raw`\bcash\b${CL}{0,30}?\b(?:in the mail|by (?:mail|courier|fedex|ups|overnight))\b`,
      String.raw`\b(?:give|hand)\s+(?:him|her|them|the (?:man|courier|driver|agent))\s+the\s+(?:envelope|cash|money)\b`,
      String.raw`\b(?:courier|messenger)\b${CL}{0,40}?\b(?:cash|envelope)\b`,
    ),
  },
  {
    id: 'extortion',
    group: 'payment',
    title: 'Threatens to share private material unless you pay',
    explanation: 'Blackmail messages like this are almost always empty threats. Do not pay.',
    weight: 0.9,
    hard: true,
    patterns: g(
      String.raw`\b(?:recorded|filmed|video of|photos? of)\b${CL}{0,30}?\b(?:you|your webcam|your camera)\b`,
      String.raw`\bor\s+i\s+will\s+(?:email|send|post|share|release|upload)\b${CL}{0,40}?\b(?:contacts|family|friends|video|photos?)\b`,
      String.raw`\b(?:email|send|post|share)\s+(?:the|this)\s+video\b${CL}{0,30}?\b(?:contacts|family|friends)\b`,
    ),
  },
  {
    id: 'safe_account',
    group: 'payment',
    title: 'Asks you to move your money to another account to protect it',
    explanation: 'Your bank will never ask you to move your money to keep it protected.',
    weight: 0.9,
    hard: true,
    patterns: g(
      String.raw`\b(?:mov(?:e|ed|es|ing)|transfer\w*|send\w*|sent|put\w*|deposit\w*|wir(?:e|ed|ing))\b${CL}{0,60}?\b(?:to|into)\b${CL}{0,25}?\b(?:safe|secure|protected|holding|temporary|new)\s+(?:holding\s+|storage\s+)?accounts?\b`,
    ),
  },
  {
    id: 'gold_payment',
    group: 'payment',
    title: 'Asks you to buy gold or silver',
    explanation: 'Handing over gold or silver to settle a problem is a known scam.',
    weight: 0.9,
    hard: true,
    patterns: g(String.raw`\b(?:buy|purchase|send|hand over|give)\b${CL}{0,30}?\b(?:gold|silver)\s+(?:bars?|coins?|bullion)\b`),
  },
  {
    id: 'hard_to_undo_method',
    group: 'payment',
    title: 'Asks you to pay in a way that is hard to undo',
    explanation: 'Wire transfers, money orders and cash apps are hard to get back once sent.',
    weight: 0.5,
    patterns: g(
      String.raw`\b(?:pay\w*|paid|send\w*|sent|wir(?:e|ed|ing)|payment|transfer\w*|settl\w+|cover\w*|deposit\w*)\b${CL}{0,40}?\b(?:by|via|with|through|using|over|on)\s+(?:a\s+|an\s+|the\s+)?(?:\w+[- ]?\w*\s+)?(?:zelle|cash ?app|venmo|wire|money orders?|western union|moneygram|payment app|money[- ]sending service|money transfer|bank transfer|transfer|cashier's check|overnight courier)\b`,
      String.raw`\bor wire\b`,
    ),
  },
  {
    id: 'wire_transfer',
    group: 'payment',
    title: 'Asks you to wire money',
    explanation: 'Wiring money is hard to undo, so scammers like it.',
    weight: 0.45,
    patterns: g(
      String.raw`\bwire (?:transfer|instructions|the (?:money|funds|difference)|me|it|us)\b`,
      String.raw`\bwire\s+(?:me\s+)?\$\s?\d`,
      String.raw`\b(?:needs?|has|have|must|got|going) to be wired\b`,
      String.raw`\bwired (?:today|this week|immediately|by)\b`,
    ),
  },
  {
    id: 'payment_details_changed',
    group: 'payment',
    title: 'Says the payment details have changed',
    explanation: 'Fake "new bank details" notices are a common way to redirect real payments.',
    weight: 0.55,
    patterns: g(
      String.raw`\b(?:bank(?:ing)?|account|payment|wire)\s+(?:details|information|instructions)\s+(?:have\s+|has\s+|were\s+|are\s+|was\s+)?(?:been\s+)?(?:changed|updated|different|new)\b`,
      String.raw`\bnew (?:bank|banking|wire|payment|account) (?:details|instructions|information|number)\b`,
      String.raw`\b(?:changed|updated)\s+(?:our|my|the)\s+(?:bank|banking|account|payment)\b`,
    ),
  },
  {
    // Fees, charges and fines are asked for in every tense: "paid a fee", "must pay a reinstatement charge".
    id: 'fee_payment',
    group: 'payment',
    title: 'Asks you to pay a fee, charge or fine',
    explanation: 'Being asked to pay a fee to fix a problem you did not cause is a warning sign.',
    weight: 0.4,
    patterns: g(
      String.raw`\b(?:pay\w*|paid|send\w*|cover\w*|owe\w*)\s+(?:an?\s+|the\s+|some\s+)?(?:\$?\d[\d,.]*\s+)?(?:[a-z'-]+\s+){0,3}?(?:fees?|charges?|taxes|tax|fines?|deposit|penalty|penalties)\b`,
    ),
  },
  {
    id: 'cash_demand',
    group: 'payment',
    title: 'Asks for cash',
    explanation: 'Being asked for cash, up front or in person, is a warning sign.',
    weight: 0.5,
    patterns: g(
      String.raw`\b(?:need|needs|want|wants|require|requires)\b${CL}{0,15}?\bcash\b`,
      String.raw`\b(?:cash|payment|money|deposit)\s+up ?front\b|\bhalf (?:up ?front|now)\b`,
      String.raw`\b(?:take|drive|walk)\s+you\s+to\s+(?:the\s+|your\s+)?bank\b`,
    ),
  },
  {
    id: 'pay_now',
    group: 'payment',
    title: 'Pushes you to pay a fee or balance',
    explanation: 'Pay-now demands for small fees are a way to collect card details.',
    weight: 0.3,
    patterns: g(
      String.raw`\bpay\s+(?:it\s+)?(?:now|immediately|today|at once|right away)\b`,
      String.raw`\bpay\b${CL}{0,10}?\$\s?\d[\d,.]*\s+(?:\w+\s+)?(?:fee|fine|toll|balance)\b`,
    ),
  },
  {
    id: 'asks_money',
    group: 'payment',
    title: 'Asks for money',
    explanation: 'A request for money on its own is not a warning sign, but it matters with other signs.',
    weight: 0.25,
    patterns: g(
      String.raw`\b(?:i|we)\s+(?:need|want)\s+(?:you\s+to\s+(?:send|lend|loan|wire|give|pay)\s+)?(?:\$\s?\d[\d,]*|money|cash)`,
      String.raw`\b(?:send|lend|loan|wire|give)\s+me\s+(?:\$\s?\d|some money|money|cash)`,
      String.raw`\b(?:lend|loan)\s+me\b|\bcan i borrow\b`,
      String.raw`\bhelp me with\b${CL}{0,15}?\$\s?\d`,
      String.raw`\b(?:could|can|would|will) you (?:please )?(?:help|send|lend|loan|wire|pay|cover)\b${CL}{0,40}?(?:\$\s?\d|money|bill|cash)`,
      String.raw`\bpay you back\b|\bpay (?:a|the|my) bill\b`,
      // "Can you do me a quick favour?" is how many scam openers ask without saying it is money.
      String.raw`\b(?:quick|small|little)\s+favou?r\b`,
      String.raw`\b(?:asked|asks|wanted|wants|needed|needs|demanded)\b${CL}{0,25}?\b(?:money|cash|\$\s?\d[\d,]*)`,
    ),
  },
];
