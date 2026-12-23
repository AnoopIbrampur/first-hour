import { maskSensitive, type MaskKind } from '@/lib/privacy/mask';
import type { Incident, NewIncident } from './types';
import { isDateString, isIncidentChannel, isIncidentType } from './types';
import { createLocalBackend } from './localStore';
import { createMemoryBackend } from './memoryStore';

export type StoreErrorCode = 'corrupt' | 'newer' | 'quota' | 'unavailable' | 'not_found';

export class StoreError extends Error {
  constructor(
    readonly code: StoreErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'StoreError';
  }
}

export const NOT_SAVING_NOTICE = 'This browser is not saving. Records will be lost when you close the page.';

export type IncidentPatch = Partial<Omit<Incident, 'id' | 'createdAt'>>;

export interface IncidentStore {
  /** 'local' saves in this browser. 'memory' keeps records only until the page closes. */
  readonly kind: 'local' | 'memory';
  list(): Promise<Incident[]>;
  /** The records, and how many saved entries could not be read. Those are kept, never dropped. */
  load(): Promise<{ incidents: Incident[]; unreadable: number }>;
  get(id: string): Promise<Incident | undefined>;
  create(input: NewIncident): Promise<Incident>;
  /** Saves several reports in one write. */
  createMany(inputs: readonly NewIncident[]): Promise<Incident[]>;
  update(id: string, patch: IncidentPatch): Promise<Incident>;
  remove(id: string): Promise<void>;
  /** Removes several reports in one write. */
  removeMany(ids: readonly string[]): Promise<void>;
  /** Removes everything saved here, including entries that could not be read. */
  clear(): Promise<void>;
}

/** What a backend found: the usable reports, and saved entries that could not be read as reports. */
export interface ReadResult {
  incidents: Incident[];
  unreadable: unknown[];
}

/** Where the records live. Reads throw StoreError when the saved data cannot be used. */
export interface Backend {
  read(): ReadResult;
  /** Writes the reports and gives back the unreadable entries it was holding, unchanged. */
  write(list: Incident[], unreadable: unknown[]): void;
  /** Throws unless the saved records are really gone. */
  clear(): void;
}

export const STORAGE_KEY = 'first-hour:staff-incidents';
export const PAYLOAD_VERSION = 1;

/** Limits for typing in the form. Saved text is never cut, so hidden-number markers stay whole. */
export const MAX_LABEL = 60;
export const MAX_NOTES = 2000;
const MAX_STEPS = 200;

/** Hides likely card, account, Social Security and similar numbers. Tells which kinds were hidden. */
export function maskIncidentText<T extends { residentLabel?: string; notes?: string }>(
  fields: T,
): { fields: T; masked: MaskKind[] } {
  const masked = new Set<MaskKind>();
  const out = { ...fields };
  for (const key of ['residentLabel', 'notes'] as const) {
    const value = out[key];
    if (typeof value !== 'string') continue;
    const r = maskSensitive(value);
    r.masked.forEach((k) => masked.add(k));
    const trimmed = r.text.trim();
    if (trimmed) out[key] = trimmed as T[typeof key];
    else delete out[key];
  }
  return { fields: out, masked: [...masked] };
}

function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, MAX_STEPS) : [];
}

/** Checks one saved record. Unknown fields are dropped. Returns undefined for a record that cannot be used. */
export function normalizeIncident(raw: unknown): Incident | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id) return undefined;
  if (!isDateString(r.date) || !isIncidentType(r.type) || !isIncidentChannel(r.channel)) return undefined;
  if (r.status !== 'open' && r.status !== 'closed') return undefined;
  const incident: Incident = {
    id: r.id,
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date(0).toISOString(),
    date: r.date,
    type: r.type,
    channel: r.channel,
    status: r.status,
    stepIds: strings(r.stepIds),
    doneStepIds: strings(r.doneStepIds),
    isSample: r.isSample === true,
  };
  if (typeof r.residentLabel === 'string' && r.residentLabel) incident.residentLabel = r.residentLabel;
  if (typeof r.notes === 'string' && r.notes) incident.notes = r.notes;
  return incident;
}

