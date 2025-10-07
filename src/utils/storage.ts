/**
 * Storage utility for Chrome extension
 */

// Keys used for storage
const STORAGE_KEYS = {
  API_KEY: 'ghl_api_key',
  THEME: 'theme',
  DEBUG_MODE: 'debug_mode',
  OVERLAY_STATE: 'overlay_state',
  LAST_SYNC: 'last_sync',
};

// Storage interface
export interface StorageData {
  [STORAGE_KEYS.API_KEY]?: string;
  [STORAGE_KEYS.THEME]?: 'light' | 'dark';
  [STORAGE_KEYS.DEBUG_MODE]?: boolean;
  [STORAGE_KEYS.OVERLAY_STATE]?: Record<string, boolean>;
  [STORAGE_KEYS.LAST_SYNC]?: string;
}

/**
 * Save data to Chrome storage
 */
export async function saveToStorage(data: Partial<StorageData>): Promise<void> {
  await chrome.storage.sync.set(data);
}

/**
 * Get data from Chrome storage
 */
export async function getFromStorage<T extends keyof StorageData>(
  keys: T[]
): Promise<Pick<StorageData, T>> {
  return chrome.storage.sync.get(keys) as Promise<Pick<StorageData, T>>;
}

/**
 * Save API key to storage
 */
export async function saveApiKey(apiKey: string): Promise<void> {
  await saveToStorage({ [STORAGE_KEYS.API_KEY]: apiKey });
}

/**
 * Get API key from storage
 */
export async function getApiKey(): Promise<string | undefined> {
  const data = await getFromStorage([STORAGE_KEYS.API_KEY]);
  return data[STORAGE_KEYS.API_KEY] as string | undefined;
}

/**
 * Save theme setting
 */
export async function saveTheme(theme: 'light' | 'dark'): Promise<void> {
  await saveToStorage({ [STORAGE_KEYS.THEME]: theme });
}

/**
 * Get theme setting
 */
export async function getTheme(): Promise<'light' | 'dark'> {
  const data = await getFromStorage([STORAGE_KEYS.THEME]);
  return (data[STORAGE_KEYS.THEME] as 'light' | 'dark') || 'light';
}

/**
 * Save debug mode setting
 */
export async function saveDebugMode(enabled: boolean): Promise<void> {
  await saveToStorage({ [STORAGE_KEYS.DEBUG_MODE]: enabled });
}

/**
 * Get debug mode setting
 */
export async function getDebugMode(): Promise<boolean> {
  const data = await getFromStorage([STORAGE_KEYS.DEBUG_MODE]);
  return !!data[STORAGE_KEYS.DEBUG_MODE];
}

/**
 * Store GHL Private Integration token in chrome.storage.sync
 */
export async function storeToken(token: string): Promise<void> {
  console.log('[Storage] storeToken called with:', token);
  await chrome.storage.sync.set({ ghl_private_token: token });
  console.log('[Storage] Token saved to chrome.storage.sync');
}

/**
 * Get GHL Private Integration token from chrome.storage.sync
 */
export async function getToken(): Promise<string | null> {
  const result = await chrome.storage.sync.get(['ghl_private_token']);
  console.log('[Storage] getToken result:', result.ghl_private_token);
  return result.ghl_private_token || null;
}

/**
 * Remove GHL Private Integration token from chrome.storage.sync
 */
export async function removeToken(): Promise<void> {
  await chrome.storage.sync.remove(['ghl_private_token']);
}

/**
 * Store overlay state for a tab
 */
export async function saveOverlayState(tabId: number, isActive: boolean): Promise<void> {
  const key = `overlay_state_${tabId}`;
  await chrome.storage.session.set({ [key]: isActive });
}

/**
 * Get overlay state for a tab
 */
export async function getOverlayState(tabId: number): Promise<boolean> {
  const key = `overlay_state_${tabId}`;
  const result = await chrome.storage.session.get([key]);
  return !!result[key];
}

/**
 * Save last sync timestamp
 */
export async function saveLastSync(timestamp: string): Promise<void> {
  await saveToStorage({ [STORAGE_KEYS.LAST_SYNC]: timestamp });
}

/**
 * Get last sync timestamp
 */
export async function getLastSync(): Promise<string | undefined> {
  const data = await getFromStorage([STORAGE_KEYS.LAST_SYNC]);
  return data[STORAGE_KEYS.LAST_SYNC] as string | undefined;
}

export const setPrivateIntegrationToken = async (token: string): Promise<void> => {
  console.log('[Storage] setPrivateIntegrationToken called with:', token);
  await chrome.storage.local.set({ privateIntegrationToken: token });
  console.log('[Storage] Token saved to chrome.storage.local');
};

export const getPrivateIntegrationToken = async (): Promise<string | null> => {
  const result = await chrome.storage.local.get('privateIntegrationToken');
  console.log('[Storage] getPrivateIntegrationToken result:', result.privateIntegrationToken);
  return result.privateIntegrationToken || null;
};

// Add this function to match what auth.ts is trying to use
export const saveToken = async (token: string): Promise<void> => {
  return storeToken(token);
}; 