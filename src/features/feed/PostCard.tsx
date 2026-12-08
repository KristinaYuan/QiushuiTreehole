import { useLayoutEffect, useMemo, useRef, type ComponentProps, type RefObject } from 'react';
import type { AppController } from '../../app/useAppController';
import { HoleRow } from './HoleRow';

type WiredAction =
    | 'onOpenBookmarkMenu'
    | 'onToggleBookmarkDirect'
    | 'onOpenCopyMenu'
    | 'onToggleBookmark'
    | 'onCreateBookmark'
    | 'onCopy'
    | 'onTogglePraise'
    | 'onCopyPid'
    | 'onOpenReferencedHole';

type PostActions = Pick<
    AppController,
    | 'setBookmarkMenuPid'
    | 'setCopyMenuPid'
    | 'copyHole'
    | 'toggleBookmarkDirect'
    | 'toggleBookmarkFor'
    | 'createBookmarkFor'
    | 'togglePraiseFor'
    | 'copyPid'
    | 'openReferencedPid'
>;

export type PostCardProps = Omit<ComponentProps<typeof HoleRow>, WiredAction> & {
    actions: RefObject<PostActions>;
};

export function usePostActions<T extends PostActions>(controller: T) {
    // A memoized card still needs the actions from the latest committed render.
    const actions = useRef(controller);
    useLayoutEffect(() => {
        actions.current = controller;
    }, [controller]);
    return actions;
}

export function PostCard({ actions, ...row }: PostCardProps) {
    const { hole } = row;
    const handlers = useMemo(
        () => ({
            onOpenCopyMenu: () => {
                const { setBookmarkMenuPid, setCopyMenuPid } = actions.current;
                setBookmarkMenuPid(null);
                setCopyMenuPid((current) => (current === hole.pid ? null : hole.pid));
            },
            onCopy: (includeComments: boolean) => {
                actions.current.setCopyMenuPid(null);
                void actions.current.copyHole(hole, includeComments);
            },
            onOpenBookmarkMenu: () => {
                const { setBookmarkMenuPid, setCopyMenuPid } = actions.current;
                setCopyMenuPid(null);
                setBookmarkMenuPid((current) => (current === hole.pid ? null : hole.pid));
            },
            onToggleBookmarkDirect: () => void actions.current.toggleBookmarkDirect(hole),
            onToggleBookmark: (group: Parameters<PostActions['toggleBookmarkFor']>[1]) =>
                void actions.current.toggleBookmarkFor(hole, group),
            onCreateBookmark: (name: string) => void actions.current.createBookmarkFor(hole, name),
            onTogglePraise: () => void actions.current.togglePraiseFor(hole),
            onCopyPid: (pid: number) => void actions.current.copyPid(pid),
            onOpenReferencedHole: (pid: number) => void actions.current.openReferencedPid(pid, hole),
        }),
        [actions, hole],
    );

    return <HoleRow {...row} {...handlers} />;
}
