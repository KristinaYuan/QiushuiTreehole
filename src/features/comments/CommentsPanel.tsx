import {
    ArrowLeftRegular,
    CloseRegular,
    InformationRegular,
    Loading3Regular,
} from '@mingcute/react/core-regular';
import type { ReactNode } from 'react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ReportTarget } from '../../api';
import { IconButton } from '../../components/IconButton';
import type { DiscussionCache } from '../../lib/discussionCache';
import { THREAD_OWNER, commentAuthorKey, commentSender } from '../../lib/presentation';
import { useSheetHeight } from '../../lib/useSheetHeight';
import type { CommentViewMode, Hole, PostingIdentity, TreeholeComment } from '../../types';
import { EmptyState, LoadingRows } from '../feed/FeedStates';
import { ConfirmationDialog } from '../settings/ConfirmationDialog';
import { CommentComposer } from './CommentComposer';
import { CommentRow } from './CommentRow';
import { useComments } from './useComments';

export function CommentsPanel({
    hole,
    displayMode,
    identities,
    onClose,
    summary,
    onBack,
    loadingReference,
    cache,
    onCommentPublished,
    onBestAnswerSelected,
    onNotice,
    onReport,
    onPid,
}: {
    hole: Hole;
    displayMode: CommentViewMode;
    identities: PostingIdentity[];
    onClose: () => void;
    summary?: ReactNode;
    onBack?: () => void;
    loadingReference?: number;
    cache?: DiscussionCache;
    onCommentPublished: () => void;
    onBestAnswerSelected: () => void;
    onNotice: (message: string) => void;
    onReport: (target: ReportTarget) => void;
    onPid: (pid: number) => void;
}) {
    const {
        sort,
        setSort,
        comments,
        total,
        loading,
        error,
        loadingMore,
        hasMore,
        loadMore,
        rewardCost,
        canSelectBest,
        settingBestCid,
        handleSetBest,
        addPublishedComment,
    } = useComments({ hole, cache, onBestAnswerSelected, onNotice });
    const [authorFilter, setAuthorFilter] = useState<string | null>(null);
    const [replyTarget, setReplyTarget] = useState<TreeholeComment | null>(null);
    const [bestAnswerTarget, setBestAnswerTarget] = useState<TreeholeComment | null>(null);
    const composerId = useId();
    const inlineRef = useRef<HTMLElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        setAuthorFilter(null);
        setReplyTarget(null);
        setBestAnswerTarget(null);
    }, [hole.pid]);

    const visibleComments = useMemo(() => {
        if (!authorFilter) return comments;
        return comments.filter((comment) => commentAuthorKey(comment) === authorFilter);
    }, [authorFilter, comments]);

    const inlineMeasureKey = `${hole.pid}:${loading ? 1 : 0}:${error}:${sort}:${authorFilter ?? ''}:${visibleComments.length}:${replyTarget?.cid ?? ''}`;
    useSheetHeight(inlineRef, displayMode === 'inline', undefined, inlineMeasureKey);

    const handleAuthorClick = (comment: TreeholeComment) => {
        const author = commentAuthorKey(comment);
        setAuthorFilter((current) => (current === author ? null : author));
        setReplyTarget(null);
    };

    const handleReply = (comment: TreeholeComment) => {
        setReplyTarget((current) => (current?.cid === comment.cid ? null : comment));
    };

    const handlePublished = (comment: TreeholeComment, replyCid?: number) => {
        addPublishedComment(comment);
        setReplyTarget((current) => (current?.cid === replyCid ? null : current));
        setAuthorFilter(null);
        onCommentPublished();
    };

    const discussion = (
        <>
            <header className="drawer-header">
                {onBack && (
                    <IconButton label="返回来源树洞" className="discussion-back" onClick={onBack}>
                        <ArrowLeftRegular size={18} />
                    </IconButton>
                )}
                <h2 id={`comments-title-${hole.pid}`}>
                    {total} 条评论
                    {Number(hole.kind) === 1 && (
                        <span className="bounty-comment-summary">
                            {' '}
                            · 悬赏{rewardCost ? ` ${rewardCost} 树叶` : ''}
                            {Number(hole.has_reward_good) === 1 ? ' · 已采纳' : ''}
                        </span>
                    )}
                    {authorFilter && (
                        <span>
                            {' '}
                            · {authorFilter} {visibleComments.length} 条
                        </span>
                    )}
                </h2>
                <div className="comment-header-actions">
                    <button
                        type="button"
                        className={`owner-filter ${authorFilter === THREAD_OWNER ? 'active' : ''}`}
                        aria-pressed={authorFilter === THREAD_OWNER}
                        onClick={() => {
                            setAuthorFilter((current) => (current === THREAD_OWNER ? null : THREAD_OWNER));
                            setReplyTarget(null);
                        }}
                    >
                        只看洞主
                    </button>
                    <div className="segmented" aria-label="评论排序">
                        <button
                            type="button"
                            className={sort === 'asc' ? 'active' : ''}
                            onClick={() => setSort('asc')}
                        >
                            默认
                        </button>
                        <button
                            type="button"
                            className={sort === 'desc' ? 'active' : ''}
                            onClick={() => setSort('desc')}
                        >
                            最新
                        </button>
                    </div>
                </div>
                <IconButton label="关闭评论" className="drawer-close" ref={closeButtonRef} onClick={onClose}>
                    <CloseRegular size={20} />
                </IconButton>
            </header>
            <div
                id={`comments-list-${hole.pid}`}
                className="comments-scroll"
                role={displayMode === 'modal' ? 'region' : undefined}
                aria-label={displayMode === 'modal' ? '评论列表' : undefined}
                tabIndex={displayMode === 'modal' ? 0 : undefined}
            >
                {loadingReference && (
                    <div className="reference-loading" role="status">
                        <Loading3Regular className="spin" size={15} /> 正在打开 #{loadingReference}
                    </div>
                )}
                {summary}
                <div className="comments-anchor" id={`comments-anchor-${hole.pid}`} />
                {loading ? (
                    <LoadingRows />
                ) : error ? (
                    <div className="inline-error">
                        <InformationRegular size={18} />
                        {error}
                    </div>
                ) : comments.length ? (
                    <>
                        {visibleComments.length ? (
                            visibleComments.map((comment) => (
                                <CommentRow
                                    key={comment.cid}
                                    comment={comment}
                                    rewardCost={rewardCost}
                                    canSetBest={canSelectBest && Number(comment.is_lz) === 0}
                                    settingBest={settingBestCid === comment.cid}
                                    filtered={authorFilter === commentAuthorKey(comment)}
                                    replySelected={replyTarget?.cid === comment.cid}
                                    composerId={composerId}
                                    onAuthorClick={handleAuthorClick}
                                    onReply={handleReply}
                                    onReport={onReport}
                                    onPid={onPid}
                                    onSetBest={setBestAnswerTarget}
                                />
                            ))
                        ) : (
                            <EmptyState
                                mode="latest"
                                searching
                                message={`暂时没有 ${authorFilter || '该用户'} 的回复`}
                            />
                        )}
                        {hasMore && (
                            <button
                                type="button"
                                className="load-comments"
                                onClick={loadMore}
                                disabled={loadingMore}
                            >
                                {loadingMore && <Loading3Regular className="spin" size={16} />}
                                查看更多评论
                            </button>
                        )}
                    </>
                ) : (
                    <EmptyState mode="latest" searching={false} message="还没有评论" />
                )}
            </div>
        </>
    );

    const composer = (
        <CommentComposer
            id={composerId}
            pid={hole.pid}
            replyTo={replyTarget ?? undefined}
            identities={identities}
            onPublished={handlePublished}
            onClearReply={() => setReplyTarget(null)}
            onNotice={onNotice}
        />
    );

    const bestAnswerDialog = bestAnswerTarget && (
        <ConfirmationDialog
            title="设为最佳答案"
            confirmLabel="确认采纳"
            busyLabel="正在采纳…"
            busy={settingBestCid !== null}
            fallbackFocusRef={closeButtonRef}
            onClose={() => setBestAnswerTarget(null)}
            onConfirm={() => handleSetBest(bestAnswerTarget)}
        >
            确认将 {commentSender(bestAnswerTarget)} 的回复设为最佳答案吗？悬赏发放后不可更改。
        </ConfirmationDialog>
    );

    if (displayMode === 'inline') {
        return (
            <>
                <section
                    ref={inlineRef}
                    className="comments-inline"
                    aria-labelledby={`comments-title-${hole.pid}`}
                >
                    {discussion}
                    {composer}
                </section>
                {bestAnswerDialog}
            </>
        );
    }

    return (
        <>
            <aside className="comments-drawer">{discussion}</aside>
            {composer}
            {bestAnswerDialog}
        </>
    );
}
