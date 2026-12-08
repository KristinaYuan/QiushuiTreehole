import {
    CloseRegular,
    ComputerRegular,
    LayoutBottomOpenRegular,
    MenuRegular,
    MoonRegular,
    NotificationRegular,
    Search2Regular,
    SunRegular,
    WindowsRegular,
} from '@mingcute/react/core-regular';
import { type FormEvent, type RefObject, useEffect, useRef, useState } from 'react';
import { IconButton } from '../components/IconButton';
import { AccountMenu } from '../features/account/AccountMenu';
import type { useTreeholeAccount } from '../features/account/useTreeholeAccount';
import type { CommentViewMode, PostingIdentity, ThemeMode } from '../types';

export function TopBar({
    mobileMenuOpen,
    onToggleMobileMenu,
    accountMenuOpen,
    onAccountMenuOpenChange,
    accountState,
    postingIdentities,
    identitiesLoading,
    identitiesError,
    onNotice,
    searchRef,
    recentSearches,
    onSubmitSearch,
    onSelectRecentSearch,
    onRemoveRecentSearch,
    onClearRecentSearches,
    onClearSearch,
    unreadNotifications,
    onOpenNotifications,
    commentViewMode,
    onToggleCommentView,
    themeMode,
    onCycleTheme,
}: {
    mobileMenuOpen: boolean;
    onToggleMobileMenu: () => void;
    accountMenuOpen: boolean;
    onAccountMenuOpenChange: (open: boolean) => void;
    accountState: ReturnType<typeof useTreeholeAccount>;
    postingIdentities: PostingIdentity[];
    identitiesLoading: boolean;
    identitiesError: string;
    onNotice: (message: string) => void;
    searchRef: RefObject<HTMLInputElement | null>;
    recentSearches: string[];
    onSubmitSearch: (event: FormEvent) => void;
    onSelectRecentSearch: (source: string) => void;
    onRemoveRecentSearch: (source: string) => void;
    onClearRecentSearches: () => void;
    onClearSearch: () => void;
    unreadNotifications: number;
    onOpenNotifications: () => void;
    commentViewMode: CommentViewMode;
    onToggleCommentView: () => void;
    themeMode: ThemeMode;
    onCycleTheme: () => void;
}) {
    const [searchHistoryOpen, setSearchHistoryOpen] = useState(false);
    const scrollEdgeRef = useRef<HTMLDivElement>(null);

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

    return (
        <header className="topbar">
            <div ref={scrollEdgeRef} className="scroll-edge" aria-hidden="true" />
            <AccountMenu
                mobile
                open={accountMenuOpen}
                state={accountState}
                onNotice={onNotice}
                identities={postingIdentities}
                identitiesLoading={identitiesLoading}
                identitiesError={identitiesError}
                onOpenChange={onAccountMenuOpenChange}
            />
            <IconButton
                label={mobileMenuOpen ? '关闭导航' : '打开导航'}
                className="mobile-menu-button"
                aria-expanded={mobileMenuOpen}
                onClick={(event) => {
                    event.stopPropagation();
                    onToggleMobileMenu();
                }}
            >
                {mobileMenuOpen ? <CloseRegular size={20} /> : <MenuRegular size={20} />}
            </IconButton>
            <form
                className="search-box"
                onSubmit={(event) => {
                    onSubmitSearch(event);
                    setSearchHistoryOpen(false);
                }}
                onFocus={() => setSearchHistoryOpen(true)}
                onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                        setSearchHistoryOpen(false);
                    }
                }}
            >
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
                <IconButton label="清空搜索" className="search-clear" onClick={onClearSearch}>
                    <CloseRegular size={15} />
                </IconButton>
                <button type="submit" className="search-submit">
                    搜索
                </button>
                {searchHistoryOpen && recentSearches.length > 0 && (
                    <div
                        id="recent-searches"
                        className="search-history"
                        aria-label="最近搜索"
                        onMouseDown={(event) => {
                            // Safari can blur the input and close the menu before a button's click.
                            if (event.button === 0) event.preventDefault();
                        }}
                    >
                        <div className="search-history-heading">
                            <span>最近搜索</span>
                            <button
                                type="button"
                                onClick={() => {
                                    searchRef.current?.focus({ preventScroll: true });
                                    onClearRecentSearches();
                                }}
                            >
                                清除
                            </button>
                        </div>
                        <div className="search-history-list">
                            {recentSearches.map((query) => (
                                <div key={query} className="search-history-row">
                                    <button
                                        type="button"
                                        className="search-history-query"
                                        title={query}
                                        onClick={() => {
                                            onSelectRecentSearch(query);
                                            setSearchHistoryOpen(false);
                                        }}
                                    >
                                        <Search2Regular size={14} />
                                        <span>{query}</span>
                                    </button>
                                    <IconButton
                                        label={`删除搜索记录：${query}`}
                                        title="删除这条记录"
                                        data-tooltip={undefined}
                                        onClick={() => {
                                            searchRef.current?.focus({ preventScroll: true });
                                            onRemoveRecentSearch(query);
                                        }}
                                    >
                                        <CloseRegular size={14} />
                                    </IconButton>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </form>
            <div className="topbar-actions">
                <IconButton
                    label={unreadNotifications ? `${unreadNotifications} 条未读消息` : '消息通知'}
                    className={`notification-button ${unreadNotifications ? 'has-unread' : ''}`}
                    onClick={onOpenNotifications}
                >
                    <NotificationRegular size={18} />
                    {unreadNotifications > 0 && (
                        <span className="notification-badge">{Math.min(unreadNotifications, 99)}</span>
                    )}
                </IconButton>
                <IconButton label={`评论展示：${commentViewLabel}，点击切换`} onClick={onToggleCommentView}>
                    {commentViewMode === 'modal' ? (
                        <WindowsRegular size={18} />
                    ) : (
                        <LayoutBottomOpenRegular size={18} />
                    )}
                </IconButton>
                <IconButton label={`外观：${themeLabel}，点击切换`} onClick={onCycleTheme}>
                    {themeIcon}
                </IconButton>
            </div>
        </header>
    );
}
