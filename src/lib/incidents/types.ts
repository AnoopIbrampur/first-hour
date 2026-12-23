export const INCIDENT_TYPES = [
  'bank',
  'government',
  'tech_support',
  'family_emergency',
  'delivery',
  'prize',
  'romance',
  'investment',
  'medicare_health',
  'other',
] as const;
export type IncidentType = (typeof INCIDENT_TYPES)[number];

export const INCIDENT_CHANNELS = [
  'phone',
  'text',
  'email',
  'mail',
  'in_person',
  'social_media',
  'computer_popup',
  'other',
] as const;
export type IncidentChannel = (typeof INCIDENT_CHANNELS)[number];

export type IncidentStatus = 'open' | 'closed';

export interface Incident {
  id: string;
  /** ISO time the record was made. */
  createdAt: string;
  /** Local calendar date the report is about, YYYY-MM-DD. */
  date: string;
  type: IncidentType;
  channel: IncidentChannel;
  status: IncidentStatus;
  residentLabel?: string;
  notes?: string;
  /** Ids of the recovery steps that were planned. Only ids, never text. */
  stepIds: string[];
  doneStepIds: string[];
  isSample: boolean;
}

/** What a person fills in. The store adds the id and the creation time. */
export type NewIncident = Omit<Incident, 'id' | 'createdAt'>;

export const TYPE_LABELS: Record<IncidentType, string> = {
  bank: 'Bank or card company',
  government: 'Government',
  tech_support: 'Tech support',
  family_emergency: 'Family emergency',
  delivery: 'Delivery',
  prize: 'Prize or lottery',
  romance: 'Romance',
  investment: 'Investment',
  medicare_health: 'Medicare or health',
  other: 'Other',
};

export const CHANNEL_LABELS: Record<IncidentChannel, string> = {
  phone: 'Phone',
  text: 'Text message',
  email: 'Email',
  mail: 'Mail',
  in_person: 'In person',
  social_media: 'Social media',
  computer_popup: 'Computer pop-up',
  other: 'Other',
};

/** Reads after "by", "on" or "in", such as "by phone". */
export const CHANNEL_PHRASES: Record<IncidentChannel, string> = {
  phone: 'by phone',
  text: 'by text message',
  email: 'by email',
  mail: 'by mail',
  in_person: 'in person',
  social_media: 'on social media',
  computer_popup: 'in a computer pop-up',
  other: 'by another way',
};

export const STATUS_LABELS: Record<IncidentStatus, string> = { open: 'Open', closed: 'Closed' };

export function isIncidentType(v: unknown): v is IncidentType {
  return typeof v === 'string' && (INCIDENT_TYPES as readonly string[]).includes(v);
}
export function isIncidentChannel(v: unknown): v is IncidentChannel {
  return typeof v === 'string' && (INCIDENT_CHANNELS as readonly string[]).includes(v);
}

/** Local calendar date as YYYY-MM-DD. Never uses UTC, so late evening stays on the same day. */
export function localDateString(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today's local calendar date, read from the clock each time. */
export function localToday(): string {
  return localDateString(new Date());
}

function ymd(date: string): [number, number, number] {
  const [y = 0, m = 1, d = 1] = date.split('-').map(Number);
  return [y, m, d];
}

export function isDateString(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = ymd(v);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** Whole days from `a` to `b` (positive when b is later). Uses local calendar days. */
export function dayDiff(a: string, b: string): number {
  const [ay, am, ad] = ymd(a);
  const [by, bm, bd] = ymd(b);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = ymd(date);
  return localDateString(new Date(y, m - 1, d + days));
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** "December 22, 2026" */
export function formatDate(date: string): string {
  const [y, m, d] = ymd(date);
  return `${MONTHS[m - 1] ?? ''} ${d}, ${y}`;
}

/** "December 2026" from "2026-12" */
export function formatMonth(month: string): string {
  const [y, m] = ymd(`${month}-01`);
  return `${MONTHS[m - 1] ?? ''} ${y}`;
}
