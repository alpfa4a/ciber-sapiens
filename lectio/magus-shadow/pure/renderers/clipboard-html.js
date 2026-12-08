import { getShadowCodeColor, normalizeOpaqueColor } from './code-segment-style.js';

function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
}

export function renderSegmentsToClipboardHtml(segments, colors) {
    if (!Array.isArray(segments) || !Array.isArray(colors) || segments.length !== colors.length) {
        throw new TypeError('Los segmentos y colores del portapapeles no coinciden');
    }

    const content = segments.map((segment, index) => {
        const color = normalizeOpaqueColor(colors[index]);
        if (!color) throw new TypeError('Color de segmento no válido para copiar');
        const safeColor = segment.kind === 'code' ? getShadowCodeColor(color) : color;
        const codeStyle = segment.kind === 'code'
            ? 'border-radius:3px;background:#e5e7eb;' +
                'font-size:inherit;line-height:inherit;white-space:pre-wrap;'
            : '';
        const codeSpacing = segment.kind === 'code' ? '&#160;' : '';
        return `<span style="color:${safeColor};${codeStyle}">` +
            `${codeSpacing}${escapeHtml(segment.text)}${codeSpacing}</span>`;
    }).join('');

    return `<!doctype html><html><head><meta charset="utf-8"></head>` +
        `<body><div style="white-space:pre-wrap">${content}</div></body></html>`;
}
