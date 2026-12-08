import { memo, type RefObject } from 'react';
import type { AppController } from '../../app/useAppController';
import { CommentsPanel } from '../comments/CommentsPanel';
import { PostCard, usePostActions, type PostCardProps } from './PostCard';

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

export const FeedItems = memo(function FeedItems({ controller, onReport }: {
    controller: AppController;
    onReport: FeedRowProps['onReport'];
}) {
    const actions = usePostActions(controller);

    return controller.visibleHoles.map((hole) => (
        <FeedRow
            key={hole.pid}
            actions={actions}
            hole={hole}
            onReport={onReport}
            bookmarkOpen={controller.bookmarkMenuPid === hole.pid}
            copyOpen={controller.copyMenuPid === hole.pid}
            bookmarkGroups={controller.bookmarkGroups}
            bookmarkBusy={controller.bookmarkBusy}
            praiseBusy={controller.likingPids.has(hole.pid)}
            inlineOpen={controller.commentViewMode === 'inline' && controller.expandedCommentPids.has(hole.pid)}
            identities={controller.postingIdentities}
            cache={controller.discussionCache}
            highlightTerms={controller.highlightTerms}
            blockingWords={controller.blockingWords}
            blockingWordMode={controller.blockingWordMode}
        />
    ));
});
