import { addressOf, formatChecked } from '@/components/recovery/format';
import { config } from '@/config';
import { FRONT_DESK } from '@/content/frontDesk';
import { RECOVERY_STEPS, type Source } from '@/content/recovery';

export interface DeskContactText {
  kind: 'phone' | 'web';
  /** The text to print: the number as written in the recovery plan, or the web address. */
  text: string;
}

export interface DeskReportText {
  label: string;
  items: DeskContactText[];
  note?: string;
}

/** Throws when a contact is not in the recovery step, so a renamed contact fails a test, never prints blank. */
function contactText(stepId: string, label: string): DeskContactText {
  const step = RECOVERY_STEPS.find((s) => s.id === stepId);
  if (!step) throw new Error(`Front desk: no recovery step "${stepId}"`);
  const contact = step.contacts?.find((c) => c.label === label);
  if (!contact) throw new Error(`Front desk: step "${stepId}" has no contact "${label}"`);
  if (contact.phone) return { kind: 'phone', text: contact.phone };
  if (contact.url) {
    const address = addressOf(contact.url);
    // Keep the capital letters people know, such as ReportFraud.ftc.gov.
    return { kind: 'web', text: label.toLowerCase() === address ? label : address };
  }
  throw new Error(`Front desk: contact "${label}" in "${stepId}" has no phone or address`);
}

export function reportLines(): DeskReportText[] {
  return FRONT_DESK.reports.map((r) => ({
    label: r.label,
    items: r.contacts.map((c) => contactText(r.from, c)),
    ...('note' in r ? { note: r.note } : {}),
  }));
}

/** Every recovery step that the desk steps repeat, in the order they are named. */
function sourceStepsOf(): Source[] {
  const sources: Source[] = [];
  for (const desk of FRONT_DESK.steps) {
    for (const id of desk.from) {
      const step = RECOVERY_STEPS.find((s) => s.id === id);
      if (!step) throw new Error(`Front desk: no recovery step "${id}"`);
      sources.push(...step.sources);
    }
  }
  return sources;
}

/** Agencies once each in order of first use, and the oldest date any of those pages was read. */
export function sourceSummary(): { agencies: string[]; checkedOn: string } {
  const sources = sourceStepsOf();
  const agencies = [...new Set(sources.map((s) => s.agency))];
  const checkedOn = sources.map((s) => s.checkedOn).sort()[0]!;
  return { agencies, checkedOn };
}

export function sourceLine(): string {
  const { agencies, checkedOn } = sourceSummary();
  return `Steps come from: ${agencies.join(', ')}. Last checked ${formatChecked(checkedOn)}.`;
}

/** The site address as typed by hand: no https:// and no last slash. */
export function typedAddress(): string {
  return config.siteUrl.replace(/^https:\/\//, '').replace(/\/$/, '');
}

export function planUrl(): string {
  return `${config.siteUrl}#/recover`;
}
