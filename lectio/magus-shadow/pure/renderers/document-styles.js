import { unicodeMappings, PLAIN_TEXT_STYLE } from './unicode-mapper.js';

export function resolveDocumentStyle(style) {
    if (!style || style.namespace !== 'MLS' ||
        typeof style.id !== 'string' || !Object.hasOwn(unicodeMappings, style.id)) {
        throw new TypeError('Estilo del modelo de documento no admitido');
    }
    return style.id;
}

export function resolveBaseStyle(style) {
    if (style === undefined || style === null) return PLAIN_TEXT_STYLE;
    if (style !== PLAIN_TEXT_STYLE && !Object.hasOwn(unicodeMappings, style)) {
        throw new TypeError('Estilo base de documento no admitido');
    }
    return style;
}
