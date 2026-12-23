import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createIncidentStore, createStore, maskIncidentText, STORAGE_KEY, StoreError } from './store';
import type { IncidentStore } from './store';
import { createMemoryBackend } from './memoryStore';
import { createLocalBackend } from './localStore';
import type { NewIncident } from './types';

const base: NewIncident = {
  date: '2026-12-20',
  type: 'tech_support',
  channel: 'phone',
  status: 'open',
  stepIds: ['a', 'b', 'c'],
  doneStepIds: ['a'],
  isSample: false,
};

function useFakeStorage(factory: () => Storage) {
  Object.defineProperty(window, 'localStorage', { value: factory(), configurable: true });
}

const realStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  if (realStorage) Object.defineProperty(window, 'localStorage', realStorage);
});

function contract(name: string, make: () => IncidentStore) {
  describe(`${name} store`, () => {
    it('creates, lists, gets, updates, removes and clears', async () => {
      const store = make();
      expect(await store.list()).toEqual([]);
      const a = await store.create(base);
      const b = await store.create({ ...base, date: '2026-12-21', type: 'bank' });
      expect(a.id).not.toBe(b.id);
      expect(await store.list()).toHaveLength(2);
      expect((await store.get(a.id))?.type).toBe('tech_support');
      expect(await store.get('nope')).toBeUndefined();

      const updated = await store.update(a.id, { status: 'closed', doneStepIds: ['a', 'b'] });
      expect(updated.status).toBe('closed');
      expect(updated.createdAt).toBe(a.createdAt);
      expect((await store.get(a.id))?.doneStepIds).toEqual(['a', 'b']);

      await store.remove(a.id);
      expect((await store.list()).map((i) => i.id)).toEqual([b.id]);
      await store.clear();
      expect(await store.list()).toEqual([]);
    });

    it('rejects an update for a missing record', async () => {
      const store = make();
      await expect(store.update('missing', { status: 'closed' })).rejects.toMatchObject({ code: 'not_found' });
    });

    it('hides sensitive numbers in notes and labels before saving', async () => {
      const store = make();
      const saved = await store.create({
        ...base,
        residentLabel: 'Room 4',
        notes: 'Gave card 4111 1111 1111 1111 and SSN 123-45-6789.',
      });
      expect(saved.notes).not.toContain('4111');
      expect(saved.notes).not.toContain('123-45-6789');
      expect(saved.notes).toContain('[card number hidden]');
      const edited = await store.update(saved.id, { notes: 'password: hunter22x' });
      expect(edited.notes).toContain('[password hidden]');
    });

    it('removes a label or note that was cleared', async () => {
      const store = make();
      const saved = await store.create({ ...base, residentLabel: 'B.T.', notes: 'hello' });
      const edited = await store.update(saved.id, { residentLabel: undefined, notes: '' });
      expect(edited.residentLabel).toBeUndefined();
      expect(edited.notes).toBeUndefined();
    });

    it('does not share state between a returned record and the store', async () => {
      const store = make();
      const saved = await store.create(base);
      saved.stepIds.push('zzz');
      expect((await store.get(saved.id))?.stepIds).toEqual(['a', 'b', 'c']);
    });
  });
}

contract('memory', () => createStore('memory', createMemoryBackend()));
contract('local', () => {
  const backend = createLocalBackend();
  if (!backend) throw new Error('jsdom should provide localStorage');
  return createStore('local', backend);
});

describe('maskIncidentText', () => {
  it('reports what was hidden and trims empty text', () => {
    const r = maskIncidentText({ residentLabel: '   ', notes: 'The code is 123456' });
    expect(r.masked).toContain('code');
    expect(r.fields.residentLabel).toBeUndefined();
    expect(r.fields.notes).toContain('[code hidden]');
  });
  it('reports nothing for plain text', () => {
    expect(maskIncidentText({ notes: 'Caller said there was a virus.' }).masked).toEqual([]);
  });
});

describe('local store storage', () => {
  it('writes a versioned payload', async () => {
    const store = createIncidentStore();
    expect(store.kind).toBe('local');
    await store.create(base);
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '');
    expect(raw.version).toBe(1);
    expect(raw.incidents).toHaveLength(1);
  });

  it('keeps records across new store objects', async () => {
    await createIncidentStore().create(base);
    expect(await createIncidentStore().list()).toHaveLength(1);
  });

  it('ignores unknown fields and drops unusable records', async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        future: true,
        incidents: [
          { ...base, id: 'x1', createdAt: '2026-12-20T10:00:00.000Z', extra: 'ignored', secret: 1 },
          { id: 'bad', date: 'nonsense' },
          'junk',
        ],
      }),
    );
    const list = await createIncidentStore().list();
    expect(list).toHaveLength(1);
    expect(list[0]).not.toHaveProperty('extra');
    expect(list[0]?.id).toBe('x1');
  });

  it('reports corrupt JSON with a readable error, and clear recovers', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    const store = createIncidentStore();
    await expect(store.list()).rejects.toMatchObject({ code: 'corrupt', message: expect.stringMatching(/could not be read/) });
    await expect(store.create(base)).rejects.toBeInstanceOf(StoreError);
    // The bad data is still there until the person clears it.
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{not json');
    await store.clear();
    expect(await store.list()).toEqual([]);
    await store.create(base);
    expect(await store.list()).toHaveLength(1);
  });

  it('treats a payload of the wrong shape as corrupt', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([1, 2]));
    await expect(createIncidentStore().list()).rejects.toMatchObject({ code: 'corrupt' });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ incidents: [] }));
    await expect(createIncidentStore().list()).rejects.toMatchObject({ code: 'corrupt' });
  });

  it('refuses a newer version instead of overwriting it', async () => {
    const newer = JSON.stringify({ version: 2, incidents: [] });
    window.localStorage.setItem(STORAGE_KEY, newer);
    const store = createIncidentStore();
    await expect(store.list()).rejects.toMatchObject({ code: 'newer' });
    await expect(store.create(base)).rejects.toMatchObject({ code: 'newer' });
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(newer);
  });

  it('reports a full browser as a quota error and keeps the old records', async () => {
    const data = new Map<string, string>();
    let full = false;
    const fake = {
      getItem: (k: string) => data.get(k) ?? null,
      removeItem: (k: string) => void data.delete(k),
      setItem: (k: string, v: string) => {
        if (full && k === STORAGE_KEY) throw new DOMException('full', 'QuotaExceededError');
        data.set(k, v);
      },
      clear: () => data.clear(),
    } as unknown as Storage;
    useFakeStorage(() => fake);
    const store = createIncidentStore();
    expect(store.kind).toBe('local');
    await store.create(base);
    full = true;
    await expect(store.create(base)).rejects.toMatchObject({ code: 'quota' });
    expect(await store.list()).toHaveLength(1);
  });
});

describe('blocked storage', () => {
  it('falls back to memory, which still works for the visit', async () => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
      configurable: true,
    });
    const store = createIncidentStore();
    expect(store.kind).toBe('memory');
    await store.create(base);
    expect(await store.list()).toHaveLength(1);
  });

  it('falls back to memory when every write throws', () => {
    useFakeStorage(
      () =>
        ({
          getItem: () => null,
          removeItem: () => {},
          setItem: () => {
            throw new DOMException('full', 'QuotaExceededError');
          },
        }) as unknown as Storage,
    );
    expect(createIncidentStore().kind).toBe('memory');
  });
});
