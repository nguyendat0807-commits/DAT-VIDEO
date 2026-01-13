/**
 * API Key Service
 * Manages multiple Gemini API keys in localStorage with automatic rotation on failure
 */

const STORAGE_KEY = 'gemini_api_keys';
const ACTIVE_INDEX_KEY = 'gemini_active_key_index';

export interface ApiKeyInfo {
    key: string;
    addedAt: number;
}

/**
 * Get all stored API keys from localStorage
 */
export const getApiKeys = (): ApiKeyInfo[] => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return [];
        return JSON.parse(stored);
    } catch {
        return [];
    }
};

/**
 * Save API keys to localStorage
 */
const saveApiKeys = (keys: ApiKeyInfo[]): void => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
};

/**
 * Add a new API key
 */
export const addApiKey = (key: string): boolean => {
    const trimmedKey = key.trim();
    if (!trimmedKey) return false;

    const keys = getApiKeys();
    // Check for duplicate
    if (keys.some(k => k.key === trimmedKey)) return false;

    keys.push({
        key: trimmedKey,
        addedAt: Date.now()
    });
    saveApiKeys(keys);

    // If this is the first key, set it as active
    if (keys.length === 1) {
        setActiveKeyIndex(0);
    }

    return true;
};

/**
 * Remove an API key by index
 */
export const removeApiKey = (index: number): void => {
    const keys = getApiKeys();
    if (index < 0 || index >= keys.length) return;

    keys.splice(index, 1);
    saveApiKeys(keys);

    // Adjust active index if needed
    const activeIndex = getActiveKeyIndex();
    if (keys.length === 0) {
        localStorage.removeItem(ACTIVE_INDEX_KEY);
    } else if (activeIndex >= keys.length) {
        setActiveKeyIndex(keys.length - 1);
    } else if (index < activeIndex) {
        setActiveKeyIndex(activeIndex - 1);
    }
};

/**
 * Get the index of the currently active key
 */
export const getActiveKeyIndex = (): number => {
    try {
        const stored = localStorage.getItem(ACTIVE_INDEX_KEY);
        if (stored === null) return 0;
        return parseInt(stored, 10);
    } catch {
        return 0;
    }
};

/**
 * Set the active key index
 */
export const setActiveKeyIndex = (index: number): void => {
    localStorage.setItem(ACTIVE_INDEX_KEY, String(index));
};

/**
 * Get the currently active API key
 */
export const getActiveKey = (): string | null => {
    const keys = getApiKeys();
    if (keys.length === 0) return null;

    const activeIndex = getActiveKeyIndex();
    const safeIndex = Math.min(activeIndex, keys.length - 1);
    return keys[safeIndex]?.key || null;
};

/**
 * Rotate to the next available API key
 * Returns true if successfully rotated, false if no more keys available
 */
export const rotateToNextKey = (): boolean => {
    const keys = getApiKeys();
    if (keys.length <= 1) return false;

    const currentIndex = getActiveKeyIndex();
    const nextIndex = (currentIndex + 1) % keys.length;

    // Check if we've cycled through all keys
    if (nextIndex === 0) {
        // We've tried all keys, but let's try the first one anyway
        setActiveKeyIndex(nextIndex);
        console.warn('All API keys have been tried. Rotating back to first key.');
        return true;
    }

    setActiveKeyIndex(nextIndex);
    console.log(`Rotated to API key index ${nextIndex}`);
    return true;
};

/**
 * Mask an API key for display (e.g., "AIza...xyz")
 */
export const maskApiKey = (key: string): string => {
    if (!key || key.length < 10) return '****';
    return `${key.slice(0, 4)}...${key.slice(-4)}`;
};

/**
 * Check if there are any API keys configured
 */
export const hasApiKeys = (): boolean => {
    return getApiKeys().length > 0;
};

/**
 * Clear all API keys (for testing/reset purposes)
 */
export const clearAllApiKeys = (): void => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(ACTIVE_INDEX_KEY);
};
