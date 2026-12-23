import type { Signal } from '../types';
import { CLD, g } from './shared';

/**
 * Link-ask: the message tells you to pay, sign in or confirm something through an address
 * it gives you. The address itself is judged in links.ts; this is the instruction around it.
 */
export const linkAskSignals: Signal[] = [
  {
    id: 'pay_or_sign_in_via_link',
    group: 'link',
    title: 'Asks you to pay or sign in through a link',
    explanation: 'Pay and sign-in links in messages are a common way to steal card numbers and passwords.',
    weight: 0.45,
    patterns: g(
      String.raw`\b(?:pay\w*|settle|confirm\w*|verif\w+|updat\w+|sign\s*in|log\s*in|claim|unlock|release|reschedule)\b${CLD}{0,50}?(?:\bhere\b|\bbelow\b|via the link|through the link|\bat\b|:)\s*(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:com|net|org|info|biz|us|io|co|xyz|top|click|link|live|shop|online|site|store|app|example)\b`,
    ),
  },
];
