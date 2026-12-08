import type { FormEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    createBookmark,
    deleteBookmark,
    fetchBlockingWords,
    fetchBookmarks,
    fetchComments,
    fetchPostingIdentities,
    fetchTags,
    fetchUnreadNotificationCount,
    setBookmark,
    toggleHolePraise,
    updateBlockingWords,
} from '../api';
import { withBookmarkState, withoutBookmarkGroup } from '../lib/bookmarks';
import { writeClipboard } from '../lib/clipboard';
import { readPreference, writePreference } from '../lib/preferences';
import { commentSender, copyTime } from '../lib/presentation';
import { displayText } from '../normalize';
import { parseQuery, type ParsedQuery } from '../search';
import { useFeed } from './useFeed';
import { useDiscussionNavigation } from './useDiscussionNavigation';
import type {
    BookmarkGroup,
    BlockingWordMode,
    FeedMode,
    Hole,
    PostingIdentity,
    TagNode,
    ThemeMode,
    TreeholeComment,
} from '../types';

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
    const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
        const stored = readPreference('theme');
        return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    });
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeQuery, setActiveQuery] = useState<ParsedQuery>(() => parseQuery(''));
    const [recentSearches, setRecentSearches] = useState<string[]>(loadSearchHistory);
    const [selectedLabel, setSelectedLabel] = useState<number | undefined>();
    const [selectedBookmark, setSelectedBookmark] = useState<number | undefined>();
    const [tags, setTags] = useState<TagNode[]>([]);
    const [bookmarkGroups, setBookmarkGroups] = useState<BookmarkGroup[]>([]);
    const [blockingWords, setBlockingWords] = useState<string[]>([]);
    const [blockingWordMode, setBlockingWordMode] = useState<BlockingWordMode>(() =>
        readPreference('blocking-word-mode') === 'hide' ? 'hide' : 'collapse',
    );
    const [postingIdentities, setPostingIdentities] = useState<PostingIdentity[]>([]);
    const [identitiesLoading, setIdentitiesLoading] = useState(true);
    const [identitiesError, setIdentitiesError] = useState('');
    const [mineIdentityId, setMineIdentityId] = useState<number>();
    const mineIdentity = postingIdentities.find((identity) => identity.id === mineIdentityId) ?? postingIdentities[0];
    const feedIdentityId = mode === 'mine' ? mineIdentity?.id : undefined;
    const [bookmarkMenuPid, setBookmarkMenuPid] = useState<number | null>(null);
    const [copyMenuPid, setCopyMenuPid] = useState<number | null>(null);
    const [bookmarkBusy, setBookmarkBusy] = useState(false);
    const [bookmarkDeleteTarget, setBookmarkDeleteTarget] = useState<BookmarkGroup | null>(null);
    const [blockingWordsOpen, setBlockingWordsOpen] = useState(false);
    const [blockingWordsBusy, setBlockingWordsBusy] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [unreadNotifications, setUnreadNotifications] = useState(0);
    const [likingPids, setLikingPids] = useState<Set<number>>(() => new Set());
    const [toast, setToast] = useState('');
    const searchRef = useRef<HTMLInputElement>(null);
    const {
        holes, setHoles, page, hasMore, loading, setLoading, feedError, setRefreshKey,
        feedSentinelRef, visibleHoles, highlightTerms, loadFirstPage,
    } = useFeed({ mode, selectedBookmark, selectedLabel, feedIdentityId, activeQuery,
        blockingWords, blockingWordMode, setBookmarkMenuPid });
    const {
        commentViewMode, selectedHole, setSelectedHole, detailStack, discussionCache, detailLoadingPid,
        expandedCommentPids, toggleCommentView, openComments, closeInlineComments, closeHoleDetails,
        goBackInHoleDetails, openHoleDetails, openReferencedPid, resetDiscussions, mapOpenHoles, currentDetailHole,
    } = useDiscussionNavigation({ holes, blockingWords, blockingWordMode, setToast });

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

    const updateTheme = useCallback((preference: ThemeMode) => {
        const dark =
            preference === 'dark' || (preference === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
        document.documentElement.dataset.treeholeTheme = dark ? 'dark' : 'light';
    }, []);

    useEffect(() => {
        updateTheme(themeMode);
        writePreference('theme', themeMode);
        const media = matchMedia('(prefers-color-scheme: dark)');
        const listener = () => themeMode === 'system' && updateTheme(themeMode);
        media.addEventListener('change', listener);
        return () => media.removeEventListener('change', listener);
    }, [themeMode, updateTheme]);

    useEffect(() => {
        writePreference('search-history', JSON.stringify(recentSearches));
    }, [recentSearches]);

    useEffect(() => {
        writePreference('blocking-word-mode', blockingWordMode);
    }, [blockingWordMode]);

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
    }, [refreshPostingIdentities, refreshUnreadCount]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === '/' && event.target instanceof Element && !event.target.closest('input, textarea, select, dialog[open]')) {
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

    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(''), 2200);
        return () => window.clearTimeout(timer);
    }, [toast]);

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

    const clearRecentSearches = () => setRecentSearches([]);

    const clearSearch = () => {
        setQueryInput('');
        setActiveQuery(parseQuery(''));
        searchRef.current?.focus();
    };

    const cycleTheme = () => {
        const systemIsDark = matchMedia('(prefers-color-scheme: dark)').matches;
        setThemeMode((current) => {
            if (current === 'system') return systemIsDark ? 'light' : 'dark';
            if (current === 'light') return systemIsDark ? 'dark' : 'system';
            return systemIsDark ? 'system' : 'light';
        });
    };

    const updateHole = (pid: number, updater: (hole: Hole) => Hole) => {
        setHoles((current) => current.map((hole) => (hole.pid === pid ? updater(hole) : hole)));
        mapOpenHoles((hole) => (hole.pid === pid ? updater(hole) : hole));
    };

    const toggleBookmarkFor = async (hole: Hole, group: BookmarkGroup) => {
        const previousGroupId = hole.bookmark?.bookmark?.id ?? hole.attention_info?.bookmark_id;
        const remove = hole.is_follow === 1 && previousGroupId === group.id;
        setBookmarkBusy(true);
        try {
            await setBookmark(hole.pid, group.id, remove, hole.is_follow === 1, () => {
                updateHole(hole.pid, (current) => withBookmarkState(current, true));
            });
            updateHole(hole.pid, (current) => withBookmarkState(current, !remove, group));
            setBookmarkGroups((current) =>
                current.map((item) => {
                    if (typeof item.hole_count !== 'number') return item;
                    if (item.id === previousGroupId && (remove || previousGroupId !== group.id)) {
                        return { ...item, hole_count: Math.max(0, item.hole_count - 1) };
                    }
                    if (!remove && item.id === group.id && previousGroupId !== group.id) {
                        return { ...item, hole_count: item.hole_count + 1 };
                    }
                    return item;
                }),
            );
            if (mode === 'bookmarks' && (remove || (selectedBookmark && selectedBookmark !== group.id))) {
                setHoles((current) => current.filter((item) => item.pid !== hole.pid));
            }
            setToast(remove ? '已移出收藏夹' : `已保存到「${group.bookmark_name}」`);
            setBookmarkMenuPid(null);
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '收藏操作失败');
        } finally {
            setBookmarkBusy(false);
        }
    };

    const toggleBookmarkDirect = async (hole: Hole) => {
        const remove = hole.is_follow === 1;
        const previousGroupId = hole.bookmark?.bookmark?.id ?? hole.attention_info?.bookmark_id;
        setBookmarkBusy(true);
        try {
            await setBookmark(hole.pid, undefined, remove, hole.is_follow === 1);
            updateHole(hole.pid, (current) => withBookmarkState(current, !remove));
            if (remove && previousGroupId !== undefined) {
                setBookmarkGroups((current) =>
                    current.map((item) =>
                        item.id === previousGroupId && typeof item.hole_count === 'number'
                            ? { ...item, hole_count: Math.max(0, item.hole_count - 1) }
                            : item,
                    ),
                );
            }
            if (mode === 'bookmarks' && remove) {
                setHoles((current) => current.filter((item) => item.pid !== hole.pid));
            }
            setToast(remove ? '已取消收藏' : '已收藏');
            setBookmarkMenuPid(null);
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '收藏操作失败');
        } finally {
            setBookmarkBusy(false);
        }
    };

    const createBookmarkFor = async (hole: Hole, name: string) => {
        setBookmarkBusy(true);
        try {
            const previousGroupId = hole.bookmark?.bookmark?.id ?? hole.attention_info?.bookmark_id;
            const group = await createBookmark(name);
            setBookmarkGroups((current) => [...current, { ...group, hole_count: 0 }]);
            await setBookmark(hole.pid, group.id, false, hole.is_follow === 1, () => {
                updateHole(hole.pid, (current) => withBookmarkState(current, true));
            });
            updateHole(hole.pid, (current) => withBookmarkState(current, true, group));
            setBookmarkGroups((current) =>
                current.map((item) => {
                    if (item.id === group.id) return { ...item, hole_count: 1 };
                    if (item.id === previousGroupId && typeof item.hole_count === 'number') {
                        return { ...item, hole_count: Math.max(0, item.hole_count - 1) };
                    }
                    return item;
                }),
            );
            if (mode === 'bookmarks' && selectedBookmark && selectedBookmark !== group.id) {
                setHoles((current) => current.filter((item) => item.pid !== hole.pid));
            }
            setToast(`已创建并保存到「${name}」`);
            setBookmarkMenuPid(null);
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '创建收藏夹失败');
        } finally {
            setBookmarkBusy(false);
        }
    };

    const createEmptyBookmark = async (name: string) => {
        setBookmarkBusy(true);
        try {
            const group = await createBookmark(name);
            setBookmarkGroups((current) =>
                current.some((item) => item.id === group.id)
                    ? current
                    : [...current, { ...group, hole_count: group.hole_count ?? 0 }],
            );
            setToast(`已创建收藏夹「${name}」`);
            return true;
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '创建收藏夹失败');
            return false;
        } finally {
            setBookmarkBusy(false);
        }
    };

    const deleteBookmarkGroup = async () => {
        const group = bookmarkDeleteTarget;
        if (!group || bookmarkBusy) return;
        setBookmarkBusy(true);
        try {
            await deleteBookmark(group.id);
            setBookmarkGroups((current) => current.filter((item) => item.id !== group.id));
            setHoles((current) => current.map((hole) => withoutBookmarkGroup(hole, group.id)));
            mapOpenHoles((hole) => withoutBookmarkGroup(hole, group.id));
            setBookmarkDeleteTarget(null);
            if (selectedBookmark === group.id) {
                setSelectedBookmark(undefined);
                setRefreshKey((key) => key + 1);
            }
            setToast(`已删除收藏夹「${group.bookmark_name}」`);
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '删除收藏夹失败');
        } finally {
            setBookmarkBusy(false);
        }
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

    const saveBlockingWords = async (words: string[], nextMode: BlockingWordMode) => {
        setBlockingWordsBusy(true);
        try {
            const normalizedWords = [...new Set(words.map((word) => word.trim()).filter(Boolean))];
            await updateBlockingWords(normalizedWords);
            setBlockingWords(normalizedWords);
            setBlockingWordMode(nextMode);
            setBlockingWordsOpen(false);
            setToast(nextMode === 'hide' ? '屏蔽词已更新，将彻底隐藏匹配内容' : '屏蔽词已更新，将折叠匹配内容');
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '屏蔽词更新失败');
        } finally {
            setBlockingWordsBusy(false);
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
