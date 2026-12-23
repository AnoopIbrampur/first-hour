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
  get(id: string): Promise<Incident | undefined>;
  create(input: NewIncident): Promise<Incident>;
  update(id: string, patch: IncidentPatch): Promise<Incident>;
  remove(id: string): Promise<void>;
  clear(): Promise<void>;
}

/** Where the records live. Reads throw StoreError when the saved data cannot be used. */
export interface Backend {
  read(): Incident[];
  write(list: Incident[]): void;
  clear(): void;
}

export const STORAGE_KEY = 'first-hour:staff-incidents';
export const PAYLOAD_VERSION = 1;

const MAX_TEXT = 2000;
const MAX_LABEL = 60;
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
    const r = maskSensitive(value.slice(0, key === 'notes' ? MAX_TEXT : MAX_LABEL));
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
export function parsePayload(raw: string | null): Incident[] {
  if (raw === null || raw === '') return [];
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
  return d.incidents.map(normalizeIncident).filter((i): i is Incident => i !== undefined);
}

export function serializePayload(list: readonly Incident[]): string {
  return JSON.stringify({ version: PAYLOAD_VERSION, incidents: list });
}

function newId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `i-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Builds the store on top of a backend. Notes and labels are always masked before saving. */
export function createStore(kind: 'local' | 'memory', backend: Backend): IncidentStore {
  const save = (list: Incident[]) => backend.write(list);
  return {
    kind,
    async list() {
      return backend.read();
    },
    async get(id) {
      return backend.read().find((i) => i.id === id);
    },
    async create(input) {
      const list = backend.read();
      const { fields } = maskIncidentText(input);
      const incident = normalizeIncident({ ...fields, id: newId(), createdAt: new Date().toISOString() });
      if (!incident) throw new StoreError('corrupt', 'This report is missing a date, type or channel.');
      save([...list, incident]);
      return incident;
    },
    async update(id, patch) {
      const list = backend.read();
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
      save(next);
      return incident;
    },
    async remove(id) {
      const list = backend.read();
      save(list.filter((i) => i.id !== id));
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
