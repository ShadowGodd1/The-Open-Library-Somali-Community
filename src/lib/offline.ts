const OFFLINE_KEY = "olsc:offline";

export function loadOfflineCodes(): string[] {
  try {
    const raw = window.localStorage.getItem(OFFLINE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === "string") : [];
  } catch {
    return [];
  }
}

export function saveOfflineCodes(codes: string[]): void {
  try {
    window.localStorage.setItem(OFFLINE_KEY, JSON.stringify(codes));
  } catch {
    // Storage may be unavailable (private mode, quota); the session still works.
  }
}

/** Store the item's API record in the service-worker cache so it can be opened offline. */
export async function cacheItemForOffline(code: string): Promise<void> {
  try {
    if (!("caches" in window)) return;
    const url = `/api/items/${encodeURIComponent(code)}`;
    const response = await fetch(url);
    if (response.ok) {
      const cache = await caches.open("olsc-api-v1");
      await cache.put(url, response.clone());
    }
  } catch {
    // The full catalogue is already bundled in the app shell, so offline reading still works.
  }
}

export async function uncacheItem(code: string): Promise<void> {
  try {
    if (!("caches" in window)) return;
    const cache = await caches.open("olsc-api-v1");
    await cache.delete(`/api/items/${encodeURIComponent(code)}`);
  } catch {
    // Ignore cache errors.
  }
}

export function isStandalone(): boolean {
  try {
    return window.matchMedia("(display-mode: standalone)").matches;
  } catch {
    return false;
  }
}
