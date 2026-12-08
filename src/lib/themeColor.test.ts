import { expect, test } from 'vitest';
import { normalizeThemeColor, themeColorPalette, themeContrast } from './themeColor';

test('only accepts complete hexadecimal accent colors', () => {
    expect(normalizeThemeColor('#AbC123')).toBe('#abc123');
    for (const value of [null, '', '#123', '#12345678', 'var(--accent)', '#GGGGGG']) {
        expect(normalizeThemeColor(value)).toBeNull();
    }
});

test('extreme accent colors stay readable in both themes and on primary buttons', () => {
    for (const color of ['#000000', '#ffffff', '#ffff00', '#0000ff', '#00ff77', '#b02020']) {
        const palette = themeColorPalette(color);
        expect(themeContrast(palette.light, '#e9dfd5')).toBeGreaterThanOrEqual(4.5);
        expect(themeContrast(palette.dark, '#4b4038')).toBeGreaterThanOrEqual(4.5);
        expect(themeContrast(palette.action, '#fffaf5')).toBeGreaterThanOrEqual(4.5);
        expect(themeContrast(palette.darkAction, '#fffaf5')).toBeGreaterThanOrEqual(4.5);
        expect(themeContrast(palette.darkAction, '#26201d')).toBeGreaterThanOrEqual(3);
    }
});
