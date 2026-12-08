import {
    BookmarkRegular,
    CheckRegular,
    CoinRegular,
    Home4Regular,
    InformationRegular,
    LeafRegular,
    Loading3Regular,
    Refresh3Regular,
    User4Regular,
} from '@mingcute/react/core-regular';
import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getDeviceUuid, isDemo, type ReportTarget } from '../api';
import { AccountMenu } from '../features/account/AccountMenu';
import { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import { BookmarkDeleteDialog } from '../features/bookmarks/BookmarkDialogs';
import { CommentsPanel } from '../features/comments/CommentsPanel';
import { DiscussionSheet } from '../features/comments/DiscussionSheet';
import { Composer } from '../features/composer/Composer';
import { FeedItems } from '../features/feed/FeedItems';
import { EmptyState, LoadingRows } from '../features/feed/FeedStates';
import { PostCard, usePostActions } from '../features/feed/PostCard';
import { NotificationCenter } from '../features/notifications/NotificationCenter';
import { AboutDialog } from '../features/settings/AboutDialog';
import { BackgroundDialog, readBackgroundEffects } from '../features/settings/BackgroundDialog';
import { BlockingWordsDialog } from '../features/settings/BlockingWordsDialog';
import { ReportDialog } from '../features/settings/ReportDialog';
import { ThemeColorDialog } from '../features/settings/ThemeColorDialog';
import { loadCustomBackgroundUrl } from '../lib/backgroundStore';
import { writePreference, readPreference } from '../lib/preferences';
import { normalizeThemeColor, themeColorPalette } from '../lib/themeColor';
import { useMediaQuery } from '../lib/useMediaQuery';
import type { BookmarkGroup } from '../types';
import { MobileNav } from './MobileNav';
import { SideTools } from './SideTools';
import { TopBar } from './TopBar';
import type { AppController } from './useAppController';

export function AppView({ controller }: { controller: AppController }) {
    const {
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
        closeHoleDetails,
        goBackInHoleDetails,
        openHoleDetails,
        openReferencedPid,
        loadFirstPage,
        updateHole,
        createEmptyBookmark,
        deleteBookmarkGroup,
        saveBlockingWords,
        handlePublished,
        isSearching,
        currentDetailHole,
    } = controller;
    const postActions = usePostActions(controller);
    const compactSideTools = useMediaQuery('(max-width: 1060px)');
    const sheetHole = currentDetailHole ?? (commentViewMode === 'modal' ? selectedHole : null);
    const closeDiscussion = currentDetailHole ? closeHoleDetails : () => setSelectedHole(null);
    const [backgroundOpen, setBackgroundOpen] = useState(false);
    const [background, setBackground] = useState<string | null>(null);
    const backgroundUrlRef = useRef<string | null>(null);
    const bookmarkFallbackFocusRef = useRef<HTMLButtonElement>(null);
    const [backgroundEffects, setBackgroundEffects] = useState(readBackgroundEffects);
    const [aboutOpen, setAboutOpen] = useState(false);
    const [themeColorOpen, setThemeColorOpen] = useState(false);
    const [themeColor, setThemeColor] = useState(() => normalizeThemeColor(readPreference('theme-color')));
    const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
    const [accountMenu, setAccountMenu] = useState<'desktop' | 'mobile' | null>(null);
    const accountState = useTreeholeAccount();
    const { refresh: refreshAccount } = accountState;

    const applyBackground = useCallback((nextUrl: string | null) => {
        const previous = backgroundUrlRef.current;
        if (previous && previous !== nextUrl && previous.startsWith('blob:')) {
            URL.revokeObjectURL(previous);
        }
        backgroundUrlRef.current = nextUrl;
        setBackground(nextUrl);
    }, []);

    useEffect(() => {
        let active = true;
        void loadCustomBackgroundUrl().then((url) => {
            if (!active) {
                if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
                return;
            }
            applyBackground(url);
        });
        return () => {
            active = false;
            const current = backgroundUrlRef.current;
            if (current && current.startsWith('blob:')) URL.revokeObjectURL(current);
            backgroundUrlRef.current = null;
        };
    }, [applyBackground]);

    useEffect(() => {
        if (mode === 'bounty') refreshAccount();
    }, [mode, refreshAccount]);

    useLayoutEffect(() => {
        if (!themeColor) return;
        const palette = themeColorPalette(themeColor);
        const style = document.documentElement.style;
        style.setProperty('--custom-light-accent', palette.light);
        style.setProperty('--custom-dark-accent', palette.dark);
        style.setProperty('--custom-primary-action', palette.action);
        style.setProperty('--custom-dark-action', palette.darkAction);
        style.setProperty('--custom-primary-hover', 'color-mix(in srgb, var(--primary-action) 91%, black)');
        style.setProperty('--custom-primary-pressed', 'color-mix(in srgb, var(--primary-action) 80%, black)');
        style.setProperty('--custom-emblem-opacity', '0');
        return () => {
            style.removeProperty('--custom-light-accent');
            style.removeProperty('--custom-dark-accent');
            style.removeProperty('--custom-primary-action');
            style.removeProperty('--custom-dark-action');
            style.removeProperty('--custom-primary-hover');
            style.removeProperty('--custom-primary-pressed');
            style.removeProperty('--custom-emblem-opacity');
        };
    }, [themeColor]);

    useLayoutEffect(() => {
        const root = document.documentElement;
        root.style.setProperty('--control-blur', `${backgroundEffects.controlBlur}px`);
        return () => {
            root.style.removeProperty('--control-blur');
        };
    }, [backgroundEffects.controlBlur]);

    const sideToolsProps = {
        mode,
        bookmarkGroups,
        selectedBookmark,
        bookmarkBusy,
        tags,
        selectedLabel,
        blockingWordsCount: blockingWords.length,
        hasBackground: Boolean(background),
        themeColor,
        onSwitchBookmarks: (id?: number) => switchMode('bookmarks', id),
        onCreateBookmark: createEmptyBookmark,
        onRequestDeleteBookmark: (group: BookmarkGroup, fallbackFocus: HTMLButtonElement | null) => {
            bookmarkFallbackFocusRef.current = fallbackFocus;
            setBookmarkDeleteTarget(group);
        },
        onSelectTag: (value?: number) => {
            if (mode === 'mine') switchMode('latest');
            setSelectedLabel(value);
            setMobileMenuOpen(false);
        },
        onOpenBlockingWords: () => {
            setBlockingWordsOpen(true);
            setMobileMenuOpen(false);
        },
        onOpenBackground: () => {
            setBackgroundOpen(true);
            setMobileMenuOpen(false);
        },
        onOpenThemeColor: () => {
            setThemeColorOpen(true);
            setMobileMenuOpen(false);
        },
        onOpenAbout: () => {
            setAboutOpen(true);
            setMobileMenuOpen(false);
        },
    };

    return (
        <div
            className={`app-shell${background ? ' has-custom-background' : ''}`}
            style={
                background
                    ? ({
                          '--background-opacity': 1 - backgroundEffects.transparency / 100,
                          '--background-blur': `${backgroundEffects.backgroundBlur}px`,
                      } as CSSProperties)
                    : undefined
            }
            onClick={() => {
                setBookmarkMenuPid(null);
                setCopyMenuPid(null);
                setMobileMenuOpen(false);
            }}
        >
            {background && (
                <div className="custom-background" aria-hidden="true">
                    <img src={background} alt="" />
                </div>
            )}
            {mobileMenuOpen && (
                <button
                    type="button"
                    className="mobile-drawer-scrim"
                    aria-label="关闭导航"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}
            <aside
                className={`left-rail ${mobileMenuOpen ? 'mobile-open' : ''}`}
                onClick={(event) => event.stopPropagation()}
            >
                <AccountMenu
                    open={accountMenu === 'desktop'}
                    state={accountState}
                    onNotice={setToast}
                    identities={postingIdentities}
                    identitiesLoading={identitiesLoading}
                    identitiesError={identitiesError}
                    onOpenChange={(open) => setAccountMenu(open ? 'desktop' : null)}
                />
                <nav aria-label="主导航">
                    <button type="button" className={mode === 'latest' ? 'active' : ''} onClick={goHome}>
                        <Home4Regular size={19} />
                        <span>最新</span>
                    </button>
                    <button
                        type="button"
                        className={mode === 'bookmarks' ? 'active' : ''}
                        onClick={() => switchMode('bookmarks')}
                    >
                        <BookmarkRegular size={19} />
                        <span>关注</span>
                    </button>
                    <button
                        type="button"
                        className={mode === 'bounty' ? 'active' : ''}
                        onClick={() => switchMode('bounty')}
                    >
                        <CoinRegular size={19} />
                        <span>悬赏</span>
                    </button>
                    <button
                        type="button"
                        className={mode === 'mine' ? 'active' : ''}
                        onClick={() => switchMode('mine')}
                    >
                        <User4Regular size={19} />
                        <span>我的</span>
                    </button>
                </nav>
                {compactSideTools && (
                    <div className="rail-context-tools" aria-label="内容管理">
                        <SideTools {...sideToolsProps} tagMenuPlacement="right" />
                    </div>
                )}
                <div className="rail-footer">
                    <span className="rail-connection">
                        <span className="status-dot" />
                        {isDemo ? '本地预览' : '已连接树洞'}
                    </span>
                    <a className="rail-credit" href="https://github.com/zhuozhiyongde/Treehole-Art">
                        基于 Treehole-Art · Arthals
                    </a>
                </div>
            </aside>

            <main className="main-column">
                <TopBar
                    mobileMenuOpen={mobileMenuOpen}
                    onToggleMobileMenu={() => setMobileMenuOpen((open) => !open)}
                    accountMenuOpen={accountMenu === 'mobile'}
                    onAccountMenuOpenChange={(open) => {
                        setAccountMenu(open ? 'mobile' : null);
                        if (open) setMobileMenuOpen(false);
                    }}
                    accountState={accountState}
                    postingIdentities={postingIdentities}
                    identitiesLoading={identitiesLoading}
                    identitiesError={identitiesError}
                    onNotice={setToast}
                    searchRef={searchRef}
                    recentSearches={recentSearches}
                    onSubmitSearch={submitSearch}
                    onSelectRecentSearch={selectRecentSearch}
                    onRemoveRecentSearch={removeRecentSearch}
                    onClearRecentSearches={clearRecentSearches}
                    onClearSearch={clearSearch}
                    unreadNotifications={unreadNotifications}
                    onOpenNotifications={() => setNotificationsOpen(true)}
                    commentViewMode={commentViewMode}
                    onToggleCommentView={toggleCommentView}
                    themeMode={themeMode}
                    onCycleTheme={cycleTheme}
                />

                <Composer
                    tags={tags}
                    identities={postingIdentities}
                    onPublished={(hole) => {
                        handlePublished(hole);
                        if (Number(hole.kind) === 1) refreshAccount();
                    }}
                    onNotice={setToast}
                />

                <div className="feed-heading">
                    <div className="feed-heading-title">
                        <h1>
                            {mode === 'mine'
                                ? mineIdentity
                                    ? `${mineIdentity.exclusive_id}发布的`
                                    : '我的'
                                : mode === 'latest'
                                  ? '最新树洞'
                                  : mode === 'bounty'
                                    ? '悬赏树洞'
                                    : '我的关注'}
                        </h1>
                        {mode === 'bounty' && (
                            <span
                                className="leaf-balance"
                                role="status"
                                title={accountState.error || undefined}
                            >
                                <LeafRegular size={16} aria-hidden="true" />
                                {accountState.account?.leafBalance ?? (accountState.loading ? '…' : '—')} 树叶
                            </span>
                        )}
                        {mode === 'mine' && postingIdentities.length > 1 && (
                            <select
                                className="mine-identity-picker"
                                aria-label="切换发布昵称"
                                value={mineIdentity?.id}
                                onChange={(event) => selectMineIdentity(Number(event.currentTarget.value))}
                            >
                                {postingIdentities.map((identity) => (
                                    <option key={identity.id} value={identity.id}>
                                        {identity.exclusive_id}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                    <button
                        type="button"
                        className="feed-refresh-button"
                        onClick={() => {
                            if (mode === 'mine' && !mineIdentity) void refreshPostingIdentities();
                            else setRefreshKey((key) => key + 1);
                            if (mode === 'bounty') refreshAccount();
                        }}
                    >
                        <Refresh3Regular size={16} />
                        刷新
                    </button>
                </div>

                {activeQuery.hasAdvanced && (
                    <div className="query-summary" role="status">
                        <div className="query-chips">
                            {activeQuery.orQueries.length === 1 && (
                                <span className="query-chip neutral">搜索 · {activeQuery.baseQuery}</span>
                            )}
                            {activeQuery.orQueries.length > 1 &&
                                activeQuery.orQueries.map((term) => (
                                    <span className="query-chip neutral" key={`o-${term}`}>
                                        或 · {term}
                                    </span>
                                ))}
                            {activeQuery.excludes.map((term) => (
                                <span className="query-chip exclude" key={`e-${term}`}>
                                    排除 · {term}
                                </span>
                            ))}
                        </div>
                        <span>
                            {visibleHoles.length}/{holes.length} 匹配
                        </span>
                    </div>
                )}

                <section className="feed" aria-live="polite">
                    {loading || (mode === 'mine' && identitiesLoading && !mineIdentity) ? (
                        <LoadingRows />
                    ) : mode === 'mine' && !mineIdentity ? (
                        <EmptyState
                            mode={mode}
                            searching={false}
                            message={identitiesError || '暂无审核通过的昵称'}
                        />
                    ) : feedError && !holes.length ? (
                        <div className="error-state">
                            <InformationRegular size={22} />
                            <strong>{feedError}</strong>
                            <button
                                type="button"
                                onClick={
                                    feedError.includes('登录')
                                        ? () =>
                                              window.location.assign(
                                                  `/redirect_iaaa_login?uuid=${encodeURIComponent(getDeviceUuid())}`,
                                              )
                                        : loadFirstPage
                                }
                            >
                                {feedError.includes('登录') ? '重新登录' : '重试'}
                            </button>
                        </div>
                    ) : visibleHoles.length ? (
                        <>
                            <FeedItems
                                actions={postActions}
                                visibleHoles={visibleHoles}
                                bookmarkMenuPid={bookmarkMenuPid}
                                copyMenuPid={copyMenuPid}
                                bookmarkGroups={bookmarkGroups}
                                bookmarkBusy={bookmarkBusy}
                                likingPids={likingPids}
                                commentViewMode={commentViewMode}
                                expandedCommentPids={expandedCommentPids}
                                postingIdentities={postingIdentities}
                                discussionCache={discussionCache}
                                highlightTerms={highlightTerms}
                                blockingWords={blockingWords}
                                blockingWordMode={blockingWordMode}
                                onReport={setReportTarget}
                            />
                            {feedError && (
                                <div className="inline-error">
                                    <InformationRegular size={18} />
                                    {feedError}
                                </div>
                            )}
                            {hasMore && (
                                <div className="infinite-sentinel" ref={feedSentinelRef}>
                                    <Loading3Regular size={17} className="spin" />
                                    正在加载更多
                                </div>
                            )}
                            {!hasMore && (
                                <div className="feed-end">
                                    <span />
                                    已经到底了
                                    <span />
                                </div>
                            )}
                        </>
                    ) : (
                        <>
                            <EmptyState mode={mode} searching={isSearching} />
                            {hasMore && (
                                <div className="infinite-sentinel" ref={feedSentinelRef}>
                                    <Loading3Regular size={17} className="spin" />
                                    正在继续查找
                                </div>
                            )}
                        </>
                    )}
                </section>
            </main>

            {!compactSideTools && (
                <aside className="right-rail" aria-label="收藏夹、标签与偏好">
                    <div className="right-rail-content">
                        <SideTools {...sideToolsProps} tagMenuPlacement="left" />
                    </div>
                </aside>
            )}

            <MobileNav mode={mode} onSwitchMode={switchMode} />

            {sheetHole && (
                <DiscussionSheet pid={sheetHole.pid} onClose={closeDiscussion}>
                    <CommentsPanel
                        key={sheetHole.pid}
                        hole={sheetHole}
                        displayMode="modal"
                        identities={postingIdentities}
                        onClose={closeDiscussion}
                        cache={discussionCache}
                        onBack={detailStack.length > 1 ? goBackInHoleDetails : undefined}
                        loadingReference={detailLoadingPid ?? undefined}
                        summary={
                            <div className="sheet-hole-summary">
                                <PostCard
                                    actions={postActions}
                                    hole={sheetHole}
                                    bookmarkOpen={bookmarkMenuPid === sheetHole.pid}
                                    copyOpen={copyMenuPid === sheetHole.pid}
                                    bookmarkGroups={bookmarkGroups}
                                    bookmarkBusy={bookmarkBusy}
                                    praiseBusy={likingPids.has(sheetHole.pid)}
                                    onOpenComments={() =>
                                        document
                                            .getElementById(`comments-anchor-${sheetHole.pid}`)
                                            ?.scrollIntoView({ behavior: 'smooth' })
                                    }
                                    onReport={setReportTarget}
                                    blockingWords={blockingWords}
                                    blockingWordMode={blockingWordMode}
                                    collapsedLines={6}
                                />
                            </div>
                        }
                        onCommentPublished={() =>
                            updateHole(sheetHole.pid, (hole) => ({ ...hole, reply: hole.reply + 1 }))
                        }
                        onBestAnswerSelected={() =>
                            updateHole(sheetHole.pid, (hole) => ({ ...hole, has_reward_good: 1 }))
                        }
                        onNotice={setToast}
                        onReport={setReportTarget}
                        onPid={(pid) => void openReferencedPid(pid, sheetHole)}
                    />
                </DiscussionSheet>
            )}
            <NotificationCenter
                open={notificationsOpen}
                onClose={() => setNotificationsOpen(false)}
                onOpenHole={(pid) => void openHoleDetails(pid)}
                onReadChanged={refreshUnreadCount}
            />
            {blockingWordsOpen && (
                <BlockingWordsDialog
                    words={blockingWords}
                    mode={blockingWordMode}
                    busy={blockingWordsBusy}
                    onClose={() => setBlockingWordsOpen(false)}
                    onSave={(words, nextMode) => void saveBlockingWords(words, nextMode)}
                />
            )}
            {backgroundOpen && (
                <BackgroundDialog
                    background={background}
                    effects={backgroundEffects}
                    onChange={applyBackground}
                    onEffectsChange={setBackgroundEffects}
                    onClose={() => setBackgroundOpen(false)}
                />
            )}
            {themeColorOpen && (
                <ThemeColorDialog
                    color={themeColor}
                    onClose={() => setThemeColorOpen(false)}
                    onChange={(color) => {
                        setThemeColor(color);
                        writePreference('theme-color', color ?? '');
                    }}
                />
            )}
            {reportTarget &&
                createPortal(
                    <ReportDialog
                        target={reportTarget}
                        onClose={() => setReportTarget(null)}
                        onReported={() => {
                            setReportTarget(null);
                            setToast(isDemo ? '演示举报已提交' : '举报已提交');
                        }}
                    />,
                    document.body,
                )}
            {aboutOpen && <AboutDialog onClose={() => setAboutOpen(false)} />}
            <BookmarkDeleteDialog
                target={bookmarkDeleteTarget}
                busy={bookmarkBusy}
                onClose={() => setBookmarkDeleteTarget(null)}
                fallbackFocusRef={bookmarkFallbackFocusRef}
                onConfirm={deleteBookmarkGroup}
            />
            {toast && (
                <div className="toast" role="status">
                    <CheckRegular size={17} />
                    {toast}
                </div>
            )}
        </div>
    );
}
