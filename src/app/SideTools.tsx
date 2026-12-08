import {
    HashtagRegular,
    InformationRegular,
    PaletteRegular,
    PicRegular,
    Settings3Regular,
    ShieldRegular,
} from '@mingcute/react/core-regular';
import { SideBookmarkMenu } from '../features/bookmarks/BookmarkDialogs';
import { SideTagMenu } from '../features/tags/TagMenus';
import { themeColorPresets } from '../lib/themeColor';
import type { BookmarkGroup, FeedMode, TagNode } from '../types';

export function SideTools({
    tagMenuPlacement,
    mode,
    bookmarkGroups,
    selectedBookmark,
    bookmarkBusy,
    tags,
    selectedLabel,
    blockingWordsCount,
    hasBackground,
    themeColor,
    onSwitchBookmarks,
    onCreateBookmark,
    onRequestDeleteBookmark,
    onSelectTag,
    onOpenBlockingWords,
    onOpenBackground,
    onOpenThemeColor,
    onOpenAbout,
}: {
    tagMenuPlacement: 'left' | 'right';
    mode: FeedMode;
    bookmarkGroups: BookmarkGroup[];
    selectedBookmark?: number;
    bookmarkBusy: boolean;
    tags: TagNode[];
    selectedLabel?: number;
    blockingWordsCount: number;
    hasBackground: boolean;
    themeColor: string | null;
    onSwitchBookmarks: (id?: number) => void;
    onCreateBookmark: (name: string) => Promise<boolean>;
    onRequestDeleteBookmark: (group: BookmarkGroup, fallbackFocus: HTMLButtonElement | null) => void;
    onSelectTag: (value?: number) => void;
    onOpenBlockingWords: () => void;
    onOpenBackground: () => void;
    onOpenThemeColor: () => void;
    onOpenAbout: () => void;
}) {
    return (
        <>
            <section className="side-bookmarks-section">
                <SideBookmarkMenu
                    groups={bookmarkGroups}
                    active={mode === 'bookmarks'}
                    selectedId={selectedBookmark}
                    onSelect={onSwitchBookmarks}
                    onCreate={onCreateBookmark}
                    onRequestDelete={onRequestDeleteBookmark}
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
                    onChange={onSelectTag}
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
                        onClick={onOpenBlockingWords}
                    >
                        <span>
                            <ShieldRegular size={16} />
                            屏蔽词
                        </span>
                        <small>{blockingWordsCount ? `${blockingWordsCount} 个` : '未设置'}</small>
                    </button>
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={onOpenBackground}
                    >
                        <span>
                            <PicRegular size={16} />
                            自定义背景
                        </span>
                        <small>{hasBackground ? '已设置' : '默认'}</small>
                    </button>
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={onOpenThemeColor}
                    >
                        <span>
                            <PaletteRegular size={16} />
                            主题色
                        </span>
                        <small>
                            {themeColorPresets.find(
                                (preset) => preset.color === (themeColor ?? themeColorPresets[0].color),
                            )?.name ?? '自定义'}
                        </small>
                    </button>
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={onOpenAbout}
                    >
                        <span>
                            <InformationRegular size={16} />
                            关于
                        </span>
                        <small>v{__APP_VERSION__}</small>
                    </button>
                </div>
            </section>
        </>
    );
}
