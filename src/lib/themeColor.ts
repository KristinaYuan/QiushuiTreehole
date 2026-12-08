type Rgb = [number, number, number];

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
    for (let percent = 0; percent <= 100; percent++) {
        const color = toHex(rgb.map((value) => Math.round(value + (endpoint - value) * percent / 100)) as Rgb);
        if (themeContrast(color, background) >= minimum) return color;
    }
    return endpoint ? '#ffffff' : '#000000';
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
