import {
    ArrowLeftRegular,
    BookmarkRegular,
    CheckRegular,
    CloseRegular,
    ComputerRegular,
    CoinRegular,
    HashtagRegular,
    Home4Regular,
    InformationRegular,
    LayoutBottomOpenRegular,
    PicRegular,
    PaletteRegular,
    Loading3Regular,
    MenuRegular,
    MoonRegular,
    NotificationRegular,
    Refresh3Regular,
    Search2Regular,
    Settings3Regular,
    ShieldRegular,
    SunRegular,
    WindowsRegular,
} from '@mingcute/react/core-regular';
import { type CSSProperties, Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getDeviceUuid, isDemo, type ReportTarget } from '../api';
import { PkuEmblem } from '../components/PkuEmblem';
import { IconButton } from '../components/IconButton';
import { BookmarkDeleteDialog, SideBookmarkMenu } from '../features/bookmarks/BookmarkDialogs';
import { CommentsPanel } from '../features/comments/CommentsPanel';
import { Composer } from '../features/composer/Composer';
import { EmptyState, LoadingRows } from '../features/feed/FeedStates';
import { HoleRow } from '../features/feed/HoleRow';
import { NotificationCenter } from '../features/notifications/NotificationCenter';
import { AboutDialog } from '../features/settings/AboutDialog';
import { BackgroundDialog, readBackground, readBackgroundEffects } from '../features/settings/BackgroundDialog';
import { BlockingWordsDialog } from '../features/settings/BlockingWordsDialog';
import { ReportDialog } from '../features/settings/ReportDialog';
import { ThemeColorDialog } from '../features/settings/ThemeColorDialog';
import { normalizeThemeColor, themeColorPalette } from '../lib/themeColor';
import { readPreference, writePreference } from '../lib/preferences';
import { SideTagMenu } from '../features/tags/TagMenus';
import { useFocusTrap } from '../lib/focusTrap';
import { useSheetHeight } from '../lib/useSheetHeight';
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
        holes,
        hasMore,
        loading,
        feedError,
        setRefreshKey,
        selectedHole,
        setSelectedHole,
        detailStack,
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
    } = controller;
    const [searchHistoryOpen, setSearchHistoryOpen] = useState(false);
    const scrollEdgeRef = useRef<HTMLDivElement>(null);
    const detailCloseRef = useRef<HTMLButtonElement>(null);
    const detailLayerRef = useRef<HTMLDivElement>(null);
    const detailSheetRef = useRef<HTMLDivElement>(null);
    const detailOpen = Boolean(currentDetailHole);
    useSheetHeight(detailSheetRef, detailOpen);
    useFocusTrap(detailLayerRef, detailOpen);
    const [backgroundOpen, setBackgroundOpen] = useState(false);
    const [background, setBackground] = useState(readBackground);
    const [backgroundEffects, setBackgroundEffects] = useState(readBackgroundEffects);
    const [aboutOpen, setAboutOpen] = useState(false);
    const [themeColorOpen, setThemeColorOpen] = useState(false);
    const [themeColor, setThemeColor] = useState(() => normalizeThemeColor(readPreference('theme-color')));
    const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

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

    useEffect(() => {
        const edge = scrollEdgeRef.current;
        if (!edge) return;
        const updateScrolled = () => edge.toggleAttribute('data-scrolled', window.scrollY > 4);
        updateScrolled();
        window.addEventListener('scroll', updateScrolled, { passive: true });
        return () => window.removeEventListener('scroll', updateScrolled);
    }, []);

    useLayoutEffect(() => {
        if (!detailOpen) return;
        const previous = document.activeElement;
        detailCloseRef.current?.focus({ preventScroll: true });
        return () => {
            if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
        };
    }, [detailOpen]);

    const themeIcon =
        themeMode === 'light' ? (
            <SunRegular size={18} />
        ) : themeMode === 'dark' ? (
            <MoonRegular size={18} />
        ) : (
            <ComputerRegular size={18} />
        );
    const themeLabel = themeMode === 'light' ? '浅色' : themeMode === 'dark' ? '深色' : '跟随系统';
    const commentViewLabel = commentViewMode === 'modal' ? '悬浮' : '展开';

    const renderSideTools = (tagMenuPlacement: 'left' | 'right') => (
        <>
            <section className="side-bookmarks-section">
                <SideBookmarkMenu
                    groups={bookmarkGroups}
                    active={mode === 'bookmarks'}
                    selectedId={selectedBookmark}
                    onSelect={(id) => switchMode('bookmarks', id)}
                    onCreate={createEmptyBookmark}
                    onRequestDelete={setBookmarkDeleteTarget}
                    busy={bookmarkBusy}
                />
            </section>
            <section className="side-tags-section">
                <div className="side-heading">
                    <span>标签</span>
                    <HashtagRegular size={17} />
                </div>
                <SideTagMenu
                    tags={tags}
                    value={selectedLabel}
                    placement={tagMenuPlacement}
                    onChange={(value) => {
                        setSelectedLabel(value);
                        setMobileMenuOpen(false);
                    }}
                />
            </section>
            <section className="side-settings-section">
                <div className="side-heading">
                    <span>偏好</span>
                    <Settings3Regular size={17} />
                </div>
                <div className="side-options">
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={() => {
                            setBlockingWordsOpen(true);
                            setMobileMenuOpen(false);
                        }}>
                        <span>
                            <ShieldRegular size={16} />
                            屏蔽词
                        </span>
                        <small>{blockingWords.length ? `${blockingWords.length} 个` : '未设置'}</small>
                    </button>
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={() => {
                            setBackgroundOpen(true);
                            setMobileMenuOpen(false);
                        }}>
                        <span><PicRegular size={16} />自定义背景</span>
                        <small>{background ? '已设置' : '默认'}</small>
                    </button>
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={() => {
                            setThemeColorOpen(true);
                            setMobileMenuOpen(false);
                        }}>
                        <span><PaletteRegular size={16} />主题色</span>
                        <small>{themeColor ? '自定义' : '默认'}</small>
                    </button>
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={() => {
                            setAboutOpen(true);
                            setMobileMenuOpen(false);
                        }}>
                        <span><InformationRegular size={16} />关于</span>
                        <small>v{__APP_VERSION__}</small>
                    </button>
                </div>
            </section>
        </>
    );

    return (
        <div
            className={`app-shell${background ? ' has-custom-background' : ''}`}
            style={background ? {
                '--background-opacity': 1 - backgroundEffects.transparency / 100,
                '--background-blur': `${backgroundEffects.backgroundBlur}px`,
            } as CSSProperties : undefined}
            onClick={() => {
                setBookmarkMenuPid(null);
                setCopyMenuPid(null);
                setMobileMenuOpen(false);
            }}>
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
                onClick={(event) => event.stopPropagation()}>
                <button type="button" className="brand" onClick={goHome} aria-label="返回首页最新">
                    <PkuEmblem />
                </button>
                <nav aria-label="主导航">
                    <button
                        type="button"
                        className={mode === 'latest' ? 'active' : ''}
                        onClick={() => switchMode('latest')}>
                        <Home4Regular size={19} />
                        <span>最新</span>
                    </button>
                    <button
                        type="button"
                        className={mode === 'bookmarks' ? 'active' : ''}
                        onClick={() => switchMode('bookmarks')}>
                        <BookmarkRegular size={19} />
                        <span>关注</span>
                    </button>
                    <button
                        type="button"
                        className={mode === 'bounty' ? 'active' : ''}
                        onClick={() => switchMode('bounty')}>
                        <CoinRegular size={19} />
                        <span>悬赏</span>
                    </button>
                </nav>
                <div className="rail-context-tools" aria-label="内容管理">
                    {renderSideTools('right')}
                </div>
                <div className="rail-footer">
                    <span className="rail-connection">
                        <span className="status-dot" />
                        {isDemo ? '本地预览' : '已连接树洞'}
                    </span>
                    <a className="rail-credit" href="https://github.com/zhuozhiyongde/Treehole-Art">基于 Treehole-Art · Arthals</a>
                </div>
            </aside>

            <main className="main-column">
                <header className="topbar">
                    <div ref={scrollEdgeRef} className="scroll-edge" aria-hidden="true" />
                    <button type="button" className="mobile-home-button" aria-label="返回首页最新" onClick={goHome}>
                        <PkuEmblem className="mobile-pku-logo" />
                    </button>
                    <IconButton
                        label={mobileMenuOpen ? '关闭导航' : '打开导航'}
                        className="mobile-menu-button"
                        aria-expanded={mobileMenuOpen}
                        onClick={(event) => {
                            event.stopPropagation();
                            setMobileMenuOpen((open) => !open);
                        }}>
                        {mobileMenuOpen ? <CloseRegular size={20} /> : <MenuRegular size={20} />}
                    </IconButton>
                    <form
                        className="search-box"
                        onSubmit={(event) => {
                            submitSearch(event);
                            setSearchHistoryOpen(false);
                        }}
                        onFocus={() => setSearchHistoryOpen(true)}
                        onBlur={(event) => {
                            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                                setSearchHistoryOpen(false);
                            }
                        }}>
                        <Search2Regular size={18} />
                        <input
                            ref={searchRef}
                            onClick={() => setSearchHistoryOpen(true)}
                            placeholder="搜索内容或 #洞号"
                            aria-label="搜索树洞"
                            aria-expanded={searchHistoryOpen && recentSearches.length > 0}
                            aria-controls="recent-searches"
                            title="使用 | 或 ｜ 分隔或搜索，使用 -:关键字 排除包含该词的结果"
                        />
                        <IconButton label="清空搜索" className="search-clear" onClick={clearSearch}>
                            <CloseRegular size={15} />
                        </IconButton>
                        <button type="submit" className="search-submit">
                            搜索
                        </button>
                        {searchHistoryOpen && recentSearches.length > 0 && (
                            <div id="recent-searches" className="search-history" aria-label="最近搜索">
                                <div className="search-history-heading">
                                    <span>最近搜索</span>
                                    <button type="button" onClick={clearRecentSearches}>
                                        清除
                                    </button>
                                </div>
                                <div className="search-history-list">
                                    {recentSearches.map((query) => (
                                        <button
                                            type="button"
                                            key={query}
                                            title={query}
                                            onClick={() => {
                                                selectRecentSearch(query);
                                                setSearchHistoryOpen(false);
                                            }}>
                                            <Search2Regular size={14} />
                                            <span>{query}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </form>
                    <div className="topbar-actions">
                        <IconButton
                            label={unreadNotifications ? `${unreadNotifications} 条未读消息` : '消息通知'}
                            className={`notification-button ${unreadNotifications ? 'has-unread' : ''}`}
                            onClick={() => setNotificationsOpen(true)}>
                            <NotificationRegular size={18} />
                            {unreadNotifications > 0 && (
                                <span className="notification-badge">{Math.min(unreadNotifications, 99)}</span>
                            )}
                        </IconButton>
                        <IconButton label={`评论展示：${commentViewLabel}，点击切换`} onClick={toggleCommentView}>
                            {commentViewMode === 'modal' ? (
                                <WindowsRegular size={18} />
                            ) : (
                                <LayoutBottomOpenRegular size={18} />
                            )}
                        </IconButton>
                        <IconButton label={`外观：${themeLabel}，点击切换`} onClick={cycleTheme}>
                            {themeIcon}
                        </IconButton>
                    </div>
                </header>

                <Composer
                    tags={tags}
                    identities={postingIdentities}
                    onPublished={handlePublished}
                    onNotice={setToast}
                />

                <div className="feed-heading">
                    <div>
                        <h1>
                            {mode === 'latest' ? '最新树洞' : mode === 'bounty' ? '悬赏树洞' : '我的关注'}
                        </h1>
                    </div>
                    <button
                        type="button"
                        className="feed-refresh-button"
                        onClick={() => setRefreshKey((key) => key + 1)}>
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
                            {activeQuery.includes.map((term) => (
                                <span className="query-chip include" key={`i-${term}`}>
                                    + {term}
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
                    {loading ? (
                        <LoadingRows />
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
                                }>
                                {feedError.includes('登录') ? '重新登录' : '重试'}
                            </button>
                        </div>
                    ) : visibleHoles.length ? (
                        <>
                            {visibleHoles.map((hole) => (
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
                                        onReport={setReportTarget}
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
                                            onReport={setReportTarget}
                                            onPid={(pid) => void openReferencedPid(pid, hole)}
                                        />
                                    )}
                                </Fragment>
                            ))}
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

            <aside className="right-rail" aria-label="收藏夹、标签与偏好">
                <div className="right-rail-content">{renderSideTools('left')}</div>
            </aside>

            <nav className="mobile-nav" aria-label="移动端导航">
                <button
                    type="button"
                    className={mode === 'latest' ? 'active' : ''}
                    onClick={() => switchMode('latest')}>
                    <Home4Regular size={20} />
                    <span>最新</span>
                </button>
                <button
                    type="button"
                    className={mode === 'bookmarks' ? 'active' : ''}
                    onClick={() => switchMode('bookmarks')}>
                    <BookmarkRegular size={20} />
                    <span>关注</span>
                </button>
                <button
                    type="button"
                    className={mode === 'bounty' ? 'active' : ''}
                    onClick={() => switchMode('bounty')}>
                    <CoinRegular size={20} />
                    <span>悬赏</span>
                </button>
            </nav>

            {commentViewMode === 'modal' && selectedHole && (
                <CommentsPanel
                    key={selectedHole.pid}
                    hole={selectedHole}
                    displayMode="modal"
                    identities={postingIdentities}
                    onClose={() => setSelectedHole(null)}
                    summary={
                        <div className="sheet-hole-summary">
                            <HoleRow
                                hole={selectedHole}
                                bookmarkOpen={bookmarkMenuPid === selectedHole.pid}
                                copyOpen={copyMenuPid === selectedHole.pid}
                                onOpenCopyMenu={() => {
                                    setBookmarkMenuPid(null);
                                    setCopyMenuPid((current) =>
                                        current === selectedHole.pid ? null : selectedHole.pid,
                                    );
                                }}
                                onCopy={(includeComments: boolean) => {
                                    setCopyMenuPid(null);
                                    void copyHole(selectedHole, includeComments);
                                }}
                                bookmarkGroups={bookmarkGroups}
                                bookmarkBusy={bookmarkBusy}
                                praiseBusy={likingPids.has(selectedHole.pid)}
                                onOpenComments={() =>
                                    document
                                        .getElementById(`comments-anchor-${selectedHole.pid}`)
                                        ?.scrollIntoView({ behavior: 'smooth' })
                                }
                                onOpenBookmarkMenu={() => {
                                    setCopyMenuPid(null);
                                    setBookmarkMenuPid((current) =>
                                        current === selectedHole.pid ? null : selectedHole.pid,
                                    );
                                }}
                                onToggleBookmarkDirect={() => void toggleBookmarkDirect(selectedHole)}
                                onToggleBookmark={(group) => void toggleBookmarkFor(selectedHole, group)}
                                onCreateBookmark={(name) => void createBookmarkFor(selectedHole, name)}
                                onTogglePraise={() => void togglePraiseFor(selectedHole)}
                                onReport={setReportTarget}
                                onCopyPid={(pid) => void copyPid(pid)}
                                onOpenReferencedHole={(pid) => void openReferencedPid(pid, selectedHole)}
                                highlightTerms={[]}
                                blockingWords={blockingWords}
                                blockingWordMode={blockingWordMode}
                                collapsedLines={6}
                            />
                        </div>
                    }
                    onCommentPublished={() =>
                        updateHole(selectedHole.pid, (hole) => ({ ...hole, reply: hole.reply + 1 }))
                    }
                    onBestAnswerSelected={() =>
                        updateHole(selectedHole.pid, (hole) => ({ ...hole, has_reward_good: 1 }))
                    }
                    onNotice={setToast}
                    onReport={setReportTarget}
                    onPid={(pid) => void openReferencedPid(pid, selectedHole)}
                />
            )}
            {currentDetailHole && (
                <div
                    ref={detailLayerRef}
                    className="drawer-layer hole-detail-layer"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="hole-detail-title">
                    <button
                        type="button"
                        className="drawer-scrim"
                        aria-label="关闭树洞详情"
                        onClick={closeHoleDetails}
                    />
                    <div className="discussion-sheet" ref={detailSheetRef}>
                        <CommentsPanel
                            key={currentDetailHole.pid}
                            hole={currentDetailHole}
                            displayMode="detail"
                            identities={postingIdentities}
                            onClose={closeHoleDetails}
                            detailHeader={
                                <header className="hole-detail-header">
                                    <button
                                        type="button"
                                        className="detail-back"
                                        disabled={detailStack.length <= 1}
                                        onClick={goBackInHoleDetails}>
                                        <ArrowLeftRegular size={18} />
                                        <span>返回</span>
                                    </button>
                                    <div className="hole-detail-heading">
                                        <strong id="hole-detail-title">#{currentDetailHole.pid}</strong>
                                        <span>
                                            {detailStack.length > 1 ? `引用第 ${detailStack.length - 1} 层` : '来源树洞'}
                                        </span>
                                    </div>
                                    {detailLoadingPid && (
                                        <span className="detail-loading">
                                            <Loading3Regular className="spin" size={15} />
                                            正在打开 #{detailLoadingPid}
                                        </span>
                                    )}
                                    <button
                                        ref={detailCloseRef}
                                        type="button"
                                        className="detail-close"
                                        aria-label="关闭全部树洞详情"
                                        onClick={closeHoleDetails}>
                                        <CloseRegular size={20} />
                                    </button>
                                </header>
                            }
                            summary={
                                <HoleRow
                                    hole={currentDetailHole}
                                    bookmarkOpen={bookmarkMenuPid === currentDetailHole.pid}
                                    copyOpen={copyMenuPid === currentDetailHole.pid}
                                    onOpenCopyMenu={() => {
                                        setBookmarkMenuPid(null);
                                        setCopyMenuPid((current) =>
                                            current === currentDetailHole.pid ? null : currentDetailHole.pid,
                                        );
                                    }}
                                    onCopy={(includeComments: boolean) => {
                                        setCopyMenuPid(null);
                                        void copyHole(currentDetailHole, includeComments);
                                    }}
                                    bookmarkGroups={bookmarkGroups}
                                    bookmarkBusy={bookmarkBusy}
                                    praiseBusy={likingPids.has(currentDetailHole.pid)}
                                    onOpenComments={() =>
                                        document
                                            .getElementById(`detail-comments-${currentDetailHole.pid}`)
                                            ?.scrollIntoView({ behavior: 'smooth' })
                                    }
                                    onOpenBookmarkMenu={() => {
                                        setCopyMenuPid(null);
                                        setBookmarkMenuPid((current) =>
                                            current === currentDetailHole.pid ? null : currentDetailHole.pid,
                                        );
                                    }}
                                    onToggleBookmarkDirect={() => void toggleBookmarkDirect(currentDetailHole)}
                                    onToggleBookmark={(group) => void toggleBookmarkFor(currentDetailHole, group)}
                                    onCreateBookmark={(name) => void createBookmarkFor(currentDetailHole, name)}
                                    onTogglePraise={() => void togglePraiseFor(currentDetailHole)}
                                    onReport={setReportTarget}
                                    onCopyPid={(pid) => void copyPid(pid)}
                                    onOpenReferencedHole={(pid) => void openReferencedPid(pid, currentDetailHole)}
                                    highlightTerms={[]}
                                    blockingWords={blockingWords}
                                    blockingWordMode={blockingWordMode}
                                />
                            }
                            onCommentPublished={() =>
                                updateHole(currentDetailHole.pid, (hole) => ({
                                    ...hole,
                                    reply: hole.reply + 1,
                                }))
                            }
                            onBestAnswerSelected={() =>
                                updateHole(currentDetailHole.pid, (hole) => ({
                                    ...hole,
                                    has_reward_good: 1,
                                }))
                            }
                            onNotice={setToast}
                            onReport={setReportTarget}
                            onPid={(pid) => void openReferencedPid(pid, currentDetailHole)}
                        />
                    </div>
                </div>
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
                    onChange={setBackground}
                    onEffectsChange={setBackgroundEffects}
                    onClose={() => setBackgroundOpen(false)}
                />
            )}
            {themeColorOpen && <ThemeColorDialog color={themeColor} onClose={() => setThemeColorOpen(false)}
                onChange={(color) => {
                    setThemeColor(color);
                    writePreference('theme-color', color ?? '');
                }} />}
            {reportTarget && createPortal(<ReportDialog target={reportTarget} onClose={() => setReportTarget(null)}
                onReported={() => {
                    setReportTarget(null);
                    setToast(isDemo ? '演示举报已提交' : '举报已提交');
                }} />, document.body)}
            {aboutOpen && <AboutDialog onClose={() => setAboutOpen(false)} />}
            <BookmarkDeleteDialog
                target={bookmarkDeleteTarget}
                busy={bookmarkBusy}
                onClose={() => setBookmarkDeleteTarget(null)}
                onConfirm={() => void deleteBookmarkGroup()}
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
