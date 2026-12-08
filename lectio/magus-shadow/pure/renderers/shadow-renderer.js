import { lowerMLSToDocumentModel } from '../mls/document-model.js';
import { renderShadowDocument } from './shadow-document-renderer.js';

export class ShadowRenderer {
    constructor({ baseStyle = null, baseColor = '#e1e4ed', styleColors = {} } = {}) {
        this.baseStyle = baseStyle;
        this.baseColor = baseColor;
        this.styleColors = styleColors;
    }

    render(ast) {
        return this.renderModel(lowerMLSToDocumentModel(ast));
    }

    renderModel(model) {
        return renderShadowDocument(model, {
            baseStyle: this.baseStyle,
            baseColor: this.baseColor,
            styleColors: this.styleColors
        });
    }
}
