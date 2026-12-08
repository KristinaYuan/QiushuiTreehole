import { memo, useLayoutEffect, useRef, type ComponentProps, type RefObject } from 'react';
import type { AppController } from '../../app/useAppController';
import { CommentsPanel } from '../comments/CommentsPanel';
import { HoleRow } from './HoleRow';

type FeedRowProps = Pick<ComponentProps<typeof HoleRow>,
    'hole' | 'bookmarkOpen' | 'copyOpen' | 'bookmarkGroups' | 'bookmarkBusy' | 'praiseBusy' |
    'onReport' | 'highlightTerms' | 'blockingWords' | 'blockingWordMode'> & {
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
            <HoleRow
                {...row}
                onOpenCopyMenu={() => {
                    const { setBookmarkMenuPid, setCopyMenuPid } = actions.current;
                    setBookmarkMenuPid(null);
                    setCopyMenuPid((current) => current === hole.pid ? null : hole.pid);
                }}
                onCopy={(includeComments) => {
                    actions.current.setCopyMenuPid(null);
                    void actions.current.copyHole(hole, includeComments);
                }}
                onOpenComments={() => actions.current.openComments(hole)}
                onOpenBookmarkMenu={() => {
                    const { setBookmarkMenuPid, setCopyMenuPid } = actions.current;
                    setCopyMenuPid(null);
                    setBookmarkMenuPid((current) => current === hole.pid ? null : hole.pid);
                }}
                onToggleBookmarkDirect={() => void actions.current.toggleBookmarkDirect(hole)}
                onToggleBookmark={(group) => void actions.current.toggleBookmarkFor(hole, group)}
                onCreateBookmark={(name) => void actions.current.createBookmarkFor(hole, name)}
                onTogglePraise={() => void actions.current.togglePraiseFor(hole)}
                onCopyPid={(pid) => void actions.current.copyPid(pid)}
                onOpenReferencedHole={openReference}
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
    // Feed controls can update the controller without changing most rows.
    // Events consult the committed controller so memoized rows retain current actions.
    const actions = useRef(controller);
    useLayoutEffect(() => { actions.current = controller; }, [controller]);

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
