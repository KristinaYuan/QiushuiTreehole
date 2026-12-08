type Rgb = [number, number, number];

export const themeColorPresets = [
    { name: '北大红', color: '#a43125' },
    { name: '未名蓝', color: '#426489' },
    { name: '燕园绿', color: '#487052' },
    { name: '秋水青', color: '#397777' },
    { name: '博雅紫', color: '#735584' },
    { name: '银杏金', color: '#a47c34' },
] as const;

export function normalizeThemeColor(value: string | null) {
    return value && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

function toRgb(hex: string): Rgb {
    const color = Number.parseInt(hex.slice(1), 16);
    return [(color >> 16) & 255, (color >> 8) & 255, color & 255];
}

function toHex(rgb: Rgb) {
    return '#' + rgb.map((value) => value.toString(16).padStart(2, '0')).join('');
}

function luminance(rgb: Rgb) {
    return rgb.reduce((sum, value, index) => {
        const channel = value / 255;
        const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        return sum + linear * [0.2126, 0.7152, 0.0722][index];
    }, 0);
}

export function themeContrast(first: string, second: string) {
    const a = luminance(toRgb(first));
    const b = luminance(toRgb(second));
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function readableColor(seed: string, background: string, endpoint: number, minimum: number) {
    const rgb = toRgb(seed);
    if (themeContrast(seed, background) >= minimum) return seed;
    const colorAt = (percent: number) =>
        toHex(rgb.map((value) => Math.round(value + ((endpoint - value) * percent) / 100)) as Rgb);
    let low = 1;
    let high = 100;
    while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (themeContrast(colorAt(middle), background) >= minimum) high = middle;
        else low = middle + 1;
    }
    return colorAt(low);
}

export function themeColorPalette(seed: string) {
    const action = readableColor(seed, '#fffaf5', 0, 4.75);
    return {
        light: readableColor(seed, '#e9dfd5', 0, 4.5),
        dark: readableColor(seed, '#4b4038', 255, 4.5),
        action,
        darkAction: readableColor(action, '#26201d', 255, 3),
    };
}
