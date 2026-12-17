import type { AuthUser } from "./api";

const AUTH_KEY = "olsc:auth";

export interface StoredSession {
  token: string;
  user: AuthUser;
}

export function readAuthSession(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: unknown; user?: Partial<AuthUser> };
    if (typeof parsed.token === "string" && parsed.user && typeof parsed.user.id === "string") {
      return { token: parsed.token, user: parsed.user as AuthUser };
    }
  } catch {
    // Ignore malformed storage.
  }
  return null;
}

export function saveAuthSession(session: StoredSession): void {
  try {
    window.localStorage.setItem(AUTH_KEY, JSON.stringify(session));
  } catch {
    // Session still works in memory.
  }
  try {
    window.dispatchEvent(new Event("olsc:auth-change"));
  } catch {
    // Ignore environments without event dispatch.
  }
}

export function clearAuthSession(): void {
  try {
    window.localStorage.removeItem(AUTH_KEY);
  } catch {
    // Ignore storage errors.
  }
  try {
    window.dispatchEvent(new Event("olsc:auth-change"));
  } catch {
    // Ignore environments without event dispatch.
  }
}
