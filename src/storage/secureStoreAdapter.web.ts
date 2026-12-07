const webSessionStore = new Map<string, string>();

export async function getItemAsync(key: string): Promise<string | null> {
  return webSessionStore.get(key) ?? null;
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  webSessionStore.set(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  webSessionStore.delete(key);
}
