import { useLayoutEffect, useState } from 'react';

type MediaEntry = {
    controller: AbortController;
    consumers: number;
    source: string;
    ready: Promise<string>;
};

/** Only retain a download and its object URL while at least one view needs it, with an optional idle LRU cache. */
export function createMediaPool(revoke: (url: string) => void, maxCached = 0) {
    const entries = new Map<string, MediaEntry>();
    const idleKeys = new Set<string>();

    const evictOverflow = () => {
        while (idleKeys.size > maxCached) {
            const oldestKey = idleKeys.values().next().value;
            if (oldestKey === undefined) break;
            idleKeys.delete(oldestKey);
            const entry = entries.get(oldestKey);
            if (!entry || entry.consumers > 0) continue;
            entries.delete(oldestKey);
            if (entry.source) revoke(entry.source);
        }
    };

    return (key: string, load: (signal: AbortSignal) => Promise<string>) => {
        let entry = entries.get(key);
        if (!entry) {
            const controller = new AbortController();
            const created: MediaEntry = {
                controller,
                consumers: 0,
                source: '',
                ready: load(controller.signal)
                    .catch(() => '')
                    .then((url) => {
                        if (!url) {
                            if (entries.get(key) === created) entries.delete(key);
                        } else if (created.consumers) {
                            created.source = url;
                        } else {
                            revoke(url);
                        }
                        return url;
                    }),
            };
            entries.set(key, created);
            entry = created;
        } else {
            idleKeys.delete(key);
        }

        entry.consumers += 1;
        let released = false;
        return {
            url: entry.ready,
            release() {
                if (released) return;
                released = true;
                entry.consumers -= 1;
                if (entry.consumers) return;
                if (entry.source && maxCached > 0) {
                    idleKeys.delete(key);
                    idleKeys.add(key);
                    evictOverflow();
                    return;
                }
                idleKeys.delete(key);
                if (entries.get(key) === entry) entries.delete(key);
                entry.controller.abort();
                if (entry.source) revoke(entry.source);
            },
        };
    };
}

export const acquireMedia = createMediaPool((url) => URL.revokeObjectURL(url), 24);

export function usePreviewUrl(file?: File) {
    const [url, setUrl] = useState('');
    useLayoutEffect(() => {
        const source = file ? URL.createObjectURL(file) : '';
        setUrl(source);
        return () => {
            if (source) URL.revokeObjectURL(source);
        };
    }, [file]);
    return url;
}
