import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchFeed } from '../api';
import {
    createFeedBranches,
    describeFeedFailures,
    fetchNextFeedBatch,
    type FeedBranchState,
    type FeedRequestPacingState,
} from '../feedPagination';
import { matchesAdvancedQuery, type ParsedQuery } from '../search';
import type { BlockingWordMode, FeedMode, Hole } from '../types';
import { containsBlockingWord } from '../lib/blockingWords';

const PAGE_SIZE = 8;
export function useFeed({
    mode,
    selectedBookmark,
    selectedLabel,
    feedIdentityId,
    activeQuery,
    blockingWords,
    blockingWordMode,
    setBookmarkMenuPid,
}: {
    mode: FeedMode;
    selectedBookmark?: number;
    selectedLabel?: number;
    feedIdentityId?: number;
    activeQuery: ParsedQuery;
    blockingWords: string[];
    blockingWordMode: BlockingWordMode;
    setBookmarkMenuPid: (pid: null) => void;
}) {
    const [holes, setHoles] = useState<Hole[]>([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [feedError, setFeedError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const feedController = useRef<AbortController | null>(null);
    const feedSentinelRef = useRef<HTMLDivElement>(null);
    const loadMoreAction = useRef<() => void>(() => undefined);
    const feedBranches = useRef<Map<string, FeedBranchState>>(new Map());
    const feedRequestPacing = useRef<FeedRequestPacingState>({});
    const loadingMoreRef = useRef(false);

    const fetchActiveFeedBatch = useCallback(
        async (signal: AbortSignal) => {
            const batch = await fetchNextFeedBatch({
                branches: feedBranches.current,
                pageSize: PAGE_SIZE,
                signal,
                pacing: feedRequestPacing.current,
                request: (keyword, branchPage, branchSignal) =>
                    fetchFeed({
                        mode,
                        page: branchPage,
                        limit: PAGE_SIZE,
                        keyword,
                        label: selectedLabel,
                        bookmarkId: selectedBookmark,
                        exclusiveId: feedIdentityId,
                        signal: branchSignal,
                    }),
            });
            const itemsByPid = new Map<number, Hole>();
            for (const { result } of batch.results) {
                for (const hole of result.items) itemsByPid.set(hole.pid, hole);
            }
            return {
                items: [...itemsByPid.values()].sort(
                    (left, right) => Number(right.timestamp) - Number(left.timestamp),
                ),
                total: batch.total,
                hasMore: batch.hasMore,
                failures: batch.failures,
                successfulBranches: batch.results.length,
            };
        },
        [feedIdentityId, mode, selectedBookmark, selectedLabel],
    );

    const loadFirstPage = useCallback(async () => {
        feedController.current?.abort();
        const controller = new AbortController();
        feedController.current = controller;
        loadingMoreRef.current = false;
        feedBranches.current = createFeedBranches(activeQuery.backendQueries);
        setLoading(true);
        setLoadingMore(false);
        setFeedError('');
        setHoles([]);
        setPage(1);
        setHasMore(false);
        setBookmarkMenuPid(null);
        if (mode === 'mine' && feedIdentityId === undefined) {
            setLoading(false);
            return;
        }
        try {
            const result = await fetchActiveFeedBatch(controller.signal);
            if (controller.signal.aborted) return;
            if (!result.successfulBranches && result.failures.length) {
                throw new Error(describeFeedFailures(result.failures, true));
            }
            setHoles(result.items);
            setHasMore(result.hasMore);
            setFeedError(describeFeedFailures(result.failures));
            setPage(1);
        } catch (nextError) {
            if ((nextError as Error).name !== 'AbortError') {
                setFeedError(nextError instanceof Error ? nextError.message : '信息流加载失败');
            }
        } finally {
            if (!controller.signal.aborted) setLoading(false);
        }
    }, [activeQuery.backendQueries, feedIdentityId, fetchActiveFeedBatch, mode, setBookmarkMenuPid]);

    useEffect(() => {
        void loadFirstPage();
        return () => feedController.current?.abort();
    }, [loadFirstPage, refreshKey]);

    const visibleHoles = useMemo(() => {
        const matchingHoles = activeQuery.hasAdvanced
            ? holes.filter((hole) => matchesAdvancedQuery(hole.text, activeQuery))
            : holes;
        if (blockingWordMode !== 'hide' || !blockingWords.length) return matchingHoles;
        return matchingHoles.filter((hole) => !containsBlockingWord(hole, blockingWords));
    }, [activeQuery, blockingWordMode, blockingWords, holes]);

    const highlightTerms = useMemo(() => {
        const baseTerms = activeQuery.orQueries.flatMap((query) =>
            query.replace(/^#(?=\d+$)/, '').split(/\s+/),
        );
        return [...new Set(baseTerms.filter(Boolean))];
    }, [activeQuery]);

    const loadMore = async () => {
        if (loadingMoreRef.current || !hasMore) return;
        loadingMoreRef.current = true;
        feedController.current?.abort();
        const controller = new AbortController();
        feedController.current = controller;
        setLoadingMore(true);
        setFeedError('');
        const nextPage = page + 1;
        try {
            const result = await fetchActiveFeedBatch(controller.signal);
            if (controller.signal.aborted) return;
            setHoles((current) => {
                const known = new Set(current.map((hole) => hole.pid));
                return [...current, ...result.items.filter((hole) => !known.has(hole.pid))].sort(
                    (left, right) => Number(right.timestamp) - Number(left.timestamp),
                );
            });
            setPage(nextPage);
            setHasMore(result.hasMore);
            setFeedError(describeFeedFailures(result.failures));
        } catch (nextError) {
            if ((nextError as Error).name !== 'AbortError') {
                setFeedError(nextError instanceof Error ? nextError.message : '加载更多失败');
            }
        } finally {
            loadingMoreRef.current = false;
            if (!controller.signal.aborted) setLoadingMore(false);
        }
    };

    loadMoreAction.current = () => void loadMore();

    useEffect(() => {
        const sentinel = feedSentinelRef.current;
        if (!sentinel || loading || loadingMore || !hasMore) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) loadMoreAction.current();
            },
            { rootMargin: '480px 0px' },
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasMore, loading, loadingMore, page, visibleHoles.length]);

    return {
        holes,
        setHoles,
        page,
        hasMore,
        loading,
        setLoading,
        feedError,
        setRefreshKey,
        feedSentinelRef,
        visibleHoles,
        highlightTerms,
        loadFirstPage,
    };
}
