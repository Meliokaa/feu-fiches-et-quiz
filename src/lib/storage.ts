// Safe localStorage wrapper: falls back to memory when storage is blocked or full.
const PREFIX = "revision-pompiers:v1:";
const memory = new Map<string, string>();

function getStore(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    const s = window.localStorage;
    const probe = PREFIX + "__probe";
    s.setItem(probe, "1");
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function readJSON<T>(key: string, fallback: T): T {
  const full = PREFIX + key;
  let raw: string | null = null;
  try {
    const store = getStore();
    raw = store ? store.getItem(full) : (memory.get(full) ?? null);
  } catch {
    raw = memory.get(full) ?? null;
  }
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  const full = PREFIX + key;
  const raw = JSON.stringify(value);
  try {
    const store = getStore();
    if (store) {
      store.setItem(full, raw);
      return true;
    }
  } catch {
    // quota or privacy mode: fall through to memory
  }
  memory.set(full, raw);
  return false;
}
