import { validateDocumentModel } from '../semantics/document-model.js';
import { MLSContextStack } from '../semantics/context-stack.js';
import { convertToUnicode } from './unicode-mapper.js';

export function renderShadowDocument(model, { baseStyle = null, baseColor = '#e1e4ed', styleColors = {} } = {}) {
    validateDocumentModel(model);
    const context = new MLSContextStack(baseStyle, baseColor, styleColors);
    const segments = [];

    function renderInline(nodes) {
        for (const node of nodes) {
            if (node.type === 'styled') {
                if (node.style.namespace !== 'MLS') {
                    throw new TypeError(`Espacio de estilos no admitido: ${node.style.namespace}`);
                }
                context.push(node.style.id);
                try {
                    renderInline(node.children);
                } finally {
                    context.pop();
                }
            } else if (node.type === 'text' || (node.type === 'code' && node.origin === 'shadow')) {
                if (node.type === 'code') context.push('monospace');
                try {
                    const effective = context.compose();
                    segments.push({
                        text: convertToUnicode(node.text, effective.effectiveStyle),
                        color: effective.effectiveColor,
                        kind: node.type === 'code' ? 'code' : 'text'
                    });
                } finally {
                    if (node.type === 'code') context.pop();
                }
            } else {
                throw new TypeError(`Elemento no admitido por el renderer Shadow: ${node.type}`);
            }
        }
    }

    for (const block of model.blocks) {
        if (block.type !== 'inline-block') {
            throw new TypeError(`Bloque no admitido por el renderer Shadow: ${block.type}`);
        }
        renderInline(block.children);
    }
    return { output: segments.map(segment => segment.text).join(''), segments };
}
