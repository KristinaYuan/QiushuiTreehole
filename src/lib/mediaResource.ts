import { useLayoutEffect, useState } from 'react';

type MediaEntry = {
    controller: AbortController;
    consumers: number;
    source: string;
    ready: Promise<string>;
};

/** Only retain a download and its object URL while at least one view needs it. */
export function createMediaPool(revoke: (url: string) => void) {
    const entries = new Map<string, MediaEntry>();

    return (key: string, load: (signal: AbortSignal) => Promise<string>) => {
        let entry = entries.get(key);
        if (!entry) {
            const controller = new AbortController();
            const created: MediaEntry = {
                controller,
                consumers: 0,
                source: '',
                ready: load(controller.signal).catch(() => '').then((url) => {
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
                if (entries.get(key) === entry) entries.delete(key);
                entry.controller.abort();
                if (entry.source) revoke(entry.source);
            },
        };
    };
}

export const acquireMedia = createMediaPool((url) => URL.revokeObjectURL(url));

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
