const fallbackStore = new Map<string, string>();

function getWebStorage(): Storage | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors (e.g. restricted iframe/private mode)
  }
  return null;
}

export async function getItemAsync(key: string): Promise<string | null> {
  const storage = getWebStorage();
  if (storage) {
    try {
      return storage.getItem(key);
    } catch {
      return fallbackStore.get(key) ?? null;
    }
  }
  return fallbackStore.get(key) ?? null;
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  const storage = getWebStorage();
  if (storage) {
    try {
      storage.setItem(key, value);
      return;
    } catch {
      fallbackStore.set(key, value);
      return;
    }
  }
  fallbackStore.set(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  const storage = getWebStorage();
  if (storage) {
    try {
      storage.removeItem(key);
      return;
    } catch {
      fallbackStore.delete(key);
      return;
    }
  }
  fallbackStore.delete(key);
}
