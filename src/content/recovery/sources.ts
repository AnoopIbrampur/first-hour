import type { Source } from './types';

/**
 * Every page here was opened and read on its `checkedOn` date.
 * Do not add a page that was not read. Update the date only after reading it again.
 */
const checkedOn = '2026-12-22';

export const SOURCES = {
  ftcScammed: {
    agency: 'FTC',
    title: 'What To Do if You Were Scammed',
    sourceUrl: 'https://consumer.ftc.gov/articles/what-do-if-you-were-scammed',
    checkedOn,
  },
  ftcGiftCards: {
    agency: 'FTC',
    title: 'Avoiding and Reporting Gift Card Scams',
    sourceUrl: 'https://consumer.ftc.gov/articles/avoiding-and-reporting-gift-card-scams',
    checkedOn,
  },
  ftcPhishing: {
    agency: 'FTC',
    title: 'How To Recognize and Avoid Phishing Scams',
    sourceUrl: 'https://consumer.ftc.gov/articles/how-recognize-avoid-phishing-scams',
    checkedOn,
  },
  ftcHackedAccount: {
    agency: 'FTC',
    title: 'How To Recover Your Hacked Email or Social Media Account',
    sourceUrl:
      'https://consumer.ftc.gov/articles/how-recover-your-hacked-email-or-social-media-account',
    checkedOn,
  },
  ftcFreeze: {
    agency: 'FTC',
    title: 'Credit Freezes and Fraud Alerts',
    sourceUrl: 'https://consumer.ftc.gov/articles/credit-freezes-and-fraud-alerts',
    checkedOn,
  },
  ftcRecoveryScams: {
    agency: 'FTC',
    title: 'Refund and Recovery Scams',
    sourceUrl: 'https://consumer.ftc.gov/articles/refund-and-recovery-scams',
    checkedOn,
  },
  ftcCodes: {
    agency: 'FTC',
    title: 'What’s a verification code and why would someone ask me for it?',
    sourceUrl:
      'https://consumer.ftc.gov/consumer-alerts/2024/03/whats-verification-code-why-would-someone-ask-me-it',
    checkedOn,
  },
  ftcMoveMoney: {
    agency: 'FTC',
    title: 'Never move your money to “protect it.” That’s a scam',
    sourceUrl:
      'https://consumer.ftc.gov/consumer-alerts/2024/03/never-move-your-money-protect-it-thats-scam',
    checkedOn,
  },
  ftcReportFaq: {
    agency: 'FTC',
    title: 'ReportFraud.ftc.gov: Frequently Asked Questions',
    sourceUrl: 'https://reportfraud.ftc.gov/faq',
    checkedOn,
  },
  identityTheftLost: {
    agency: 'IdentityTheft.gov',
    title: 'What To Do if Your Information Was Lost or Stolen',
    sourceUrl: 'https://www.identitytheft.gov/Info-Lost-or-Stolen',
    checkedOn,
  },
  ic3ElderFraud: {
    agency: 'FBI IC3',
    title: 'Elder Fraud',
    sourceUrl: 'https://www.ic3.gov/crimeinfo/elderfraud',
    checkedOn,
  },
  ic3Faq: {
    agency: 'FBI IC3',
    title: 'Frequently Asked Questions',
    sourceUrl: 'https://www.ic3.gov/Home/FAQ',
    checkedOn,
  },
  ic3TechSupport: {
    agency: 'FBI IC3',
    title: 'Tech Support Fraud (public service announcement)',
    sourceUrl: 'https://www.ic3.gov/PSA/2018/PSA180328',
    checkedOn,
  },
  ic3RemoteAccess: {
    agency: 'FBI IC3',
    title: 'Technical support refund scams (public service announcement)',
    sourceUrl: 'https://www.ic3.gov/PSA/2022/PSA221110',
    checkedOn,
  },
  ic3Couriers: {
    agency: 'FBI IC3',
    title: 'Scammers Use Couriers to Retrieve Cash and Precious Metals (public service announcement)',
    sourceUrl: 'https://www.ic3.gov/PSA/2024/PSA240129',
    checkedOn,
  },
  ic3Crypto: {
    agency: 'FBI IC3',
    title: 'Cryptocurrency',
    sourceUrl: 'https://www.ic3.gov/CrimeInfo/Cryptocurrency',
    checkedOn,
  },
  cfpbUnauthorized: {
    agency: 'CFPB',
    title: 'How do I get my money back after I discover an unauthorized transaction?',
    sourceUrl:
      'https://www.consumerfinance.gov/ask-cfpb/how-do-i-get-my-money-back-after-i-discover-an-unauthorized-transaction-or-money-missing-from-my-bank-account-en-1017/',
    checkedOn,
  },
  cfpbStopCheck: {
    agency: 'CFPB',
    title: 'How do I stop payment on a check?',
    sourceUrl: 'https://www.consumerfinance.gov/ask-cfpb/how-do-i-stop-payment-on-a-check-en-983/',
    checkedOn,
  },
  ssaScam: {
    agency: 'SSA',
    title: 'Protect Yourself from Scams',
    sourceUrl: 'https://www.ssa.gov/scam/',
    checkedOn,
  },
  medicareCard: {
    agency: 'Medicare',
    title: 'Your Medicare Card',
    sourceUrl:
      'https://www.medicare.gov/basics/get-started-with-medicare/using-medicare/your-medicare-card',
    checkedOn,
  },
} as const satisfies Record<string, Source>;
