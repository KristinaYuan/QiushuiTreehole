import { useEffect, useRef, useState } from 'react';
import { holeCache } from '../api';
import { createDiscussionCache } from '../lib/discussionCache';
import { readPreference, writePreference } from '../lib/preferences';
import type { BlockingWordMode, CommentViewMode, Hole } from '../types';
import { containsBlockingWord } from '../lib/blockingWords';

export function useDiscussionNavigation({
    holes,
    blockingWords,
    blockingWordMode,
    setToast,
}: {
    holes: Hole[];
    blockingWords: string[];
    blockingWordMode: BlockingWordMode;
    setToast: (message: string) => void;
}) {
    const [commentViewMode, setCommentViewMode] = useState<CommentViewMode>(() =>
        readPreference('comment-view') === 'inline' ? 'inline' : 'modal',
    );
    const [selectedHole, setSelectedHole] = useState<Hole | null>(null);
    const [detailStack, setDetailStack] = useState<Hole[]>([]);
    const [discussionCache] = useState(createDiscussionCache);
    const [detailLoadingPid, setDetailLoadingPid] = useState<number | null>(null);
    const [expandedCommentPids, setExpandedCommentPids] = useState<Set<number>>(() => new Set());
    const detailRequestController = useRef<AbortController | null>(null);

    useEffect(() => {
        writePreference('comment-view', commentViewMode);
    }, [commentViewMode]);

    useEffect(() => {
        if (blockingWordMode !== 'hide' || !blockingWords.length) return;
        setSelectedHole((current) =>
            current && containsBlockingWord(current, blockingWords) ? null : current,
        );
        setDetailStack((current) =>
            current.some((hole) => containsBlockingWord(hole, blockingWords)) ? [] : current,
        );
    }, [blockingWordMode, blockingWords]);

    const toggleCommentView = () => {
        setCommentViewMode((current) => {
            if (current === 'modal' && selectedHole) {
                setExpandedCommentPids((pids) => new Set(pids).add(selectedHole.pid));
                setSelectedHole(null);
            }
            return current === 'modal' ? 'inline' : 'modal';
        });
    };

    const openComments = (hole: Hole) => {
        if (commentViewMode === 'modal') {
            setSelectedHole(hole);
            return;
        }
        setExpandedCommentPids((current) => {
            const next = new Set(current);
            if (next.has(hole.pid)) next.delete(hole.pid);
            else next.add(hole.pid);
            return next;
        });
    };

    const closeInlineComments = (pid: number) => {
        setExpandedCommentPids((current) => {
            const next = new Set(current);
            next.delete(pid);
            return next;
        });
    };

    const closeHoleDetails = () => {
        detailRequestController.current?.abort();
        detailRequestController.current = null;
        setDetailLoadingPid(null);
        setDetailStack([]);
    };

    const goBackInHoleDetails = () => {
        detailRequestController.current?.abort();
        detailRequestController.current = null;
        setDetailLoadingPid(null);
        setDetailStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
    };

    const openReferencedPid = async (pid: number, source: Hole) => {
        if (!Number.isSafeInteger(pid) || pid <= 0 || pid === source.pid) return;
        detailRequestController.current?.abort();
        const controller = new AbortController();
        detailRequestController.current = controller;
        setSelectedHole(null);
        setDetailStack((current) => (current.length ? current : [source]));
        setDetailLoadingPid(pid);
        try {
            const target =
                holes.find((hole) => hole.pid === pid) ?? (await holeCache.load(pid, controller.signal));
            if (controller.signal.aborted) return;
            setDetailStack((current) => {
                const base = current.length ? current : [source];
                return base.at(-1)?.pid === target.pid ? base : [...base, target];
            });
        } catch (nextError) {
            if ((nextError as Error).name !== 'AbortError') {
                setToast(nextError instanceof Error ? nextError.message : `无法打开 #${pid}`);
            }
        } finally {
            if (detailRequestController.current === controller) {
                detailRequestController.current = null;
                setDetailLoadingPid(null);
            }
        }
    };

    const openHoleDetails = async (pid: number) => {
        if (!Number.isSafeInteger(pid) || pid <= 0) return;
        detailRequestController.current?.abort();
        const controller = new AbortController();
        detailRequestController.current = controller;
        setSelectedHole(null);
        setDetailStack([]);
        setDetailLoadingPid(pid);
        try {
            const target =
                holes.find((hole) => hole.pid === pid) ?? (await holeCache.load(pid, controller.signal));
            if (!controller.signal.aborted) setDetailStack([target]);
        } catch (nextError) {
            if ((nextError as Error).name !== 'AbortError') {
                setToast(nextError instanceof Error ? nextError.message : `无法打开 #${pid}`);
            }
        } finally {
            if (detailRequestController.current === controller) {
                detailRequestController.current = null;
                setDetailLoadingPid(null);
            }
        }
    };

    const resetDiscussions = () => {
        closeHoleDetails();
        setSelectedHole(null);
        setExpandedCommentPids(new Set());
    };

    const mapOpenHoles = (update: (hole: Hole) => Hole) => {
        setSelectedHole((current) => (current ? update(current) : current));
        setDetailStack((current) => current.map(update));
    };

    return {
        commentViewMode,
        selectedHole,
        setSelectedHole,
        detailStack,
        discussionCache,
        detailLoadingPid,
        expandedCommentPids,
        toggleCommentView,
        openComments,
        closeInlineComments,
        closeHoleDetails,
        goBackInHoleDetails,
        openHoleDetails,
        openReferencedPid,
        resetDiscussions,
        mapOpenHoles,
        currentDetailHole: detailStack.at(-1) ?? null,
    };
}
