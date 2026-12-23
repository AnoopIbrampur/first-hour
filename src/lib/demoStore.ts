import { createMemoryBackend } from '@/lib/incidents/memoryStore';
import { sampleIncidents } from '@/lib/incidents/sample';
import { createStore, type IncidentStore } from '@/lib/incidents/store';
import { localToday } from '@/lib/incidents/types';

let store: IncidentStore | undefined;

/**
 * The tour's own staff list. It lives in memory, is filled with the sample reports once per visit,
 * and never touches the browser's storage, so it cannot change real records.
 */
export function demoStore(): IncidentStore {
  if (!store) {
    store = createStore('memory', createMemoryBackend());
    // The memory backend writes at once, so the list is full before the page first reads it.
    void store.createMany(sampleIncidents(localToday()));
  }
  return store;
}
