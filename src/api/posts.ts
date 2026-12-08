import { mockHoles } from '../mock';
import { createHoleCache } from '../lib/holeCache';
import type { FeedMode, Hole, PageResult } from '../types';
import { isDemo, waitForDemo } from './demo';
import { unwrapPage, type ApiPage } from './pagination';
import { chapiRequest } from './transport';

export interface FeedRequest {
    mode: FeedMode;
    page: number;
    limit: number;
    keyword?: string;
    pid?: number;
    label?: number;
    bookmarkId?: number;
    exclusiveId?: number;
    signal?: AbortSignal;
}

export function normalizeHole(hole: Hole): Hole {
    const bookmark =
        hole.bookmark ??
        (hole.attention_info?.bookmark_id && hole.attention_info.bookmark_info
            ? { bookmark: hole.attention_info.bookmark_info }
            : undefined);
    return {
        ...hole,
        kind: hole.kind === undefined ? undefined : Number(hole.kind),
        reward_cost: hole.reward_cost === undefined ? undefined : Number(hole.reward_cost),
        has_reward_good:
            hole.has_reward_good === undefined ? undefined : Number(hole.has_reward_good) === 1 ? 1 : 0,
        islz: hole.islz === undefined ? undefined : Number(hole.islz) === 1 ? 1 : 0,
        bookmark,
    };
}

export async function fetchFeed(options: FeedRequest): Promise<PageResult<Hole>> {
    if (options.mode === 'mine' && options.exclusiveId === undefined) {
        return { items: [], total: 0, lastPage: 1 };
    }
    if (isDemo) {
        await waitForDemo(options.signal);
        let items = [...mockHoles];
        if (options.mode === 'bookmarks') items = items.filter((hole) => hole.is_follow);
        if (options.mode === 'bounty') items = items.filter((hole) => hole.kind === 1);
        if (options.mode === 'mine')
            items = items.filter((hole) => hole.exclusive_id_id === options.exclusiveId);
        if (options.bookmarkId) {
            items = items.filter((hole) => hole.bookmark?.bookmark?.id === options.bookmarkId);
        }
        if (options.pid) items = items.filter((hole) => hole.pid === options.pid);
        if (options.keyword) {
            const keyword = options.keyword.replace(/^#/, '').toLocaleLowerCase();
            items = items.filter(
                (hole) =>
                    String(hole.pid).includes(keyword) || hole.text.toLocaleLowerCase().includes(keyword),
            );
        }
        if (options.label) items = items.filter((hole) => hole.label_info?.id === options.label);
        const start = (options.page - 1) * options.limit;
        return {
            items: items.slice(start, start + options.limit).map((hole) => ({
                ...hole,
                is_praise: hole.is_praise ?? 0,
            })),
            total: items.length,
            lastPage: Math.max(1, Math.ceil(items.length / options.limit)),
        };
    }

    if (options.pid) {
        const hole = await fetchHole(options.pid, options.signal);
        return { items: [hole], total: 1, lastPage: 1 };
    }

    const query = new URLSearchParams({
        page: String(options.page),
        limit: String(options.limit),
        comment_limit: '0',
        comment_stream: '1',
    });
    if (options.keyword) query.set('keyword', options.keyword);
    if (options.label) query.set('label', String(options.label));
    if (options.bookmarkId && options.mode === 'bookmarks') {
        query.set('bookmark_id', String(options.bookmarkId));
    }
    if (options.mode === 'bookmarks') query.set('is_follow', '1');
    if (options.mode === 'bounty') query.set('kind', '1');
    const endpoint = options.mode === 'mine' ? '/api/v3/hole/ta_list' : '/api/v3/hole/list_comments';
    if (options.mode === 'mine') {
        query.set('exclusive_id', String(options.exclusiveId));
        query.delete('label');
        query.delete('keyword');
    }
    const payload = await chapiRequest<ApiPage<Hole>>(`${endpoint}?${query}`, {
        signal: options.signal,
    });
    const page = unwrapPage(payload);
    const items = page.items.map(normalizeHole);
    const inferredLastPage = items.length < options.limit ? options.page : options.page + 1;
    const hasTotal = Number.isFinite(Number(payload?.total));
    return {
        items,
        total: hasTotal
            ? Number(payload.total)
            : (options.page - 1) * options.limit + items.length + (items.length === options.limit ? 1 : 0),
        lastPage: payload?.last_page ? Number(payload.last_page) : inferredLastPage,
    };
}

export async function fetchHole(pid: number, signal?: AbortSignal): Promise<Hole> {
    if (isDemo) {
        await waitForDemo(signal);
        const hole = mockHoles.find((item) => item.pid === pid);
        if (!hole) throw new Error(`没有找到 #${pid}`);
        return { ...hole };
    }
    const query = new URLSearchParams({ pid: String(pid), comment_stream: '1' });
    const payload = await chapiRequest<Hole | { hole?: Hole }>(`/api/v3/hole/one?${query}`, { signal });
    const hole = (payload as { hole?: Hole } | undefined)?.hole ?? (payload as Hole | undefined);
    if (!hole?.pid) throw new Error(`没有找到 #${pid}`);
    return normalizeHole(hole);
}

export async function toggleHolePraise(pid: number) {
    if (isDemo) {
        await waitForDemo();
        return;
    }
    await chapiRequest<unknown>('/api/v3/hole/praise', {
        method: 'POST',
        body: JSON.stringify({ pid }),
    });
}

export const holeCache = createHoleCache(fetchHole);
