export const RELOAD_KEY = 'chunk-reload-at';
export const RELOAD_WINDOW_MS = 60_000;

/**
 * Decide whether a stale-chunk error may trigger a reload.
 * At most one reload per minute per tab, so a permanently missing file
 * can never cause a reload loop.
 */
export function shouldReloadForStaleChunk(storage: Pick<Storage, 'getItem' | 'setItem'>, now = Date.now()): boolean {
  const last = Number(storage.getItem(RELOAD_KEY) || 0);
  if (last && now - last < RELOAD_WINDOW_MS) return false;
  storage.setItem(RELOAD_KEY, String(now));
  return true;
}

export function isStaleChunkError(reason: unknown): boolean {
  const msg = String((reason as Error)?.message || reason || '');
  return /dynamically imported module|Importing a module script failed|Failed to fetch dynamically/i.test(msg);
}
