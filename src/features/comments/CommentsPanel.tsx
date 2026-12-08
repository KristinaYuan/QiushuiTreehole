import {
    AwardRegular,
    CloseRegular,
    InformationRegular,
    ArrowLeftRegular,
    Loading3Regular,
} from '@mingcute/react/core-regular';
import { AwardFilled } from '@mingcute/react/core-filled';
import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { fetchComments, setBestAnswer, type ReportTarget } from '../../api';
import { commentColorIndex, commentColorToken } from '../../commentColors';
import { IconButton } from '../../components/IconButton';
import { IdentityBadges, NamedIdentity } from '../../components/IdentityBadges';
import { MediaImages } from '../../components/MediaImages';
import { RichText } from '../../components/RichText';
import { commentSender, formatTime, fullTime } from '../../lib/presentation';
import { useFocusTrap } from '../../lib/focusTrap';
import { useSheetHeight } from '../../lib/useSheetHeight';
import { displayText } from '../../normalize';
import type { CommentViewMode, Hole, PostingIdentity, TreeholeComment } from '../../types';
import { EmptyState, LoadingRows } from '../feed/FeedStates';
import { CommentComposer } from './CommentComposer';

function commentColor(name = '洞友') {
    const normalizedName = displayText(name) || '洞友';
    return commentColorToken(commentColorIndex(normalizedName));
}

function CommentRow({
    comment,
    rewardCost,
    canSetBest,
    settingBest,
    filtered,
    replySelected,
    composerId,
    onAuthorClick,
    onReply,
    onReport,
    onPid,
    onSetBest,
}: {
    comment: TreeholeComment;
    rewardCost?: number;
    canSetBest: boolean;
    settingBest: boolean;
    filtered: boolean;
    replySelected: boolean;
    composerId: string;
    onAuthorClick: (comment: TreeholeComment) => void;
    onReply: (comment: TreeholeComment) => void;
    onReport: (target: ReportTarget) => void;
    onPid: (pid: number) => void;
    onSetBest: (comment: TreeholeComment) => void;
}) {
    const sender = commentSender(comment);
    const nickname = displayText(comment.exclusive_id_info?.exclusive_id).trim();
    const anonymous = displayText(comment.name_tag) || sender;
    const color = commentColor(nickname ? anonymous : sender);
    const quoteColor = comment.quote ? commentColor(comment.quote.name_tag) : color;
    const isBestAnswer = Number(comment.reward_good) === 1;
    return (
        <article
            className={`comment-row ${isBestAnswer ? 'is-best-answer' : ''}`}
            style={{ '--comment-color': color, '--quote-color': quoteColor } as CSSProperties}
            onClick={() => onReply(comment)}>
            {isBestAnswer && (
                <div className="best-answer-label">
                    <AwardFilled size={17} />
                    <strong>最佳答案</strong>
                    {rewardCost && <span>已获得 {rewardCost} 树叶</span>}
                </div>
            )}
            <div className="comment-main">
                <div className="comment-heading">
                    <button
                        type="button"
                        className={`comment-author author-name ${filtered ? 'active' : ''}`}
                        aria-pressed={filtered}
                        title={filtered ? `取消只看 ${sender}` : `只看 ${sender}`}
                        onClick={(event) => {
                            event.stopPropagation();
                            onAuthorClick(comment);
                        }}>
                        {nickname ? <NamedIdentity nickname={nickname} anonymous={anonymous} /> : sender}
                    </button>
                    <time title={fullTime(comment.timestamp)}>{formatTime(comment.timestamp)}</time>
                    <IdentityBadges item={comment} />
                    {canSetBest && (
                        <button
                            type="button"
                            className="set-best-answer"
                            disabled={settingBest}
                            onClick={(event) => {
                                event.stopPropagation();
                                onSetBest(comment);
                            }}>
                            {settingBest ? <Loading3Regular className="spin" size={14} /> : <AwardRegular size={14} />}
                            设为最佳答案
                        </button>
                    )}
                    <div className="comment-actions">
                        <button
                            type="button"
                            className="comment-reply-trigger"
                            aria-label={`回复 ${nickname || sender}`}
                            aria-pressed={replySelected}
                            aria-controls={composerId}
                            onClick={(event) => {
                                event.stopPropagation();
                                onReply(comment);
                            }}>
                            回复
                        </button>
                        <button type="button" className="comment-report-trigger" aria-label={`举报 ${nickname || sender} 的回复`}
                            aria-haspopup="dialog" onClick={(event) => {
                                event.stopPropagation();
                                onReport({ pid: comment.pid, cid: comment.cid });
                            }}>
                            举报
                        </button>
                    </div>
                </div>
                {comment.quote?.name_tag && (
                    <div className="quote">
                        <span>{comment.quote.name_tag}</span>
                        <RichText text={comment.quote.text} onPid={onPid} />
                    </div>
                )}
                {comment.text && (
                    <p>
                        <RichText text={comment.text} onPid={onPid} />
                    </p>
                )}
                <MediaImages mediaIds={comment.media_ids} variant="comment" />
            </div>
        </article>
    );
}

