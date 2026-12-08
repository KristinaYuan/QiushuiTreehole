import { useMemo } from 'react';
import { normalizeThemeColor, themeColorPalette, themeColorPresets } from '../../lib/themeColor';
import { SettingsDialog } from './SettingsDialog';

const defaultColor = themeColorPresets[0].color;

export function ThemeColorDialog({
    color,
    onChange,
    onClose,
}: {
    color: string | null;
    onChange: (color: string | null) => void;
    onClose: () => void;
}) {
    const current = color ?? defaultColor;
    const palette = useMemo(() => themeColorPalette(current), [current]);
    return (
        <SettingsDialog
            title="主题色"
            titleId="theme-color-title"
            closeLabel="关闭主题色"
            onClose={onClose}
            footer={
                <button
                    className="secondary-button"
                    type="button"
                    disabled={!color}
                    onClick={() => onChange(null)}
                >
                    恢复默认
                </button>
            }
        >
            <div className="preference-stack">
                <fieldset className="preference-fieldset">
                    <legend>内置主题色</legend>
                    <div className="theme-color-presets">
                        {themeColorPresets.map((preset) => (
                            <label className="preference-choice" key={preset.color}>
                                <input
                                    type="radio"
                                    name="theme-color-preset"
                                    checked={current === preset.color}
                                    onChange={() =>
                                        onChange(preset.color === defaultColor ? null : preset.color)
                                    }
                                />
                                <span
                                    className="theme-color-swatch"
                                    style={{ backgroundColor: preset.color }}
                                />
                                {preset.name}
                            </label>
                        ))}
                    </div>
                </fieldset>
                <label className="theme-color-field preference-choice">
                    <span>自定义颜色</span>
                    <code>{current.toUpperCase()}</code>
                    <input
                        type="color"
                        value={current}
                        onChange={(event) => {
                            const value = normalizeThemeColor(event.currentTarget.value);
                            if (value) onChange(value === defaultColor ? null : value);
                        }}
                    />
                </label>
                <div className="theme-color-preview" aria-label="浅色与深色预览">
                    <span style={{ color: color ? palette.light : '#9b3226' }}>浅色外观</span>
                    <span style={{ color: color ? palette.dark : '#f09c8c' }}>深色外观</span>
                </div>
            </div>
        </SettingsDialog>
    );
}