/** Reads the saved text. Throws StoreError('corrupt') or ('newer') when it cannot be used. */
export function parsePayload(raw: string | null): ReadResult {
  if (raw === null || raw === '') return { incidents: [], unreadable: [] };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new StoreError('corrupt', 'The saved records could not be read.');
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new StoreError('corrupt', 'The saved records could not be read.');
  }
  const d = data as Record<string, unknown>;
  if (typeof d.version !== 'number' || !Array.isArray(d.incidents)) {
    throw new StoreError('corrupt', 'The saved records could not be read.');
  }
  if (d.version > PAYLOAD_VERSION) {
    throw new StoreError('newer', 'The saved records were made by a newer version of this page.');
  }
  const incidents: Incident[] = [];
  const unreadable: unknown[] = [];
  for (const entry of d.incidents) {
    const i = normalizeIncident(entry);
    if (i) incidents.push(i);
    else unreadable.push(entry);
  }
  return { incidents, unreadable };
}

/** Unreadable entries are written back as they were, so nothing is lost by saving. */
export function serializePayload(list: readonly Incident[], unreadable: readonly unknown[] = []): string {
  return JSON.stringify({ version: PAYLOAD_VERSION, incidents: [...list, ...unreadable] });
}

function newId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `i-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Builds the store on top of a backend. Notes and labels are always masked before saving. */
export function createStore(kind: 'local' | 'memory', backend: Backend): IncidentStore {
  const build = (input: NewIncident): Incident => {
    const { fields } = maskIncidentText(input);
    const incident = normalizeIncident({ ...fields, id: newId(), createdAt: new Date().toISOString() });
    if (!incident) throw new StoreError('corrupt', 'This report is missing a date, type or channel.');
    return incident;
  };
  return {
    kind,
    async list() {
      return backend.read().incidents;
    },
    async load() {
      const r = backend.read();
      return { incidents: r.incidents, unreadable: r.unreadable.length };
    },
    async get(id) {
      return backend.read().incidents.find((i) => i.id === id);
    },
    async create(input) {
      const { incidents, unreadable } = backend.read();
      const incident = build(input);
      backend.write([...incidents, incident], unreadable);
      return incident;
    },
    async createMany(inputs) {
      const { incidents, unreadable } = backend.read();
      const made = inputs.map(build);
      backend.write([...incidents, ...made], unreadable);
      return made;
    },
    async update(id, patch) {
      const { incidents: list, unreadable } = backend.read();
      const index = list.findIndex((i) => i.id === id);
      if (index === -1) throw new StoreError('not_found', 'That report is no longer here.');
      const { fields } = maskIncidentText(patch);
      const current = list[index] as Incident;
      const merged = { ...current, ...fields };
      // A cleared label or note is removed.
      if ('residentLabel' in patch && !fields.residentLabel) delete merged.residentLabel;
      if ('notes' in patch && !fields.notes) delete merged.notes;
      const incident = normalizeIncident({ ...merged, id, createdAt: current.createdAt });
      if (!incident) throw new StoreError('corrupt', 'This report is missing a date, type or channel.');
      const next = [...list];
      next[index] = incident;
      backend.write(next, unreadable);
      return incident;
    },
    async remove(id) {
      const { incidents, unreadable } = backend.read();
      backend.write(
        incidents.filter((i) => i.id !== id),
        unreadable,
      );
    },
    async removeMany(ids) {
      const gone = new Set(ids);
      const { incidents, unreadable } = backend.read();
      backend.write(
        incidents.filter((i) => !gone.has(i.id)),
        unreadable,
      );
    },
    async clear() {
      backend.clear();
    },
  };
}

/** Saves in this browser when it can. Otherwise keeps records in memory and says so. */
export function createIncidentStore(): IncidentStore {
  const local = createLocalBackend();
  if (local) return createStore('local', local);
  return createStore('memory', createMemoryBackend());
}
