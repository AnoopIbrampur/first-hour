/**
 * A small list of names scammers pretend to be, with the real web addresses. A link on a
 * brand's own domain is not flagged for that brand. That does NOT mean the link is safe.
 */
export interface Brand {
  id: string;
  /** How the brand is named in message text. */
  name: RegExp;
  /** Words that may appear in a fake address. Short words must match a whole piece. */
  tokens: string[];
  /** Real registrable domains. */
  domains: string[];
}

export const BRANDS: Brand[] = [
  { id: 'chase', name: /\bchase (?:bank|card|fraud|alert|support|online)\b|\bjpmorgan\b/, tokens: ['chase', 'jpmorgan'], domains: ['chase.com', 'jpmorgan.com', 'jpmorganchase.com'] },
  { id: 'bofa', name: /\bbank of america\b|\bbofa\b/, tokens: ['bankofamerica', 'bofa'], domains: ['bankofamerica.com', 'bofa.com'] },
  { id: 'wellsfargo', name: /\bwells fargo\b/, tokens: ['wellsfargo'], domains: ['wellsfargo.com'] },
  { id: 'citi', name: /\bciti(?:bank)?\b/, tokens: ['citibank', 'citi'], domains: ['citi.com', 'citibank.com'] },
  { id: 'capitalone', name: /\bcapital one\b/, tokens: ['capitalone'], domains: ['capitalone.com'] },
  { id: 'usbank', name: /\bu\.?s\.? bank\b/, tokens: ['usbank'], domains: ['usbank.com'] },
  { id: 'pnc', name: /\bpnc\b/, tokens: ['pnc'], domains: ['pnc.com'] },
  { id: 'td', name: /\btd bank\b/, tokens: ['tdbank'], domains: ['td.com', 'tdbank.com'] },
  { id: 'usaa', name: /\busaa\b/, tokens: ['usaa'], domains: ['usaa.com'] },
  { id: 'discover', name: /\bdiscover (?:card|bank|financial)\b/, tokens: ['discover'], domains: ['discover.com', 'discovercard.com'] },
  { id: 'amex', name: /\bamerican express\b|\bamex\b/, tokens: ['americanexpress', 'amex'], domains: ['americanexpress.com', 'amex.com'] },
  { id: 'usps', name: /\busps\b|\bpostal service\b/, tokens: ['usps'], domains: ['usps.com', 'usps.gov'] },
  { id: 'ups', name: /\bups (?:store|delivery|package|parcel)\b|\bunited parcel\b/, tokens: ['ups'], domains: ['ups.com'] },
  { id: 'fedex', name: /\bfedex\b/, tokens: ['fedex'], domains: ['fedex.com'] },
  { id: 'dhl', name: /\bdhl\b/, tokens: ['dhl'], domains: ['dhl.com'] },
  { id: 'amazon', name: /\bamazon\b/, tokens: ['amazon'], domains: ['amazon.com', 'amzn.to', 'a.co'] },
  { id: 'apple', name: /\bapple (?:id|support|pay|store|care)\b|\bicloud\b/, tokens: ['apple', 'icloud'], domains: ['apple.com', 'icloud.com'] },
  { id: 'microsoft', name: /\bmicrosoft\b/, tokens: ['microsoft'], domains: ['microsoft.com', 'live.com', 'outlook.com', 'office.com'] },
  { id: 'google', name: /\bgoogle\b/, tokens: ['google'], domains: ['google.com', 'gmail.com', 'goo.gl'] },
  { id: 'paypal', name: /\bpaypal\b/, tokens: ['paypal'], domains: ['paypal.com', 'paypal.me'] },
  { id: 'venmo', name: /\bvenmo\b/, tokens: ['venmo'], domains: ['venmo.com'] },
  { id: 'cashapp', name: /\bcash ?app\b/, tokens: ['cashapp'], domains: ['cash.app', 'cashapp.com'] },
  { id: 'zelle', name: /\bzelle\b/, tokens: ['zelle'], domains: ['zellepay.com'] },
  { id: 'netflix', name: /\bnetflix\b/, tokens: ['netflix'], domains: ['netflix.com'] },
  { id: 'walmart', name: /\bwalmart\b/, tokens: ['walmart'], domains: ['walmart.com'] },
  { id: 'costco', name: /\bcostco\b/, tokens: ['costco'], domains: ['costco.com'] },
  { id: 'ssa', name: /\bsocial security administration\b|\bssa\b/, tokens: ['ssa', 'socialsecurity'], domains: ['ssa.gov', 'socialsecurity.gov'] },
  { id: 'medicare', name: /\bmedicare\b/, tokens: ['medicare'], domains: ['medicare.gov', 'cms.gov'] },
  { id: 'irs', name: /\birs\b|\binternal revenue\b/, tokens: ['irs'], domains: ['irs.gov'] },
  { id: 'cvs', name: /\bcvs\b/, tokens: ['cvs'], domains: ['cvs.com'] },
  { id: 'walgreens', name: /\bwalgreens\b/, tokens: ['walgreens'], domains: ['walgreens.com'] },
  { id: 'riteaid', name: /\brite aid\b/, tokens: ['riteaid'], domains: ['riteaid.com'] },
  { id: 'verizon', name: /\bverizon\b/, tokens: ['verizon'], domains: ['verizon.com', 'verizonwireless.com'] },
  { id: 'att', name: /\bat&t\b/, tokens: ['att'], domains: ['att.com'] },
  { id: 'tmobile', name: /\bt-mobile\b/, tokens: ['tmobile'], domains: ['t-mobile.com', 'tmobile.com'] },
  { id: 'xfinity', name: /\bxfinity\b|\bcomcast\b/, tokens: ['xfinity', 'comcast'], domains: ['xfinity.com', 'comcast.com'] },
  { id: 'norton', name: /\bnorton\b/, tokens: ['norton'], domains: ['norton.com'] },
  { id: 'mcafee', name: /\bmcafee\b/, tokens: ['mcafee'], domains: ['mcafee.com'] },
  { id: 'geeksquad', name: /\bgeek squad\b/, tokens: ['geeksquad'], domains: ['geeksquad.com', 'bestbuy.com'] },
  { id: 'ezpass', name: /\be-?z ?pass\b/, tokens: ['ezpass'], domains: ['ezpass.com', 'e-zpassny.com', 'ezpassny.com', 'ezpassiag.com'] },
  { id: 'sunpass', name: /\bsunpass\b|\bfastrak\b|\bthe toll roads\b/, tokens: ['sunpass', 'fastrak'], domains: ['sunpass.com', 'bayareafastrak.org', 'thetollroads.com'] },
  { id: 'facebook', name: /\bfacebook\b/, tokens: ['facebook'], domains: ['facebook.com', 'fb.com', 'meta.com'] },
  { id: 'ebay', name: /\bebay\b/, tokens: ['ebay'], domains: ['ebay.com'] },
];

