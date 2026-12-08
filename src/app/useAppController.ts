import type { FormEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    fetchBlockingWords,
    fetchBookmarks,
    fetchComments,
    fetchPostingIdentities,
    fetchTags,
    fetchUnreadNotificationCount,
    holeCache,
    toggleHolePraise,
} from '../api';
import { writeClipboard } from '../lib/clipboard';
import { readPreference, writePreference } from '../lib/preferences';
import { commentSender, copyTime } from '../lib/presentation';
import { displayText } from '../normalize';
import { parseQuery, type ParsedQuery } from '../search';
import type { FeedMode, Hole, PostingIdentity, TagNode, TreeholeComment } from '../types';
import { useBlockingWords } from './useBlockingWords';
import { useBookmarks } from './useBookmarks';
import { useDiscussionNavigation } from './useDiscussionNavigation';
import { useFeed } from './useFeed';
import { useTheme } from './useTheme';
import { useToast } from './useToast';

const SEARCH_HISTORY_LIMIT = 8;

function loadSearchHistory() {
    try {
        const stored = JSON.parse(readPreference('search-history') ?? '[]');
        return Array.isArray(stored)
            ? stored
                  .filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
                  .slice(0, SEARCH_HISTORY_LIMIT)
            : [];
    } catch {
        return [];
    }
}

