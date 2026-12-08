const CODE_BACKGROUND = '#e5e7eb';
const CODE_FALLBACK_COLOR = '#1e2233';

function parseOpaqueColor(color) {
    if (typeof color !== 'string') return null;
    const hex = color.trim().match(/^#([\da-f]{3}|[\da-f]{6})$/i);
    if (hex) {
        const digits = hex[1].length === 3
            ? [...hex[1]].map(digit => digit + digit).join('')
            : hex[1];
        return digits.match(/../g).map(channel => parseInt(channel, 16));
    }

    const rgb = color.trim().match(
        /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(1(?:\.0+)?))?\s*\)$/i
    );
    if (!rgb) return null;
    const channels = rgb.slice(1, 4).map(Number);
    return channels.every(channel => channel <= 255) ? channels : null;
}

export function normalizeOpaqueColor(color) {
    const channels = parseOpaqueColor(color);
    if (!channels) return null;
    return `#${channels.map(channel => channel.toString(16).padStart(2, '0')).join('')}`;
}

function luminance(channels) {
    const [red, green, blue] = channels.map(channel => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function getShadowCodeColor(color) {
    const foreground = parseOpaqueColor(color);
    const background = parseOpaqueColor(CODE_BACKGROUND);
    if (!foreground || !background) return CODE_FALLBACK_COLOR;

    const first = luminance(foreground);
    const second = luminance(background);
    const contrast = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    return contrast >= 4.5 ? normalizeOpaqueColor(color) : CODE_FALLBACK_COLOR;
}
