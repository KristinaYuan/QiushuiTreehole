import {
    BookmarkRegular,
    CheckRegular,
    CloseRegular,
    ComputerRegular,
    CoinRegular,
    HashtagRegular,
    Home4Regular,
    InformationRegular,
    LayoutBottomOpenRegular,
    LeafRegular,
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
    User4Regular,
    WindowsRegular,
} from '@mingcute/react/core-regular';
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getDeviceUuid, isDemo, type ReportTarget } from '../api';
import { IconButton } from '../components/IconButton';
import { AccountMenu } from '../features/account/AccountMenu';
import { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import { BookmarkDeleteDialog, SideBookmarkMenu } from '../features/bookmarks/BookmarkDialogs';
import { CommentsPanel } from '../features/comments/CommentsPanel';
import { DiscussionSheet } from '../features/comments/DiscussionSheet';
import { Composer } from '../features/composer/Composer';
import { FeedItems } from '../features/feed/FeedItems';
import { EmptyState, LoadingRows } from '../features/feed/FeedStates';
import { HoleRow } from '../features/feed/HoleRow';
import { NotificationCenter } from '../features/notifications/NotificationCenter';
import { AboutDialog } from '../features/settings/AboutDialog';
import { BackgroundDialog, readBackground, readBackgroundEffects } from '../features/settings/BackgroundDialog';
import { BlockingWordsDialog } from '../features/settings/BlockingWordsDialog';
import { ReportDialog } from '../features/settings/ReportDialog';
import { ThemeColorDialog } from '../features/settings/ThemeColorDialog';
import { normalizeThemeColor, themeColorPalette, themeColorPresets } from '../lib/themeColor';
import { readPreference, writePreference } from '../lib/preferences';
import { SideTagMenu } from '../features/tags/TagMenus';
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
    const sheetHole = currentDetailHole ?? (commentViewMode === 'modal' ? selectedHole : null);
    const closeDiscussion = currentDetailHole ? closeHoleDetails : () => setSelectedHole(null);
    const [backgroundOpen, setBackgroundOpen] = useState(false);
    const [background, setBackground] = useState(readBackground);
    const [backgroundEffects, setBackgroundEffects] = useState(readBackgroundEffects);
    const [aboutOpen, setAboutOpen] = useState(false);
    const [themeColorOpen, setThemeColorOpen] = useState(false);
    const [themeColor, setThemeColor] = useState(() => normalizeThemeColor(readPreference('theme-color')));
    const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
    const [accountMenu, setAccountMenu] = useState<'desktop' | 'mobile' | null>(null);
    const accountState = useTreeholeAccount();
    const { refresh: refreshAccount } = accountState;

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

    useEffect(() => {
        const edge = scrollEdgeRef.current;
        if (!edge) return;
        const updateScrolled = () => edge.toggleAttribute('data-scrolled', window.scrollY > 4);
        updateScrolled();
        window.addEventListener('scroll', updateScrolled, { passive: true });
        return () => window.removeEventListener('scroll', updateScrolled);
    }, []);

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
                        if (mode === 'mine') switchMode('latest');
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
                        <small>{themeColorPresets.find((preset) =>
                            preset.color === (themeColor ?? themeColorPresets[0].color))?.name ?? '自定义'}</small>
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
                <AccountMenu open={accountMenu === 'desktop'} state={accountState} onNotice={setToast}
                    onOpenChange={(open) => setAccountMenu(open ? 'desktop' : null)} />
                <nav aria-label="主导航">
                    <button
                        type="button"
                        className={mode === 'latest' ? 'active' : ''}
                        onClick={goHome}>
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
                    <button
                        type="button"
                        className={mode === 'mine' ? 'active' : ''}
                        onClick={() => switchMode('mine')}>
                        <User4Regular size={19} />
                        <span>我的</span>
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
                    <AccountMenu mobile open={accountMenu === 'mobile'} state={accountState} onNotice={setToast}
                        onOpenChange={(open) => {
                            setAccountMenu(open ? 'mobile' : null);
                            if (open) setMobileMenuOpen(false);
                        }} />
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
                    onPublished={(hole) => {
                        handlePublished(hole);
                        if (Number(hole.kind) === 1) refreshAccount();
                    }}
                    onNotice={setToast}
                />

                <div className="feed-heading">
                    <div className="feed-heading-title">
                        <h1>
                            {mode === 'mine' ? (mineIdentity ? `（${mineIdentity.exclusive_id}）发布的` : '我的') :
                                mode === 'latest' ? '最新树洞' : mode === 'bounty' ? '悬赏树洞' : '我的关注'}
                        </h1>
                        {mode === 'bounty' && (
                            <span className="leaf-balance" role="status" title={accountState.error || undefined}>
                                <LeafRegular size={16} aria-hidden="true" />
                                {accountState.account?.leafBalance ?? (accountState.loading ? '…' : '—')} 树叶
                            </span>
                        )}
                        {mode === 'mine' && postingIdentities.length > 1 && (
                            <select className="mine-identity-picker" aria-label="切换发布昵称" value={mineIdentity?.id}
                                onChange={(event) => selectMineIdentity(Number(event.currentTarget.value))}>
                                {postingIdentities.map((identity) => (
                                    <option key={identity.id} value={identity.id}>{identity.exclusive_id}</option>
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
                        }}>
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
                    {loading || (mode === 'mine' && identitiesLoading && !mineIdentity) ? (
                        <LoadingRows />
                    ) : mode === 'mine' && !mineIdentity ? (
                        <EmptyState mode={mode} searching={false}
                            message={identitiesError || '暂无审核通过的昵称'} />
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
                            <FeedItems controller={controller} onReport={setReportTarget} />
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
                <button
                    type="button"
                    className={mode === 'mine' ? 'active' : ''}
                    onClick={() => switchMode('mine')}>
                    <User4Regular size={20} />
                    <span>我的</span>
                </button>
            </nav>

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
                                <HoleRow
                                    hole={sheetHole}
                                    bookmarkOpen={bookmarkMenuPid === sheetHole.pid}
                                    copyOpen={copyMenuPid === sheetHole.pid}
                                    onOpenCopyMenu={() => {
                                        setBookmarkMenuPid(null);
                                        setCopyMenuPid((current) =>
                                            current === sheetHole.pid ? null : sheetHole.pid,
                                        );
                                    }}
                                    onCopy={(includeComments: boolean) => {
                                        setCopyMenuPid(null);
                                        void copyHole(sheetHole, includeComments);
                                    }}
                                    bookmarkGroups={bookmarkGroups}
                                    bookmarkBusy={bookmarkBusy}
                                    praiseBusy={likingPids.has(sheetHole.pid)}
                                    onOpenComments={() =>
                                        document
                                            .getElementById(`comments-anchor-${sheetHole.pid}`)
                                            ?.scrollIntoView({ behavior: 'smooth' })
                                    }
                                    onOpenBookmarkMenu={() => {
                                        setCopyMenuPid(null);
                                        setBookmarkMenuPid((current) =>
                                            current === sheetHole.pid ? null : sheetHole.pid,
                                        );
                                    }}
                                    onToggleBookmarkDirect={() => void toggleBookmarkDirect(sheetHole)}
                                    onToggleBookmark={(group) => void toggleBookmarkFor(sheetHole, group)}
                                    onCreateBookmark={(name) => void createBookmarkFor(sheetHole, name)}
                                    onTogglePraise={() => void togglePraiseFor(sheetHole)}
                                    onReport={setReportTarget}
                                    onCopyPid={(pid) => void copyPid(pid)}
                                    onOpenReferencedHole={(pid) => void openReferencedPid(pid, sheetHole)}
                                    highlightTerms={[]}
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
