import { httpClient } from '@/core/lib/axios';
import { useOfflineQueueStore } from '@/core/store/offlineQueue.store';
import { useShopStore } from '@/core/store/shop.store';
import type { ApiResponse } from '@/types/common';
import type { SyncPushResponse } from '@/types/pos';

const MAX_SYNC_BATCH_SIZE = 100;

export interface SyncRunResult {
  pushed: number;
  duplicates: number;
  conflicts: number;
  errors: number;
  serverTime: string | null;
}

let inFlightSync: Promise<SyncRunResult> | null = null;

/**
 * Single-flight offline sync engine:
 * 1. Pushes queued offline invoices (`POST /sync/push`, max 100 per batch)
 * 2. Removes synced / duplicate_ignored entries; marks conflict/error cleanly
 * 3. Pulls latest server cursor (`GET /sync/pull?since=`)
 */
export async function runPosSync(): Promise<SyncRunResult> {
  if (inFlightSync) return inFlightSync;

  const task = (async (): Promise<SyncRunResult> => {
    const queue = useOfflineQueueStore.getState();
    const shopState = useShopStore.getState();
    const shopId = shopState.activeShop?.id;
    if (!shopId) {
      return { pushed: 0, duplicates: 0, conflicts: 0, errors: 0, serverTime: null };
    }

    const pending = queue.invoices
      .filter((it) => it.shopId === shopId && (it.status === 'pending' || it.status === 'error'))
      .slice(0, MAX_SYNC_BATCH_SIZE);

    queue.setSyncing(true);
    let pushed = 0;
    let duplicates = 0;
    let conflicts = 0;
    let errors = 0;
    let serverTime: string | null = null;

    try {
      if (pending.length > 0) {
        pending.forEach((it) => queue.markInvoiceStatus(it.clientSyncId, 'syncing'));

        const res = await httpClient.post<ApiResponse<SyncPushResponse>>('/sync/push', {
          invoices: pending.map((it) => ({
            client_sync_id: it.clientSyncId,
            payload: {
              ...it.payload,
              client_sync_id: it.clientSyncId,
            },
          })),
        });

        const data = res.data.data;
        serverTime = data.server_time;
        pushed = data.synced_count;
        duplicates = data.duplicate_count;
        conflicts = data.conflict_count;
        errors = data.error_count;

        for (const item of data.results) {
          if (item.status === 'synced' || item.status === 'duplicate_ignored') {
            queue.removeInvoice(item.client_id);
          } else if (item.status === 'conflict') {
            queue.markInvoiceStatus(item.client_id, 'conflict', item.error ?? 'Version conflict');
          } else {
            queue.markInvoiceStatus(item.client_id, 'error', item.error ?? 'Sync failed');
          }
        }
      }

      const since = shopState.lastSyncCursor;
      const pullRes = await httpClient.get<ApiResponse<{ server_time: string }>>('/sync/pull', {
        params: since ? { since } : undefined,
      });
      if (pullRes.data.data?.server_time) {
        serverTime = pullRes.data.data.server_time;
        shopState.setLastSyncCursor(serverTime);
      }
      queue.setLastSyncedAt(new Date().toISOString());
    } catch {
      pending.forEach((it) => queue.markInvoiceStatus(it.clientSyncId, 'error', 'Network error'));
      errors += pending.length;
    } finally {
      queue.setSyncing(false);
    }

    return { pushed, duplicates, conflicts, errors, serverTime };
  })();

  inFlightSync = task;
  try {
    return await task;
  } finally {
    inFlightSync = null;
  }
}
