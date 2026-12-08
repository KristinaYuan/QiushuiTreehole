const DB_NAME = 'qiushui-treehole-assets';
const STORE_NAME = 'assets';
const BACKGROUND_KEY = 'custom-background';
const LEGACY_STORAGE_KEY = 'qiushui-custom-background';
const LEGACY_DATA_URL_PATTERN = /^data:image\/(webp|jpeg);base64,/;

function openAssetDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
            reject(new Error('IndexedDB unavailable'));
            return;
        }
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains(STORE_NAME)) {
                request.result.createObjectStore(STORE_NAME);
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
    });
}

async function readDbAsset(key: string): Promise<Blob | null> {
    const db = await openAssetDb();
    try {
        return await new Promise<Blob | null>((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const req = tx.objectStore(STORE_NAME).get(key);
            req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
            req.onerror = () => reject(req.error ?? new Error('Failed to read background'));
        });
    } finally {
        db.close();
    }
}

async function writeDbAsset(key: string, value: Blob | null): Promise<void> {
    const db = await openAssetDb();
    try {
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            const store = tx.objectStore(STORE_NAME);
            if (value === null) store.delete(key);
            else store.put(value, key);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error ?? new Error('Failed to write background'));
        });
    } finally {
        db.close();
    }
}

function dataUrlToBlob(dataUrl: string): Blob {
    const [header, encoded] = dataUrl.split(',', 2);
    const mimeMatch = header.match(/^data:([^;]+);base64$/);
    const mime = mimeMatch?.[1] ?? 'image/jpeg';
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
}

function blobToDataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(reader.error ?? new Error('Failed to encode image'));
        reader.readAsDataURL(blob);
    });
}

export async function loadCustomBackgroundUrl(): Promise<string | null> {
    let legacyDataUrl: string | null = null;
    try {
        const stored = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (stored && LEGACY_DATA_URL_PATTERN.test(stored)) legacyDataUrl = stored;
    } catch {
        // Ignore storage read errors.
    }

    try {
        const storedBlob = await readDbAsset(BACKGROUND_KEY);
        if (storedBlob) return URL.createObjectURL(storedBlob);
        if (legacyDataUrl) {
            const blob = dataUrlToBlob(legacyDataUrl);
            await writeDbAsset(BACKGROUND_KEY, blob);
            try {
                localStorage.removeItem(LEGACY_STORAGE_KEY);
            } catch {
                // Ignore cleanup error.
            }
            return URL.createObjectURL(blob);
        }
        return null;
    } catch {
        return legacyDataUrl;
    }
}

export async function saveCustomBackgroundBlob(blob: Blob | null): Promise<string | null> {
    try {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
        // Ignore cleanup error.
    }

    try {
        await writeDbAsset(BACKGROUND_KEY, blob);
        return blob ? URL.createObjectURL(blob) : null;
    } catch {
        if (!blob) return null;
        const dataUrl = await blobToDataUrl(blob);
        localStorage.setItem(LEGACY_STORAGE_KEY, dataUrl);
        return dataUrl;
    }
}
