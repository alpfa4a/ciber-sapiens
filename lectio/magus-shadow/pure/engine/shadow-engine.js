import { LanguageEngine } from './language-engine.js';
import { MLSLayer, maskMLSCodeSpans } from '../mls/mls-layer.js';
import { renderDocument } from '../renderers/document-renderer.js';
import { resolveShadowDocument } from '../mls/version.js';

export const maskShadowCodeSpans = maskMLSCodeSpans;

export class ShadowEngine extends LanguageEngine {
    constructor(rendererOptions = {}) {
        const language = new MLSLayer(rendererOptions);
        super(language);
        this.documentOptions = { baseStyle: rendererOptions.baseStyle ?? 'fraktur' };
    }

    renderDocument(model, format) {
        return renderDocument(model, format, this.documentOptions);
    }

    processDocument(input) {
        const { source, language } = resolveShadowDocument(input);
        const result = this.process(source);
        const model = this.language.lower(result.ast);
        const markdownResult = result.validationErrors.length === 0
            ? this.renderDocument(model, 'markdown') : null;
        return {
            ...result, model, language,
            markdown: markdownResult?.content ?? '',
            markdownWarnings: markdownResult?.warnings ?? []
        };
    }

    get validator() {
        return this.language.validator;
    }

    set validator(validator) {
        this.language.validator = validator;
    }

    get renderer() {
        return this.language.renderer;
    }

    set renderer(renderer) {
        this.language.renderer = renderer;
    }

    get statsVisitor() {
        return this.language.statsVisitor;
    }

    set statsVisitor(statsVisitor) {
        this.language.statsVisitor = statsVisitor;
    }
}
