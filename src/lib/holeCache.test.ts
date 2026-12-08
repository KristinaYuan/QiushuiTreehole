import { describe, expect, it, vi } from 'vitest';
import type { Hole } from '../types';
import { createHoleCache } from './holeCache';

function makeHole(pid: number): Hole {
    return {
        pid,
        text: `hole ${pid}`,
        type: 'text',
        timestamp: 1_700_000_000,
        likenum: 0,
        reply: 0,
        is_follow: 0,
    };
}

describe('createHoleCache', () => {
    it('deduplicates concurrent loads and serves cached holes within TTL', async () => {
        let now = 1_000;
        const loader = vi.fn(async (pid: number) => makeHole(pid));
        const cache = createHoleCache(loader, () => now);

        const [first, second] = await Promise.all([cache.load(123), cache.load(123)]);
        expect(first.pid).toBe(123);
        expect(second.pid).toBe(123);
        expect(loader).toHaveBeenCalledTimes(1);

        const third = await cache.load(123);
        expect(third.pid).toBe(123);
        expect(loader).toHaveBeenCalledTimes(1);

        now += 31_000;
        await cache.load(123);
        expect(loader).toHaveBeenCalledTimes(2);
    });

    it('rejects aborted callers without aborting shared in-flight request', async () => {
        const loader = vi.fn(async (pid: number) => makeHole(pid));
        const cache = createHoleCache(loader);
        const controller = new AbortController();

        const abortedPromise = cache.load(456, controller.signal);
        const activePromise = cache.load(456);
        controller.abort();

        await expect(abortedPromise).rejects.toMatchObject({ name: 'AbortError' });
        await expect(activePromise).resolves.toMatchObject({ pid: 456 });
    });
});
