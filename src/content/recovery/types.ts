/** What the person tells us. Nothing here identifies anyone. */
export type Safety = 'danger' | 'in_contact' | 'neither';

export type EventId =
  | 'clicked_link'
  | 'shared_password'
  | 'shared_code'
  | 'remote_access'
  | 'shared_ssn_medicare'
  | 'shared_card_bank'
  | 'sent_money'
  /** Something happened but the person is unsure what. Treated with care, not as "nothing". */
  | 'not_sure';

export type PaymentMethod =
  | 'card'
  | 'bank_transfer'
  | 'payment_app'
  | 'gift_card'
  | 'crypto'
  | 'cash_check';

export type When = 'within_hour' | 'today' | 'this_week' | 'earlier';

export type Helper = 'self' | 'family' | 'staff';

export interface Answers {
  safety: Safety;
  events: EventId[];
  /** Only meaningful when `events` includes `sent_money`. */
  payments: PaymentMethod[];
  when: When;
  helper: Helper;
}

export type Phase = 'now' | 'hour' | 'today' | 'week';

/**
 * Used to keep money and account steps ahead of paperwork.
 * `danger` and `contact` always lead.
 */
export type StepKind = 'danger' | 'contact' | 'money' | 'access' | 'evidence' | 'protect' | 'report';

export interface Source {
  agency: 'FTC' | 'IdentityTheft.gov' | 'FBI IC3' | 'CFPB' | 'SSA' | 'Medicare' | 'CISA';
  title: string;
  sourceUrl: string;
  /** Date the page was actually opened and read, as YYYY-MM-DD. */
  checkedOn: string;
}

/** An official phone number or website, copied from the step's own source. */
export interface OfficialContact {
  label: string;
  phone?: string;
  url?: string;
}

export type ScriptId = 'bank' | 'wire_company' | 'payment_app' | 'gift_card' | 'crypto';

/**
 * A step applies when every condition that is present matches.
 * `anyOf` matches when at least one listed event or payment method was chosen.
 */
export interface StepCondition {
  safety?: Safety[];
  anyOf?: {
    events?: EventId[];
    payments?: PaymentMethod[];
    /** Matches when money was sent but nobody knows how. */
    unknownPayment?: true;
  };
  unlessEvents?: EventId[];
  unlessWhen?: When[];
  helper?: Helper[];
}

/** A point inside a step that only shows when its own condition matches. */
export interface StepPoint {
  text: string;
  condition?: StepCondition;
  /** Never left off the paper plan. For warnings that stop a call to the scammer or another payment. */
  alwaysPrint?: true;
  /** Needed when the point relies on a page the step does not already cite. */
  source?: Source;
}

/**
 * One action, even when several events lead to it. A call to the bank is a single step
 * whose points grow with what happened, so nobody is told to call the bank three times.
 */
export interface RecoveryStep {
  id: string;
  phase: Phase;
  /** Order inside the phase. Lower comes first. */
  order: number;
  kind: StepKind;
  action: string;
  reason: string;
  points?: StepPoint[];
  condition?: StepCondition;
  contacts?: OfficialContact[];
  scriptId?: ScriptId;
  sources: [Source, ...Source[]];
}

export interface CallScript {
  id: ScriptId;
  title: string;
  /** How to find a number that did not come from the scammer. */
  findNumber: string;
  /** Lines to read aloud. `____` marks a blank to fill in. */
  lines: string[];
  /** Questions to ask before hanging up. */
  askBeforeHangingUp: string[];
  sources: [Source, ...Source[]];
}
