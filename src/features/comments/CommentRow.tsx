import { AwardRegular, Loading3Regular } from '@mingcute/react/core-regular';
import { AwardFilled } from '@mingcute/react/core-filled';
import type { CSSProperties } from 'react';
import type { ReportTarget } from '../../api';
import { commentColorIndex, commentColorToken } from '../../commentColors';
import { IdentityBadges, NamedIdentity } from '../../components/IdentityBadges';
import { MediaImages } from '../../components/MediaImages';
import { RichText } from '../../components/RichText';
import { THREAD_OWNER, commentAuthorKey, commentSender, formatTime, fullTime } from '../../lib/presentation';
import { displayText } from '../../normalize';
import type { TreeholeComment } from '../../types';

function commentColor(name = '洞友') {
    const normalizedName = displayText(name) || '洞友';
    return commentColorToken(commentColorIndex(normalizedName));
}

export function CommentRow({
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
    const isThreadOwner = commentAuthorKey(comment) === THREAD_OWNER;
    const color = commentColor(isThreadOwner ? THREAD_OWNER : nickname ? anonymous : sender);
    const quoteColor = comment.quote ? commentColor(comment.quote.name_tag) : color;
    const isBestAnswer = Number(comment.reward_good) === 1;
    return (
        <article
            className={`comment-row${isThreadOwner ? ' is-thread-owner' : ''}${isBestAnswer ? ' is-best-answer' : ''}`}
            style={{ '--comment-color': color, '--quote-color': quoteColor } as CSSProperties}
            onClick={() => onReply(comment)}
        >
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
                        }}
                    >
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
                            }}
                        >
                            {settingBest ? (
                                <Loading3Regular className="spin" size={14} />
                            ) : (
                                <AwardRegular size={14} />
                            )}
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
                            }}
                        >
                            回复
                        </button>
                        <button
                            type="button"
                            className="comment-report-trigger"
                            aria-label={`举报 ${nickname || sender} 的回复`}
                            aria-haspopup="dialog"
                            onClick={(event) => {
                                event.stopPropagation();
                                onReport({ pid: comment.pid, cid: comment.cid });
                            }}
                        >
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
