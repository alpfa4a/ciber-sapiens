export const SHADOW_LANGUAGE_ID = 'MLS';
export const SHADOW_LANGUAGE_VERSION = '1.001';

export function resolveShadowDocument(input) {
    let source = input;
    if (input !== null && typeof input === 'object' &&
        (Object.hasOwn(input, 'source') || Object.hasOwn(input, 'language'))) {
        if (typeof input.source !== 'string') {
            throw new TypeError('El documento MLS requiere una fuente de texto');
        }
        source = input.source;
        if (Object.hasOwn(input, 'language')) {
            const language = input.language;
            if (!language || language.id !== SHADOW_LANGUAGE_ID ||
                language.version !== SHADOW_LANGUAGE_VERSION) {
                throw new RangeError('Versión o lenguaje no admitido por Shadow');
            }
        }
    }
    return {
        source,
        language: { id: SHADOW_LANGUAGE_ID, version: SHADOW_LANGUAGE_VERSION }
    };
}
