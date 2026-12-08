import type { BookmarkGroup, Hole } from '../types';

export function bookmarkCount(hole: Pick<Hole, 'likenum'>): number | undefined {
    const raw: unknown = hole.likenum;
    const count = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
    return typeof count === 'number' && Number.isSafeInteger(count) && count >= 0 ? count : undefined;
}

export function withBookmarkState(hole: Hole, followed: boolean, group?: BookmarkGroup): Hole {
    const isFollow = followed ? 1 : 0;
    const count = bookmarkCount(hole);
    const bookmark = followed ? group : undefined;
    return {
        ...hole,
        likenum:
            count === undefined ? hole.likenum : Math.max(0, count + isFollow - Number(hole.is_follow === 1)),
        is_follow: isFollow,
        bookmark: bookmark ? { bookmark } : undefined,
        attention_info: {
            ...hole.attention_info,
            bookmark_id: bookmark?.id,
            bookmark_info: bookmark,
        },
    };
}

export function withoutBookmarkGroup(hole: Hole, bookmarkId: number): Hole {
    const currentId = hole.bookmark?.bookmark?.id ?? hole.attention_info?.bookmark_id;
    if (currentId !== bookmarkId) return hole;
    return {
        ...hole,
        bookmark: undefined,
        attention_info: {
            ...hole.attention_info,
            bookmark_id: undefined,
            bookmark_info: undefined,
        },
    };
}
