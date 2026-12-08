import { Fragment, memo } from 'react';
import type { ReportTarget } from '../../api';
import type { AppController } from '../../app/useAppController';
import { CommentsPanel } from '../comments/CommentsPanel';
import { HoleRow } from './HoleRow';

export const FeedItems = memo(function FeedItems({ controller, onReport }: {
    controller: AppController;
    onReport: (target: ReportTarget) => void;
}) {
    const {
        visibleHoles,
        bookmarkMenuPid,
        copyMenuPid,
        setBookmarkMenuPid,
        setCopyMenuPid,
        copyHole,
        bookmarkGroups,
        bookmarkBusy,
        likingPids,
        openComments,
        toggleBookmarkDirect,
        toggleBookmarkFor,
        createBookmarkFor,
        togglePraiseFor,
        copyPid,
        openReferencedPid,
        highlightTerms,
        blockingWords,
        blockingWordMode,
        commentViewMode,
        expandedCommentPids,
        postingIdentities,
        closeInlineComments,
        updateHole,
        setToast,
    } = controller;

    return visibleHoles.map((hole) => (
        <Fragment key={hole.pid}>
            <HoleRow
                hole={hole}
                bookmarkOpen={bookmarkMenuPid === hole.pid}
                copyOpen={copyMenuPid === hole.pid}
                onOpenCopyMenu={() => {
                    setBookmarkMenuPid(null);
                    setCopyMenuPid((current) =>
                        current === hole.pid ? null : hole.pid,
                    );
                }}
                onCopy={(includeComments: boolean) => {
                    setCopyMenuPid(null);
                    void copyHole(hole, includeComments);
                }}
                bookmarkGroups={bookmarkGroups}
                bookmarkBusy={bookmarkBusy}
                praiseBusy={likingPids.has(hole.pid)}
                onOpenComments={() => openComments(hole)}
                onOpenBookmarkMenu={() => {
                    setCopyMenuPid(null);
                    setBookmarkMenuPid((current) => (current === hole.pid ? null : hole.pid));
                }}
                onToggleBookmarkDirect={() => void toggleBookmarkDirect(hole)}
                onToggleBookmark={(group) => void toggleBookmarkFor(hole, group)}
                onCreateBookmark={(name) => void createBookmarkFor(hole, name)}
                onTogglePraise={() => void togglePraiseFor(hole)}
                onReport={onReport}
                onCopyPid={(pid) => void copyPid(pid)}
                onOpenReferencedHole={(pid) => void openReferencedPid(pid, hole)}
                highlightTerms={highlightTerms}
                blockingWords={blockingWords}
                blockingWordMode={blockingWordMode}
            />
            {commentViewMode === 'inline' && expandedCommentPids.has(hole.pid) && (
                <CommentsPanel
                    hole={hole}
                    displayMode="inline"
                    identities={postingIdentities}
                    onClose={() => closeInlineComments(hole.pid)}
                    onCommentPublished={() =>
                        updateHole(hole.pid, (item) => ({ ...item, reply: item.reply + 1 }))
                    }
                    onBestAnswerSelected={() =>
                        updateHole(hole.pid, (item) => ({ ...item, has_reward_good: 1 }))
                    }
                    onNotice={setToast}
                    onReport={onReport}
                    onPid={(pid) => void openReferencedPid(pid, hole)}
                />
            )}
        </Fragment>
    ));
});
