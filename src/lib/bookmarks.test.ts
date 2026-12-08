import { expect, test } from 'vitest';
import type { Hole } from '../types';
import { bookmarkCount, withBookmarkState } from './bookmarks';

const hole: Hole = { pid: 1, text: '正文', type: 'text', timestamp: 1, likenum: 24, reply: 0, is_follow: 0 };
const group = { id: 2, bookmark_name: '稍后阅读' };

test('updates the total only when a person adds or removes their bookmark', () => {
    const added = withBookmarkState(hole, true);
    expect(added.likenum).toBe(25);
    expect(added.is_follow).toBe(1);

    const moved = withBookmarkState(added, true, group);
    expect(moved.likenum).toBe(25);
    expect(moved.bookmark?.bookmark).toEqual(group);

    const removed = withBookmarkState(moved, false);
    expect(removed.likenum).toBe(24);
    expect(removed.is_follow).toBe(0);
    expect(removed.bookmark).toBeUndefined();
});

test('keeps zero totals and distinguishes missing totals from zero', () => {
    expect(bookmarkCount({ ...hole, likenum: 0 })).toBe(0);
    expect(withBookmarkState({ ...hole, is_follow: 1, likenum: 0 }, false).likenum).toBe(0);
    expect(bookmarkCount({ ...hole, likenum: Number.NaN })).toBeUndefined();
    expect(bookmarkCount(withBookmarkState({ ...hole, likenum: Number.NaN }, true))).toBeUndefined();
});