/** Free mail providers. A "bank" writing from one of these is a warning sign. */
export const FREE_MAIL = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'aol.com', 'icloud.com', 'proton.me', 'protonmail.com', 'mail.com', 'gmx.com', 'live.com'];

export const SHORTENERS = [
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly',
  'shorturl.at', 'tiny.cc', 'rb.gy', 't.ly', 'v.gd', 's.id', 'lnkd.in', 'bl.ink', 'qr.net', 'tr.ee',
  'reurl.cc', 'shorturl.com', 'urlz.fr', 'clck.ru', 'u.to', 'x.co', 'adf.ly', 'bit.do',
];

/** Cheap or free top-level domains that scammers use a lot. Only a mild factor. */
export const RISKY_TLDS = ['xyz', 'top', 'click', 'link', 'live', 'shop', 'icu', 'vip', 'buzz', 'cfd', 'sbs', 'rest', 'tk', 'ml', 'ga', 'cf', 'gq', 'ws', 'cc', 'online', 'site', 'store'];

/** Words that real brands rarely put in an address but scam addresses do. */
export const SCAM_WORDS = [
  'login', 'signin', 'verify', 'verification', 'secure', 'security', 'account', 'acct', 'update', 'upgrade',
  'billing', 'pay', 'payment', 'payments', 'redeliver', 'redelivery', 'track', 'tracking', 'unlock', 'refund',
  'portal', 'benefits', 'claim', 'confirm', 'wallet', 'auth', 'alert', 'notice', 'support', 'helpdesk',
];