export function CommentsPanel({
    hole,
    displayMode,
    identities,
    onClose,
    summary,
    onBack,
    loadingReference,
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
    onCommentPublished: () => void;
    onBestAnswerSelected: () => void;
    onNotice: (message: string) => void;
    onReport: (target: ReportTarget) => void;
    onPid: (pid: number) => void;
}) {
    const [sort, setSort] = useState<'asc' | 'desc'>('asc');
    const [comments, setComments] = useState<TreeholeComment[]>([]);
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [total, setTotal] = useState(hole.reply);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState('');
    const [settingBestCid, setSettingBestCid] = useState<number | null>(null);
    const [authorFilter, setAuthorFilter] = useState<string | null>(null);
    const [replyTarget, setReplyTarget] = useState<TreeholeComment | null>(null);
    const composerId = useId();
    const sortRef = useRef(sort);
    sortRef.current = sort;
    const requestController = useRef<AbortController | null>(null);
    const layerRef = useRef<HTMLDivElement>(null);
    const sheetRef = useRef<HTMLDivElement>(null);
    useFocusTrap(layerRef, displayMode === 'modal');
    useSheetHeight(sheetRef, displayMode === 'modal');
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const parsedRewardCost = Number(hole.reward_cost);
    const rewardCost = Number.isFinite(parsedRewardCost) && parsedRewardCost > 0 ? parsedRewardCost : undefined;
    const canSelectBest =
        Number(hole.kind) === 1 && Number(hole.islz) === 1 && Number(hole.has_reward_good) !== 1;

    useEffect(() => {
        if (displayMode !== 'modal') return;
        document.body.classList.add('drawer-open');
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !(event.target instanceof Element && event.target.closest('dialog[open]'))) {
                onCloseRef.current();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            requestController.current?.abort();
            document.body.classList.remove('drawer-open');
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [displayMode]);

    useEffect(() => {
        requestController.current?.abort();
        const controller = new AbortController();
        requestController.current = controller;
        setLoading(true);
        setError('');
        setPage(1);
        fetchComments(hole, 1, sort, controller.signal)
            .then((result) => {
                setComments(result.items);
                setTotal(result.total);
                setLastPage(result.lastPage);
            })
            .catch((nextError: Error) => {
                if (nextError.name !== 'AbortError') setError(nextError.message);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [hole.pid, sort]);

    useEffect(() => {
        setAuthorFilter(null);
        setReplyTarget(null);
    }, [hole.pid]);

    const visibleComments = useMemo(() => {
        if (!authorFilter) return comments;
        return comments.filter((comment) => commentSender(comment) === authorFilter);
    }, [authorFilter, comments]);

    const handleAuthorClick = (comment: TreeholeComment) => {
        const sender = commentSender(comment);
        setAuthorFilter((current) => (current === sender ? null : sender));
        setReplyTarget(null);
    };

    const handleReply = (comment: TreeholeComment) => {
        setReplyTarget((current) => (current?.cid === comment.cid ? null : comment));
    };

    const handleSetBest = async (comment: TreeholeComment) => {
        if (!canSelectBest || Number(comment.is_lz) !== 0 || settingBestCid !== null) return;
        if (!window.confirm(`确认将 ${commentSender(comment)} 的回复设为最佳答案吗？悬赏发放后不可更改。`)) return;
        setSettingBestCid(comment.cid);
        try {
            await setBestAnswer(comment.cid);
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
            setComments((current) => {
                const known = new Set(current.map((comment) => comment.cid));
                return [...current, ...result.items.filter((comment) => !known.has(comment.cid))];
            });
            setPage(nextPage);
            setLastPage(result.lastPage);
        } catch (nextError) {
            if ((nextError as Error).name !== 'AbortError') {
                setError(nextError instanceof Error ? nextError.message : '评论加载失败');
            }
        } finally {
            if (!controller.signal.aborted) setLoadingMore(false);
        }
    };

    const handlePublished = (comment: TreeholeComment, replyCid?: number) => {
        setComments((current) => (sortRef.current === 'asc' ? [...current, comment] : [comment, ...current]));
        setTotal((current) => current + 1);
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
                        className={`owner-filter ${authorFilter === '洞主' ? 'active' : ''}`}
                        aria-pressed={authorFilter === '洞主'}
                        onClick={() => {
                            setAuthorFilter((current) => (current === '洞主' ? null : '洞主'));
                            setReplyTarget(null);
                        }}>
                        只看洞主
                    </button>
                    <div className="segmented" aria-label="评论排序">
                        <button type="button" className={sort === 'asc' ? 'active' : ''} onClick={() => setSort('asc')}>
                            默认
                        </button>
                        <button
                            type="button"
                            className={sort === 'desc' ? 'active' : ''}
                            onClick={() => setSort('desc')}>
                            最新
                        </button>
                    </div>
                </div>
                <IconButton
                    label="关闭评论"
                    className="drawer-close"
                    onClick={onClose}
                    autoFocus={displayMode === 'modal'}>
                    <CloseRegular size={20} />
                </IconButton>
            </header>
            <div
                id={`comments-list-${hole.pid}`}
                className="comments-scroll"
                role={displayMode === 'modal' ? 'region' : undefined}
                aria-label={displayMode === 'modal' ? '评论列表' : undefined}
                tabIndex={displayMode === 'modal' ? 0 : undefined}>
                {loadingReference && <div className="reference-loading" role="status">
                    <Loading3Regular className="spin" size={15} /> 正在打开 #{loadingReference}
                </div>}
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
                                    filtered={authorFilter === commentSender(comment)}
                                    replySelected={replyTarget?.cid === comment.cid}
                                    composerId={composerId}
                                    onAuthorClick={handleAuthorClick}
                                    onReply={handleReply}
                                    onReport={onReport}
                                    onPid={onPid}
                                    onSetBest={handleSetBest}
                                />
                            ))
                        ) : (
                            <EmptyState
                                mode="latest"
                                searching
                                message={`暂时没有 ${authorFilter || '该用户'} 的回复`}
                            />
                        )}
                        {page < lastPage && (
                            <button type="button" className="load-comments" onClick={loadMore} disabled={loadingMore}>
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

    if (displayMode === 'inline') {
        return (
            <section className="comments-inline" aria-labelledby={`comments-title-${hole.pid}`}>
                {discussion}
                {composer}
            </section>
        );
    }

    return (
        <div ref={layerRef} className="drawer-layer comments-layer" role="dialog" aria-modal="true" aria-labelledby={`comments-title-${hole.pid}`}>
            <button type="button" className="drawer-scrim" aria-label="关闭评论" onClick={onClose} />
            <div className="discussion-sheet" ref={sheetRef}>
                <aside className="comments-drawer">{discussion}</aside>
                {composer}
            </div>
        </div>
    );
}
