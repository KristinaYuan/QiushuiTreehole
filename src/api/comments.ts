import { commentsForHole, setMockBestAnswer } from '../mock';
import { normalizeComment, resolveCommentTotal } from '../normalize';
import type { Hole, PageResult, TreeholeComment } from '../types';
import { isDemo, waitForDemo } from './demo';
import { chapiRequest } from './transport';

export async function fetchComments(
    hole: Hole,
    page: number,
    sort: 'asc' | 'desc',
    signal?: AbortSignal,
): Promise<PageResult<TreeholeComment>> {
    if (isDemo) {
        await waitForDemo(signal);
        const ordered = [...commentsForHole(hole)].sort((a, b) =>
            sort === 'asc' ? a.timestamp - b.timestamp : b.timestamp - a.timestamp,
        );
        const limit = 15;
        return {
            items: ordered.slice((page - 1) * limit, page * limit),
            total: ordered.length,
            lastPage: Math.max(1, Math.ceil(ordered.length / limit)),
        };
    }
    const limit = 15;
    const query = new URLSearchParams({
        pid: String(hole.pid),
        page: String(page),
        limit: String(limit),
        sort: sort === 'asc' ? '0' : '1',
        comment_stream: '1',
    });
    const payload = await chapiRequest<{ list?: TreeholeComment[] }>(`/api/v3/comment/list?${query}`, {
        signal,
    });
    const items = (payload.list ?? []).map(normalizeComment);
    // This endpoint's `total` is the page size (usually 15), not the number of
    // comments. The post's `reply` field is the authoritative comment count.
    const total = resolveCommentTotal(hole.reply, page, limit, items.length);
    return { items, total, lastPage: Math.max(1, Math.ceil(total / limit)) };
}

export async function setBestAnswer(cid: number): Promise<void> {
    if (isDemo) {
        await waitForDemo();
        if (!setMockBestAnswer(cid)) throw new Error('没有找到这条评论');
        return;
    }
    await chapiRequest<unknown>('/api/v3/comment/good', {
        method: 'POST',
        body: JSON.stringify({ cid }),
    });
}
