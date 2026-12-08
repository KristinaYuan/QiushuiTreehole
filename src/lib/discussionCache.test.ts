import { expect, test } from 'vitest';
import { createDiscussionCache } from './discussionCache';

const page = { items: [], total: 0, lastPage: 1 };

test('keeps temporary pages separate by post and sort and invalidates on changes', () => {
    let time = 0;
    const cache = createDiscussionCache(() => time);
    cache.write(1, 'asc', page);
    expect(cache.read(1, 'asc')).toBe(page);
    expect(cache.read(1, 'desc')).toBeUndefined();
    time = 30_000;
    expect(cache.read(1, 'asc')).toBeUndefined();
    cache.write(1, 'asc', page);
    cache.write(1, 'desc', page);
    cache.write(2, 'asc', page);
    cache.invalidate(1);
    expect(cache.read(1, 'asc')).toBeUndefined();
    expect(cache.read(1, 'desc')).toBeUndefined();
    expect(cache.read(2, 'asc')).toBe(page);
});

test('bounds the number of cached comment pages', () => {
    const cache = createDiscussionCache(() => 0);
    for (let pid = 1; pid <= 25; pid++) cache.write(pid, 'asc', page);
    expect(cache.read(1, 'asc')).toBeUndefined();
    expect(cache.read(25, 'asc')).toBe(page);
});
