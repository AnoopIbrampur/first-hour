/** Public types for the message checker. The interface is fixed by the project brief. */

export type RiskLevel = 'high' | 'careful' | 'none_found';
export type InputKind = 'message' | 'call';

export interface CheckInput {
  text: string;
  kind: InputKind;
}

export type SignalGroup =
  | 'urgency'
  | 'secrecy'
  | 'payment'
  | 'credentials'
  | 'remote_access'
  | 'impersonation'
  | 'prize_refund'
  | 'investment_romance'
  | 'link'
  | 'move_app';

export interface Reason {
  group: SignalGroup;
  title: string;
  explanation: string;
  /** Exact substring of the original input: `quote === input.slice(start, end)`. */
  quote: string;
  start: number;
  end: number;
  weight: number;
}

export type Limit = 'empty' | 'too_short' | 'too_long' | 'not_english';

export interface LinkFinding {
  raw: string;
  host: string;
  notes: string[];
}

export type CheckResult =
  | {
      status: 'judged';
      level: RiskLevel;
      /** At most 4, strongest first, distinct groups preferred. */
      reasons: Reason[];
      nextStep: string;
      verify: string[];
      links: LinkFinding[];
      limits: Limit[];
    }
  | {
      status: 'cannot_judge';
      limit: 'empty' | 'too_short' | 'not_english';
      message: string;
      verify: string[];
      reasons: Reason[];
      links: LinkFinding[];
    };

export interface Detector {
  readonly id: string;
  check(input: CheckInput): Promise<CheckResult> | CheckResult;
}

/** Internal: a reason plus the id of the signal that produced it. */
export interface Hit extends Reason {
  id: string;
  /** Strong requests (gift cards, codes, remote access...) that advice to call back cannot cancel. */
  hard: boolean;
}

/** Internal: one readable rule. Patterns run on normalized (lower-case) text. */
export interface Signal {
  id: string;
  group: SignalGroup;
  title: string;
  explanation: string;
  weight: number;
  patterns: RegExp[];
  /** Skip the match when it sits in a negated clause ("we will never ask for..."). Default true. */
  negatable?: boolean;
  hard?: boolean;
  /** Only apply to one kind of input. */
  kind?: InputKind;
  /** If this matches the text around the hit, the hit is dropped. */
  exclude?: RegExp;
}
