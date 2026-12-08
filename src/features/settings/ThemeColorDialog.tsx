import { normalizeThemeColor, themeColorPalette } from '../../lib/themeColor';
import { SettingsDialog } from './SettingsDialog';

const defaultColor = '#a43125';

export function ThemeColorDialog({ color, onChange, onClose }: {
    color: string | null;
    onChange: (color: string | null) => void;
    onClose: () => void;
}) {
    const current = color ?? defaultColor;
    const palette = themeColorPalette(current);
    return (
        <SettingsDialog title="主题色" titleId="theme-color-title" closeLabel="关闭主题色"
            onClose={onClose} footer={
                <button className="background-reset" type="button" disabled={!color} onClick={() => onChange(null)}>
                    恢复默认
                </button>
            }>
            <div className="theme-color-settings">
                <label className="theme-color-field">
                    <span>选择颜色</span>
                    <code>{current.toUpperCase()}</code>
                    <input type="color" value={current} onChange={(event) => {
                        const value = normalizeThemeColor(event.currentTarget.value);
                        if (value) onChange(value);
                    }} />
                </label>
                <div className="theme-color-preview" aria-label="浅色与深色预览">
                    <span style={{ color: color ? palette.light : '#9b3226' }}>浅色外观</span>
                    <span style={{ color: color ? palette.dark : '#f09c8c' }}>深色外观</span>
                </div>
            </div>
        </SettingsDialog>
    );
}
