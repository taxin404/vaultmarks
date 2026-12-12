// Best-effort persistent-storage helpers. Firefox can evict extension storage
// unless the origin is persisted; these wrappers keep that policy in one place
// and are injectable for tests.
export async function requestPersistence(nav = globalThis.navigator) {
  try {
    if (typeof nav?.storage?.persist !== 'function') return false;
    return Boolean(await nav.storage.persist());
  } catch {
    return false;
  }
}

export async function isPersisted(nav = globalThis.navigator) {
  try {
    if (typeof nav?.storage?.persisted !== 'function') return false;
    return Boolean(await nav.storage.persisted());
  } catch {
    return false;
  }
}