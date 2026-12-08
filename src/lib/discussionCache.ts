import type { PageResult, TreeholeComment } from '../types';

type Sort = 'asc' | 'desc';
type CommentPage = PageResult<TreeholeComment>;
const ttl = 30_000;
const limit = 24;

export function createDiscussionCache(now = Date.now) {
    const pages = new Map<string, { data: CommentPage; at: number }>();
    const keyFor = (pid: number, sort: Sort) => `${pid}:${sort}`;

    return {
        read(pid: number, sort: Sort) {
            const key = keyFor(pid, sort);
            const entry = pages.get(key);
            if (!entry) return undefined;
            if (now() - entry.at >= ttl) return undefined;
            return entry.data;
        },
        write(pid: number, sort: Sort, data: CommentPage) {
            const key = keyFor(pid, sort);
            pages.delete(key);
            pages.set(key, { data, at: now() });
            if (pages.size > limit) {
                const oldest = pages.keys().next();
                if (!oldest.done) pages.delete(oldest.value);
            }
        },
        invalidate(pid: number) {
            pages.delete(keyFor(pid, 'asc'));
            pages.delete(keyFor(pid, 'desc'));
        },
    };
}

export type DiscussionCache = ReturnType<typeof createDiscussionCache>;
