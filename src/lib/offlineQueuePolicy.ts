import type { TableName } from './offlineDb';

/**
 * Only non-financial, last-write-wins records may be queued while offline.
 * Sales, receipts, payments, sessions, stock, shifts, expenses, prices and
 * settings always need a live server confirmation (they go through RPCs
 * with server-side idempotency), so they are never queued.
 */
export const QUEUEABLE_TABLES: readonly TableName[] = ['profiles', 'categories', 'devices'];

export function canQueueOffline(table: string): boolean {
  return (QUEUEABLE_TABLES as readonly string[]).includes(table);
}

export const MAX_SYNC_ATTEMPTS = 5;

export interface QueueItemState {
  table: string;
  attempts?: number;
}

/** Whether a stored change may be replayed now. Blocked items are kept, never dropped. */
export function shouldReplay(item: QueueItemState): boolean {
  return canQueueOffline(item.table) && (item.attempts ?? 0) < MAX_SYNC_ATTEMPTS;
}

export const ONLINE_REQUIRED_MESSAGE = 'هذه العملية تحتاج اتصالاً بالإنترنت ولم تُحفظ';