export function useAppController() {
    const [mode, setMode] = useState<FeedMode>('latest');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeQuery, setActiveQuery] = useState<ParsedQuery>(() => parseQuery(''));
    const [recentSearches, setRecentSearches] = useState<string[]>(loadSearchHistory);
    const [selectedLabel, setSelectedLabel] = useState<number | undefined>();
    const [selectedBookmark, setSelectedBookmark] = useState<number | undefined>();
    const [tags, setTags] = useState<TagNode[]>([]);
    const [postingIdentities, setPostingIdentities] = useState<PostingIdentity[]>([]);
    const [identitiesLoading, setIdentitiesLoading] = useState(true);
    const [identitiesError, setIdentitiesError] = useState('');
    const [mineIdentityId, setMineIdentityId] = useState<number>();
    const mineIdentity =
        postingIdentities.find((identity) => identity.id === mineIdentityId) ?? postingIdentities[0];
    const feedIdentityId = mode === 'mine' ? mineIdentity?.id : undefined;
    const [bookmarkMenuPid, setBookmarkMenuPid] = useState<number | null>(null);
    const [copyMenuPid, setCopyMenuPid] = useState<number | null>(null);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [unreadNotifications, setUnreadNotifications] = useState(0);
    const [likingPids, setLikingPids] = useState<Set<number>>(() => new Set());
    const searchRef = useRef<HTMLInputElement>(null);

    const { themeMode, cycleTheme } = useTheme();
    const { toast, setToast } = useToast();
    const {
        blockingWords,
        setBlockingWords,
        blockingWordMode,
        blockingWordsOpen,
        setBlockingWordsOpen,
        blockingWordsBusy,
        saveBlockingWords,
    } = useBlockingWords(setToast);

    const {
        holes,
        setHoles,
        page,
        hasMore,
        loading,
        setLoading,
        feedError,
        setRefreshKey,
        feedSentinelRef,
        visibleHoles,
        highlightTerms,
        loadFirstPage,
    } = useFeed({
        mode,
        selectedBookmark,
        selectedLabel,
        feedIdentityId,
        activeQuery,
        blockingWords,
        blockingWordMode,
        setBookmarkMenuPid,
    });

    const {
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
        currentDetailHole,
    } = useDiscussionNavigation({ holes, blockingWords, blockingWordMode, setToast });

    const updateHole = useCallback(
        (pid: number, updater: (hole: Hole) => Hole) => {
            setHoles((current) =>
                current.map((hole) => {
                    if (hole.pid !== pid) return hole;
                    const next = updater(hole);
                    holeCache.write(next);
                    return next;
                }),
            );
            mapOpenHoles((hole) => {
                if (hole.pid !== pid) return hole;
                const next = updater(hole);
                holeCache.write(next);
                return next;
            });
        },
        [mapOpenHoles, setHoles],
    );

    const {
        bookmarkGroups,
        setBookmarkGroups,
        bookmarkBusy,
        bookmarkDeleteTarget,
        setBookmarkDeleteTarget,
        toggleBookmarkFor,
        toggleBookmarkDirect,
        createBookmarkFor,
        createEmptyBookmark,
        deleteBookmarkGroup,
    } = useBookmarks({
        mode,
        selectedBookmark,
        setSelectedBookmark,
        setBookmarkMenuPid,
        setHoles,
        updateHole,
        mapOpenHoles,
        setRefreshKey,
        setToast,
    });

    const setQueryInput = (value: string) => {
        if (searchRef.current) searchRef.current.value = value;
    };

    const refreshUnreadCount = useCallback(async () => {
        const results = await Promise.allSettled([
            fetchUnreadNotificationCount('int_msg'),
            fetchUnreadNotificationCount('sys_msg'),
        ]);
        setUnreadNotifications(
            results.reduce((total, result) => total + (result.status === 'fulfilled' ? result.value : 0), 0),
        );
    }, []);

    useEffect(() => {
        writePreference('search-history', JSON.stringify(recentSearches));
    }, [recentSearches]);

    const refreshPostingIdentities = useCallback(async () => {
        setIdentitiesLoading(true);
        setIdentitiesError('');
        try {
            setPostingIdentities(await fetchPostingIdentities());
        } catch (error) {
            setIdentitiesError(error instanceof Error ? error.message : '读取昵称失败');
        } finally {
            setIdentitiesLoading(false);
        }
    }, []);

    useEffect(() => {
        Promise.allSettled([fetchTags(), fetchBookmarks(), fetchBlockingWords()]).then(
            ([tagsResult, bookmarksResult, blockingWordsResult]) => {
                if (tagsResult.status === 'fulfilled') setTags(tagsResult.value);
                if (bookmarksResult.status === 'fulfilled') setBookmarkGroups(bookmarksResult.value);
                if (blockingWordsResult.status === 'fulfilled') setBlockingWords(blockingWordsResult.value);
            },
        );
        void refreshPostingIdentities();
        void refreshUnreadCount();
    }, [refreshPostingIdentities, refreshUnreadCount, setBlockingWords, setBookmarkGroups]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== '/' && event.key !== 'Escape') return;
            if (document.querySelector('dialog:modal')) return;
            if (
                event.key === '/' &&
                event.target instanceof Element &&
                !event.target.closest('input, textarea, select')
            ) {
                event.preventDefault();
                searchRef.current?.focus();
            }
            if (event.key === 'Escape') {
                setBookmarkMenuPid(null);
                setMobileMenuOpen(false);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    const switchMode = (nextMode: FeedMode, bookmarkId?: number) => {
        if (nextMode !== mode) setLoading(true);
        setMode(nextMode);
        setSelectedBookmark(bookmarkId);
        setSelectedLabel(undefined);
        setQueryInput('');
        setActiveQuery(parseQuery(''));
        resetDiscussions();
        setCopyMenuPid(null);
        setMobileMenuOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const selectMineIdentity = (id: number) => {
        if (id === mineIdentity?.id || !postingIdentities.some((identity) => identity.id === id)) return;
        setLoading(true);
        setMineIdentityId(id);
    };

    const goHome = () => {
        switchMode('latest');
        setRefreshKey((key) => key + 1);
    };

    const activateSearch = (source: string) => {
        const normalizedSource = source.trim();
        if (mode === 'mine' && normalizedSource) setMode('latest');
        setActiveQuery(parseQuery(normalizedSource));
        resetDiscussions();
        setCopyMenuPid(null);
        setSelectedBookmark(undefined);
        if (normalizedSource) {
            setRecentSearches((current) =>
                [normalizedSource, ...current.filter((item) => item !== normalizedSource)].slice(
                    0,
                    SEARCH_HISTORY_LIMIT,
                ),
            );
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        activateSearch(searchRef.current?.value ?? '');
    };

    const selectRecentSearch = (source: string) => {
        setQueryInput(source);
        activateSearch(source);
    };

    const removeRecentSearch = (source: string) =>
        setRecentSearches((current) => current.filter((item) => item !== source));

    const clearRecentSearches = () => setRecentSearches([]);

    const clearSearch = () => {
        setQueryInput('');
        setActiveQuery(parseQuery(''));
        searchRef.current?.focus();
    };

    const togglePraiseFor = async (hole: Hole) => {
        if (likingPids.has(hole.pid)) return;
        const wasPraised = hole.is_praise === 1;
        const currentCount = hole.praise_num_show ?? hole.praise_num ?? 0;
        const nextCount = Math.max(0, currentCount + (wasPraised ? -1 : 1));
        setLikingPids((current) => new Set(current).add(hole.pid));
        updateHole(hole.pid, (current) => ({
            ...current,
            is_praise: wasPraised ? 0 : 1,
            praise_num: nextCount,
            praise_num_show: nextCount,
        }));
        try {
            await toggleHolePraise(hole.pid);
        } catch (nextError) {
            updateHole(hole.pid, (current) => ({
                ...current,
                is_praise: hole.is_praise,
                praise_num: hole.praise_num,
                praise_num_show: hole.praise_num_show,
            }));
            setToast(nextError instanceof Error ? nextError.message : '点赞操作失败');
        } finally {
            setLikingPids((current) => {
                const next = new Set(current);
                next.delete(hole.pid);
                return next;
            });
        }
    };

    const copyHole = async (hole: Hole, includeComments: boolean) => {
        try {
            let output = `#${hole.pid} ${copyTime(hole.timestamp)} 关注数：${hole.likenum ?? 0} 回复数：${hole.reply ?? 0}\n${displayText(hole.text) || (hole.type === 'image' ? '[图片]' : '')}`;
            if (includeComments && hole.reply > 0) {
                setToast('正在整理正文和评论...');
                const allComments: TreeholeComment[] = [];
                let nextPage = 1;
                let finalPage = 1;
                do {
                    const result = await fetchComments(hole, nextPage, 'asc');
                    allComments.push(...result.items);
                    finalPage = result.lastPage;
                    nextPage += 1;
                } while (nextPage <= finalPage);
                output += `\n${allComments
                    .map((comment) => {
                        const sender = commentSender(comment);
                        return `#${comment.cid} ${copyTime(comment.timestamp)}\n[${sender}] ${displayText(comment.text) || (comment.media_ids ? '[图片]' : '')}`;
                    })
                    .join('\n')}`;
            }
            await writeClipboard(output);
            setToast(includeComments ? '已复制正文和评论' : '已复制正文');
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '复制失败');
        }
    };

    const copyPid = async (pid: number) => {
        try {
            await writeClipboard(String(pid));
            setToast(`${pid} 洞号已复制`);
        } catch {
            setToast('复制洞号失败');
        }
    };

    const handlePublished = (hole: Hole) => {
        setMode('latest');
        setSelectedBookmark(undefined);
        setSelectedLabel(undefined);
        setQueryInput('');
        setActiveQuery(parseQuery(''));
        setHoles((current) => [hole, ...current.filter((item) => item.pid !== hole.pid)]);
    };

    const isSearching = Boolean(activeQuery.source || selectedLabel);

    return {
        mode,
        themeMode,
        commentViewMode,
        mobileMenuOpen,
        setMobileMenuOpen,
        recentSearches,
        activeQuery,
        selectedLabel,
        setSelectedLabel,
        selectedBookmark,
        tags,
        bookmarkGroups,
        blockingWords,
        blockingWordMode,
        postingIdentities,
        identitiesLoading,
        identitiesError,
        refreshPostingIdentities,
        mineIdentity,
        selectMineIdentity,
        holes,
        page,
        hasMore,
        loading,
        feedError,
        setRefreshKey,
        selectedHole,
        setSelectedHole,
        detailStack,
        discussionCache,
        detailLoadingPid,
        expandedCommentPids,
        bookmarkMenuPid,
        setBookmarkMenuPid,
        copyMenuPid,
        setCopyMenuPid,
        bookmarkBusy,
        bookmarkDeleteTarget,
        setBookmarkDeleteTarget,
        blockingWordsOpen,
        setBlockingWordsOpen,
        blockingWordsBusy,
        notificationsOpen,
        setNotificationsOpen,
        unreadNotifications,
        likingPids,
        toast,
        setToast,
        searchRef,
        feedSentinelRef,
        refreshUnreadCount,
        visibleHoles,
        highlightTerms,
        switchMode,
        goHome,
        submitSearch,
        selectRecentSearch,
        removeRecentSearch,
        clearRecentSearches,
        clearSearch,
        cycleTheme,
        toggleCommentView,
        openComments,
        closeInlineComments,
        closeHoleDetails,
        goBackInHoleDetails,
        openHoleDetails,
        openReferencedPid,
        loadFirstPage,
        updateHole,
        toggleBookmarkDirect,
        toggleBookmarkFor,
        createBookmarkFor,
        createEmptyBookmark,
        deleteBookmarkGroup,
        togglePraiseFor,
        copyHole,
        copyPid,
        saveBlockingWords,
        handlePublished,
        isSearching,
        currentDetailHole,
    };
}

export type AppController = ReturnType<typeof useAppController>;
