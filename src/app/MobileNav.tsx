import { BookmarkRegular, CoinRegular, Home4Regular, User4Regular } from '@mingcute/react/core-regular';
import type { FeedMode } from '../types';

export function MobileNav({
    mode,
    onSwitchMode,
}: {
    mode: FeedMode;
    onSwitchMode: (nextMode: FeedMode) => void;
}) {
    return (
        <nav className="mobile-nav" aria-label="移动端导航">
            <button
                type="button"
                className={mode === 'latest' ? 'active' : ''}
                onClick={() => onSwitchMode('latest')}
            >
                <Home4Regular size={20} />
                <span>最新</span>
            </button>
            <button
                type="button"
                className={mode === 'bookmarks' ? 'active' : ''}
                onClick={() => onSwitchMode('bookmarks')}
            >
                <BookmarkRegular size={20} />
                <span>关注</span>
            </button>
            <button
                type="button"
                className={mode === 'bounty' ? 'active' : ''}
                onClick={() => onSwitchMode('bounty')}
            >
                <CoinRegular size={20} />
                <span>悬赏</span>
            </button>
            <button
                type="button"
                className={mode === 'mine' ? 'active' : ''}
                onClick={() => onSwitchMode('mine')}
            >
                <User4Regular size={20} />
                <span>我的</span>
            </button>
        </nav>
    );
}
