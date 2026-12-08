import { mockTags } from '../mock';
import { readPreference, writePreference } from '../lib/preferences';
import type { TagNode } from '../types';
import { isDemo, waitForDemo } from './demo';
import { chapiRequest } from './transport';

export async function fetchTags(): Promise<TagNode[]> {
    if (isDemo)
        return mockTags.map((tag) => ({ ...tag, children: tag.children?.map((child) => ({ ...child })) }));
    const payload = await chapiRequest<TagNode[] | { list?: TagNode[] }>('/api/v3/tags/tree');
    return Array.isArray(payload) ? payload : (payload.list ?? []);
}

export async function fetchBlockingWords(): Promise<string[]> {
    if (isDemo) {
        const stored = readPreference('blocking-words') ?? '';
        return stored
            .split('|')
            .map((word) => word.trim())
            .filter(Boolean);
    }
    const payload = await chapiRequest<{ keywords?: string }>('/api/v3/person_blocking_words/index');
    return String(payload?.keywords ?? '')
        .split('|')
        .map((word) => word.trim())
        .filter(Boolean);
}

export async function updateBlockingWords(words: string[]) {
    const normalized = [...new Set(words.map((word) => word.trim()).filter(Boolean))];
    if (isDemo) {
        writePreference('blocking-words', normalized.join('|'));
        await waitForDemo();
        return;
    }
    await chapiRequest<unknown>('/api/v3/person_blocking_words/store', {
        method: 'POST',
        body: JSON.stringify(normalized.length ? { keywords: normalized.join('|') } : { del: 1 }),
    });
}
