import { mockBookmarks, mockHoles } from '../mock';
import { withBookmarkState } from '../lib/bookmarks';
import type { BookmarkGroup } from '../types';
import { isDemo, waitForDemo } from './demo';
import { chapiRequest } from './transport';

export async function fetchBookmarks(): Promise<BookmarkGroup[]> {
    if (isDemo) return [...mockBookmarks];
    const payload = await chapiRequest<BookmarkGroup[] | { list?: BookmarkGroup[] }>(
        '/api/v3/bookmark/list?page=1&limit=60',
    );
    return Array.isArray(payload) ? payload : (payload.list ?? []);
}

export async function createBookmark(name: string): Promise<BookmarkGroup> {
    if (isDemo) {
        const group = { id: Date.now(), bookmark_name: name, hole_count: 0 };
        mockBookmarks.push(group);
        return group;
    }
    const created = await chapiRequest<number | BookmarkGroup>('/api/v3/bookmark/add', {
        method: 'POST',
        body: JSON.stringify({ bookmark_name: name }),
    });
    if (typeof created === 'object' && created?.id) return created;
    if (Number.isSafeInteger(Number(created)) && Number(created) > 0) {
        return { id: Number(created), bookmark_name: name };
    }
    const groups = await fetchBookmarks();
    const group = [...groups].reverse().find((item) => item.bookmark_name === name);
    if (!group) throw new Error('收藏夹已创建，但未取得分组信息');
    return group;
}

export async function deleteBookmark(id: number) {
    if (isDemo) {
        await waitForDemo();
        const index = mockBookmarks.findIndex((group) => group.id === id);
        if (index >= 0) mockBookmarks.splice(index, 1);
        for (const hole of mockHoles) {
            const bookmarkId = hole.bookmark?.bookmark?.id ?? hole.attention_info?.bookmark_id;
            if (bookmarkId !== id) continue;
            hole.bookmark = undefined;
            hole.attention_info = {
                ...hole.attention_info,
                bookmark_id: undefined,
                bookmark_info: undefined,
            };
        }
        return;
    }
    await chapiRequest<unknown>('/api/v3/bookmark/del', {
        method: 'POST',
        body: JSON.stringify({ id }),
    });
}

export async function setBookmark(
    pid: number,
    bookmarkId?: number,
    remove = false,
    alreadyFollowed = false,
    onFollowedBeforeMove?: () => void,
) {
    if (isDemo) {
        await waitForDemo();
        const hole = mockHoles.find((item) => item.pid === pid);
        const group = mockBookmarks.find((item) => item.id === bookmarkId);
        if (hole) {
            Object.assign(hole, withBookmarkState(hole, !remove, group));
        }
        return;
    }
    if (remove) {
        await chapiRequest<unknown>('/api/v3/hole/attention_cancel', {
            method: 'POST',
            body: JSON.stringify({ pid: String(pid) }),
        });
        return;
    }
    if (!alreadyFollowed) {
        await chapiRequest<unknown>('/api/v3/hole/attention', {
            method: 'POST',
            body: JSON.stringify({ pid }),
        });
        if (bookmarkId !== undefined) onFollowedBeforeMove?.();
    }
    if (bookmarkId === undefined) return;
    await chapiRequest<unknown>('/api/v3/hole/attention_update', {
        method: 'POST',
        body: JSON.stringify({ pid, bookmark_id: bookmarkId }),
    });
}
