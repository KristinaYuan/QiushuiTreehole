import { memo, type RefObject } from 'react';
import type { AppController } from '../../app/useAppController';
import { CommentsPanel } from '../comments/CommentsPanel';
import { PostCard, type PostCardProps } from './PostCard';

type FeedRowProps = Omit<PostCardProps, 'actions' | 'onOpenComments' | 'collapsedLines'> & {
    actions: RefObject<AppController>;
    inlineOpen: boolean;
    identities: AppController['postingIdentities'];
    cache: AppController['discussionCache'];
};

const FeedRow = memo(function FeedRow({ actions, inlineOpen, identities, cache, ...row }: FeedRowProps) {
    const { hole, onReport } = row;
    const openReference = (pid: number) => void actions.current.openReferencedPid(pid, hole);

    return (
        <>
            <PostCard
                {...row}
                actions={actions}
                onOpenComments={() => actions.current.openComments(hole)}
            />
            {inlineOpen && (
                <CommentsPanel
                    hole={hole}
                    displayMode="inline"
                    identities={identities}
                    cache={cache}
                    onClose={() => actions.current.closeInlineComments(hole.pid)}
                    onCommentPublished={() =>
                        actions.current.updateHole(hole.pid, (item) => ({ ...item, reply: item.reply + 1 }))
                    }
                    onBestAnswerSelected={() =>
                        actions.current.updateHole(hole.pid, (item) => ({ ...item, has_reward_good: 1 }))
                    }
                    onNotice={(message) => actions.current.setToast(message)}
                    onReport={onReport}
                    onPid={openReference}
                />
            )}
        </>
    );
});

export interface FeedItemsProps {
    actions: RefObject<AppController>;
    visibleHoles: AppController['visibleHoles'];
    bookmarkMenuPid: AppController['bookmarkMenuPid'];
    copyMenuPid: AppController['copyMenuPid'];
    bookmarkGroups: AppController['bookmarkGroups'];
    bookmarkBusy: AppController['bookmarkBusy'];
    likingPids: AppController['likingPids'];
    commentViewMode: AppController['commentViewMode'];
    expandedCommentPids: AppController['expandedCommentPids'];
    postingIdentities: AppController['postingIdentities'];
    discussionCache: AppController['discussionCache'];
    highlightTerms: AppController['highlightTerms'];
    blockingWords: AppController['blockingWords'];
    blockingWordMode: AppController['blockingWordMode'];
    onReport: FeedRowProps['onReport'];
}

export const FeedItems = memo(function FeedItems({
    actions,
    visibleHoles,
    bookmarkMenuPid,
    copyMenuPid,
    bookmarkGroups,
    bookmarkBusy,
    likingPids,
    commentViewMode,
    expandedCommentPids,
    postingIdentities,
    discussionCache,
    highlightTerms,
    blockingWords,
    blockingWordMode,
    onReport,
}: FeedItemsProps) {
    return visibleHoles.map((hole) => (
        <FeedRow
            key={hole.pid}
            actions={actions}
            hole={hole}
            onReport={onReport}
            bookmarkOpen={bookmarkMenuPid === hole.pid}
            copyOpen={copyMenuPid === hole.pid}
            bookmarkGroups={bookmarkGroups}
            bookmarkBusy={bookmarkBusy}
            praiseBusy={likingPids.has(hole.pid)}
            inlineOpen={commentViewMode === 'inline' && expandedCommentPids.has(hole.pid)}
            identities={postingIdentities}
            cache={discussionCache}
            highlightTerms={highlightTerms}
            blockingWords={blockingWords}
            blockingWordMode={blockingWordMode}
        />
    ));
});
