/** Lokaler Speicher im Browser (IndexedDB). Nichts verlässt das Gerät. */
import { openDB, type IDBPDatabase } from 'idb';

export const STORES = ['einstellungen', 'pflanzen', 'raeume'] as const;
export type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBPDatabase> | null = null;

function db(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB('katzengruen', 1, {
      upgrade(d) {
        for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s);
      },
    });
  }
  return dbPromise;
}

export async function lese<T>(store: StoreName, key: string): Promise<T | undefined> {
  return (await db()).get(store, key) as Promise<T | undefined>;
}

export async function schreibe<T>(store: StoreName, key: string, wert: T): Promise<void> {
  await (await db()).put(store, wert, key);
}

export async function loesche(store: StoreName, key: string): Promise<void> {
  await (await db()).delete(store, key);
}

export async function alle<T>(store: StoreName): Promise<Record<string, T>> {
  const d = await db();
  const tx = d.transaction(store);
  const out: Record<string, T> = {};
  let c = await tx.store.openCursor();
  while (c) {
    out[String(c.key)] = c.value as T;
    c = await c.continue();
  }
  return out;
}

export async function ersetzeAlles(daten: Record<StoreName, Record<string, unknown>>): Promise<void> {
  const d = await db();
  const tx = d.transaction([...STORES], 'readwrite');
  for (const s of STORES) {
    const st = tx.objectStore(s);
    await st.clear();
    for (const [k, v] of Object.entries(daten[s] ?? {})) await st.put(v, k);
  }
  await tx.done;
}

/** Bittet den Browser, die Daten nicht automatisch zu löschen. */
export async function dauerhaftAnfragen(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
