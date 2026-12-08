import { type Dispatch, type SetStateAction, useState } from 'react';
import { createBookmark, deleteBookmark, setBookmark } from '../api';
import { withBookmarkState, withoutBookmarkGroup } from '../lib/bookmarks';
import type { BookmarkGroup, FeedMode, Hole } from '../types';

export function useBookmarks({
    mode,
    selectedBookmark,
    setSelectedBookmark,
    setBookmarkMenuPid,
    setHoles,
    updateHole,
    mapOpenHoles,
    setRefreshKey,
    setToast,
}: {
    mode: FeedMode;
    selectedBookmark?: number;
    setSelectedBookmark: Dispatch<SetStateAction<number | undefined>>;
    setBookmarkMenuPid: Dispatch<SetStateAction<number | null>>;
    setHoles: Dispatch<SetStateAction<Hole[]>>;
    updateHole: (pid: number, updater: (hole: Hole) => Hole) => void;
    mapOpenHoles: (update: (hole: Hole) => Hole) => void;
    setRefreshKey: Dispatch<SetStateAction<number>>;
    setToast: (message: string) => void;
}) {
    const [bookmarkGroups, setBookmarkGroups] = useState<BookmarkGroup[]>([]);
    const [bookmarkBusy, setBookmarkBusy] = useState(false);
    const [bookmarkDeleteTarget, setBookmarkDeleteTarget] = useState<BookmarkGroup | null>(null);

    const toggleBookmarkFor = async (hole: Hole, group: BookmarkGroup) => {
        const previousGroupId = hole.bookmark?.bookmark?.id ?? hole.attention_info?.bookmark_id;
        const remove = hole.is_follow === 1 && previousGroupId === group.id;
        setBookmarkBusy(true);
        try {
            await setBookmark(hole.pid, group.id, remove, hole.is_follow === 1, () => {
                updateHole(hole.pid, (current) => withBookmarkState(current, true));
            });
            updateHole(hole.pid, (current) => withBookmarkState(current, !remove, group));
            setBookmarkGroups((current) =>
                current.map((item) => {
                    if (typeof item.hole_count !== 'number') return item;
                    if (item.id === previousGroupId && (remove || previousGroupId !== group.id)) {
                        return { ...item, hole_count: Math.max(0, item.hole_count - 1) };
                    }
                    if (!remove && item.id === group.id && previousGroupId !== group.id) {
                        return { ...item, hole_count: item.hole_count + 1 };
                    }
                    return item;
                }),
            );
            if (mode === 'bookmarks' && (remove || (selectedBookmark && selectedBookmark !== group.id))) {
                setHoles((current) => current.filter((item) => item.pid !== hole.pid));
            }
            setToast(remove ? '已移出收藏夹' : `已保存到「${group.bookmark_name}」`);
            setBookmarkMenuPid(null);
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '收藏操作失败');
        } finally {
            setBookmarkBusy(false);
        }
    };

    const toggleBookmarkDirect = async (hole: Hole) => {
        const remove = hole.is_follow === 1;
        const previousGroupId = hole.bookmark?.bookmark?.id ?? hole.attention_info?.bookmark_id;
        setBookmarkBusy(true);
        try {
            await setBookmark(hole.pid, undefined, remove, hole.is_follow === 1);
            updateHole(hole.pid, (current) => withBookmarkState(current, !remove));
            if (remove && previousGroupId !== undefined) {
                setBookmarkGroups((current) =>
                    current.map((item) =>
                        item.id === previousGroupId && typeof item.hole_count === 'number'
                            ? { ...item, hole_count: Math.max(0, item.hole_count - 1) }
                            : item,
                    ),
                );
            }
            if (mode === 'bookmarks' && remove) {
                setHoles((current) => current.filter((item) => item.pid !== hole.pid));
            }
            setToast(remove ? '已取消收藏' : '已收藏');
            setBookmarkMenuPid(null);
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '收藏操作失败');
        } finally {
            setBookmarkBusy(false);
        }
    };

    const createBookmarkFor = async (hole: Hole, name: string) => {
        setBookmarkBusy(true);
        try {
            const previousGroupId = hole.bookmark?.bookmark?.id ?? hole.attention_info?.bookmark_id;
            const group = await createBookmark(name);
            setBookmarkGroups((current) => [...current, { ...group, hole_count: 0 }]);
            await setBookmark(hole.pid, group.id, false, hole.is_follow === 1, () => {
                updateHole(hole.pid, (current) => withBookmarkState(current, true));
            });
            updateHole(hole.pid, (current) => withBookmarkState(current, true, group));
            setBookmarkGroups((current) =>
                current.map((item) => {
                    if (item.id === group.id) return { ...item, hole_count: 1 };
                    if (item.id === previousGroupId && typeof item.hole_count === 'number') {
                        return { ...item, hole_count: Math.max(0, item.hole_count - 1) };
                    }
                    return item;
                }),
            );
            if (mode === 'bookmarks' && selectedBookmark && selectedBookmark !== group.id) {
                setHoles((current) => current.filter((item) => item.pid !== hole.pid));
            }
            setToast(`已创建并保存到「${name}」`);
            setBookmarkMenuPid(null);
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '创建收藏夹失败');
        } finally {
            setBookmarkBusy(false);
        }
    };

    const createEmptyBookmark = async (name: string) => {
        setBookmarkBusy(true);
        try {
            const group = await createBookmark(name);
            setBookmarkGroups((current) =>
                current.some((item) => item.id === group.id)
                    ? current
                    : [...current, { ...group, hole_count: group.hole_count ?? 0 }],
            );
            setToast(`已创建收藏夹「${name}」`);
            return true;
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '创建收藏夹失败');
            return false;
        } finally {
            setBookmarkBusy(false);
        }
    };

    const deleteBookmarkGroup = async () => {
        const group = bookmarkDeleteTarget;
        if (!group || bookmarkBusy) return false;
        setBookmarkBusy(true);
        try {
            await deleteBookmark(group.id);
            setBookmarkGroups((current) => current.filter((item) => item.id !== group.id));
            setHoles((current) => current.map((hole) => withoutBookmarkGroup(hole, group.id)));
            mapOpenHoles((hole) => withoutBookmarkGroup(hole, group.id));
            if (selectedBookmark === group.id) {
                setSelectedBookmark(undefined);
                setRefreshKey((key) => key + 1);
            }
            setToast(`已删除收藏夹「${group.bookmark_name}」`);
            return true;
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '删除收藏夹失败');
            return false;
        } finally {
            setBookmarkBusy(false);
        }
    };

    return {
        bookmarkGroups,
        setBookmarkGroups,
        bookmarkBusy,
        bookmarkDeleteTarget,
        setBookmarkDeleteTarget,
        toggleBookmarkFor,
        toggleBookmarkDirect,
        createBookmarkFor,
        createEmptyBookmark,
        deleteBookmarkGroup,
    };
}
