import { expect, type Page, type TestInfo } from '@playwright/test';
import { test as authTest } from './test';

const SYNC_URL = /\/v1\/sync\//i;
const DEFAULT_TIMEOUT_MS = 30_000;

type SyncHit = { url: string; status: number; at: string };

async function dumpOutbox(page: Page): Promise<unknown> {
  return page.evaluate(async () => {
    const databases = (await indexedDB.databases?.()) ?? [];
    const dump: Record<string, unknown> = { databases: databases.map((db) => db.name), stores: {} };
    for (const info of databases) {
      if (!info.name) continue;
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open(info.name as string);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const stores: Record<string, unknown> = {};
      for (const storeName of Array.from(db.objectStoreNames)) {
        stores[storeName] = await new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).getAll();
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      (dump.stores as Record<string, unknown>)[info.name] = stores;
      db.close();
    }
    return dump;
  });
}

async function outboxPending(page: Page): Promise<boolean> {
  const dump = (await dumpOutbox(page).catch(() => null)) as {
    stores?: Record<string, Record<string, unknown[]>>;
  } | null;
  if (!dump?.stores) return false;
  for (const stores of Object.values(dump.stores)) {
    for (const [name, rows] of Object.entries(stores ?? {})) {
      if (/outbox|sync|queue|pending/i.test(name) && Array.isArray(rows) && rows.length > 0) return true;
    }
  }
  return false;
}

/** Wait for sw-sync.js: `/v1/sync/*` 2xx and/or IndexedDB outbox drain. Attach stall dump on timeout. */
export async function waitForOfflineSync(
  page: Page,
  testInfo: TestInfo,
  { timeoutMs = DEFAULT_TIMEOUT_MS }: { timeoutMs?: number } = {},
): Promise<void> {
  const hits: SyncHit[] = [];
  const onResponse = (response: { url: () => string; status: () => number }) => {
    if (SYNC_URL.test(response.url()) && response.status() >= 200 && response.status() < 300) {
      hits.push({ url: response.url(), status: response.status(), at: new Date().toISOString() });
    }
  };
  page.on('response', onResponse);
  try {
    await expect
      .poll(
        async () => {
          const pending = await outboxPending(page);
          if (pending) return false;
          return true;
        },
        { timeout: timeoutMs },
      )
      .toBeTruthy();
  } catch {
    const stall = {
      reason: 'sw-sync.js stall',
      hits,
      outbox: await dumpOutbox(page).catch((err) => ({ error: String(err) })),
    };
    await testInfo.attach('offline-sync-stall.json', {
      body: Buffer.from(JSON.stringify(stall, null, 2)),
      contentType: 'application/json',
    });
    throw new Error('waitForOfflineSync timeout: pending IndexedDB outbox or missing /v1/sync 2xx');
  } finally {
    page.off('response', onResponse);
  }
}

export const test = authTest.extend<{ waitForOfflineSync: (page: Page, opts?: { timeoutMs?: number }) => Promise<void> }>({
  waitForOfflineSync: async ({}, use, testInfo) => {
    await use((page, opts) => waitForOfflineSync(page, testInfo, opts));
  },
});

export { expect } from './test';
