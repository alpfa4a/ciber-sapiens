import { SHADOW_LANGUAGE_ID, SHADOW_LANGUAGE_VERSION } from './version.js';
import { MLS_VALID_STYLES } from '../visitors/validator-visitor.js';
import { PLAIN_TEXT_STYLE } from '../renderers/unicode-mapper.js';

const FORMAT = 'magus-shadow-document';
const FORMAT_VERSION = 1;

function requireKeys(value, keys, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.keys(value).length !== keys.length ||
        keys.some(key => !Object.hasOwn(value, key))) {
        throw new TypeError(`${label} no tiene los campos admitidos`);
    }
}

function validateDocument(document) {
    requireKeys(document, ['format', 'formatVersion', 'language', 'source', 'presentation'], 'El documento');
    if (document.format !== FORMAT || document.formatVersion !== FORMAT_VERSION) {
        throw new RangeError('Formato o versión de archivo no admitido');
    }
    requireKeys(document.language, ['id', 'version'], 'El lenguaje');
    if (document.language.id !== SHADOW_LANGUAGE_ID || document.language.version !== SHADOW_LANGUAGE_VERSION) {
        throw new RangeError('Versión o lenguaje no admitido por Shadow');
    }
    if (typeof document.source !== 'string') throw new TypeError('El documento requiere una fuente de texto');
    requireKeys(document.presentation, ['baseStyle'], 'La presentación');
    if (document.presentation.baseStyle !== PLAIN_TEXT_STYLE &&
        !MLS_VALID_STYLES.includes(document.presentation.baseStyle)) {
        throw new RangeError('Estilo base no admitido');
    }
    return document;
}

export function serializeShadowDocument(source, baseStyle) {
    return JSON.stringify(validateDocument({
        format: FORMAT,
        formatVersion: FORMAT_VERSION,
        language: { id: SHADOW_LANGUAGE_ID, version: SHADOW_LANGUAGE_VERSION },
        source,
        presentation: { baseStyle }
    }), null, 2) + '\n';
}

export function parseShadowDocument(text) {
    if (typeof text !== 'string') throw new TypeError('El archivo debe ser texto JSON');
    let document;
    try {
        document = JSON.parse(text);
    } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        throw new SyntaxError('El archivo no contiene JSON válido');
    }
    return validateDocument(document);
}
