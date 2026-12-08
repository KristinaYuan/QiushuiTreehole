import { useEffect, useRef, useState } from 'react';
import { fetchComments, setBestAnswer } from '../../api';
import type { DiscussionCache } from '../../lib/discussionCache';
import { commentSender } from '../../lib/presentation';
import type { Hole, TreeholeComment } from '../../types';

export function useComments({ hole, cache, onBestAnswerSelected, onNotice }: {
    hole: Hole;
    cache?: DiscussionCache;
    onBestAnswerSelected: () => void;
    onNotice: (message: string) => void;
}) {
    const [sort, setSort] = useState<'asc' | 'desc'>('asc');
    const [initial] = useState(() => cache?.read(hole.pid, 'asc'));
    const [comments, setComments] = useState<TreeholeComment[]>(() => initial?.items ?? []);
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(initial?.lastPage ?? 1);
    const [total, setTotal] = useState(initial?.total ?? hole.reply);
    const [loading, setLoading] = useState(!initial);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState('');
    const [settingBestCid, setSettingBestCid] = useState<number | null>(null);
    const sortRef = useRef(sort);
    sortRef.current = sort;
    const requestController = useRef<AbortController | null>(null);
    const parsedRewardCost = Number(hole.reward_cost);
    const rewardCost = Number.isFinite(parsedRewardCost) && parsedRewardCost > 0 ? parsedRewardCost : undefined;
    const canSelectBest =
        Number(hole.kind) === 1 && Number(hole.islz) === 1 && Number(hole.has_reward_good) !== 1;

    useEffect(() => {
        const abortRequest = () => requestController.current?.abort();
        abortRequest();
        setError('');
        setPage(1);
        setLoadingMore(false);
        const remembered = cache?.read(hole.pid, sort);
        if (remembered) {
            setComments(remembered.items);
            setTotal(remembered.total);
            setLastPage(remembered.lastPage);
            setLoading(false);
            return abortRequest;
        }
        const controller = new AbortController();
        requestController.current = controller;
        setLoading(true);
        fetchComments(hole, 1, sort, controller.signal)
            .then((result) => {
                if (controller.signal.aborted) return;
                cache?.write(hole.pid, sort, result);
                setComments(result.items);
                setTotal(result.total);
                setLastPage(result.lastPage);
            })
            .catch((nextError: Error) => {
                if (!controller.signal.aborted && nextError.name !== 'AbortError') setError(nextError.message);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return abortRequest;
    }, [cache, hole.pid, sort]);

    const handleSetBest = async (comment: TreeholeComment) => {
        if (!canSelectBest || Number(comment.is_lz) !== 0 || settingBestCid !== null) return;
        if (!window.confirm(`确认将 ${commentSender(comment)} 的回复设为最佳答案吗？悬赏发放后不可更改。`)) return;
        setSettingBestCid(comment.cid);
        try {
            await setBestAnswer(comment.cid);
            cache?.invalidate(hole.pid);
            setComments((current) =>
                current.map((item) => ({ ...item, reward_good: item.cid === comment.cid ? 1 : 0 })),
            );
            onBestAnswerSelected();
            onNotice('已指定最佳答案，悬赏树叶将发放给该洞友');
        } catch (nextError) {
            onNotice(nextError instanceof Error ? nextError.message : '指定最佳答案失败');
        } finally {
            setSettingBestCid(null);
        }
    };

    const loadMore = async () => {
        const nextPage = page + 1;
        requestController.current?.abort();
        const controller = new AbortController();
        requestController.current = controller;
        setLoadingMore(true);
        try {
            const result = await fetchComments(hole, nextPage, sort, controller.signal);
            if (controller.signal.aborted) return;
            setComments((current) => {
                const known = new Set(current.map((comment) => comment.cid));
                return [...current, ...result.items.filter((comment) => !known.has(comment.cid))];
            });
            setPage(nextPage);
            setLastPage(result.lastPage);
        } catch (nextError) {
            if (!controller.signal.aborted && (nextError as Error).name !== 'AbortError') {
                setError(nextError instanceof Error ? nextError.message : '评论加载失败');
            }
        } finally {
            if (!controller.signal.aborted) setLoadingMore(false);
        }
    };

    const addPublishedComment = (comment: TreeholeComment) => {
        cache?.invalidate(hole.pid);
        setComments((current) => (sortRef.current === 'asc' ? [...current, comment] : [comment, ...current]));
        setTotal((current) => current + 1);
    };

    return {
        sort, setSort, comments, total, loading, error, loadingMore,
        hasMore: page < lastPage, loadMore, rewardCost, canSelectBest,
        settingBestCid, handleSetBest, addPublishedComment,
    };
}
