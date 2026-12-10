import { MLSContextStack } from '../semantics/context-stack.js';
import { validateDocumentModel } from '../semantics/document-model.js';
import { lowerMLSToDocumentModel } from '../mls/document-model.js';
import { convertToUnicode } from './unicode-mapper.js';

function escapeMarkdown(text) {
    return String(text).replace(
        /([\\`*_{}\[\]()#+|>~:-])/g,
        '\\$1'
    );
}

/*
function escapeMarkdown(text) {
    return text.replace(/[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~\t]/g,
        character => `&#${character.codePointAt(0)};`);
}
*/

export class MarkdownRenderer {
    constructor({ baseStyle = null } = {}) {
        this.context = new MLSContextStack(baseStyle);
    }

    render(ast) {
        return this.renderModel(lowerMLSToDocumentModel(ast));
    }

    renderModel(model) {
        validateDocumentModel(model);
        this.runs = [];
        const append = (text, style, code = false) => {
            if (text) this.runs.push({ text, style, code });
        };
        const visit = nodes => {
            for (const node of nodes) {
                if (node.type === 'styled') {
                    if (node.style.namespace !== 'MLS') {
                        throw new TypeError(`Espacio de estilos no admitido: ${node.style.namespace}`);
                    }
                    this.context.push(node.style.id);
                    try {
                        visit(node.children);
                    } finally {
                        this.context.pop();
                    }
                } else if (node.type === 'text') {
                    append(node.text, this.context.compose().effectiveStyle);
                } else if (node.type === 'code' && node.origin === 'shadow') {
                    append(node.text, 'monospace', true);
                } else {
                    throw new TypeError(`Elemento no admitido por el renderer MLS Markdown: ${node.type}`);
                }
            }
        };
        for (const block of model.blocks) {
            if (block.type !== 'inline-block') {
                throw new TypeError(`Bloque no admitido por el renderer MLS Markdown: ${block.type}`);
            }
            visit(block.children);
        }

        if (this.runs.length === 1) {
            const { text, style, code } = this.runs[0];
            const marker = style === 'bold' ? '**' : style === 'cursiva' ? '*' : null;
            if (!code && marker && /^[\p{L}\p{N}](?:[^\r\n]*[\p{L}\p{N}])?$/u.test(text)) {
                return `${marker}${escapeMarkdown(text)}${marker}`;
            }
        }

        return this.runs.map(({ text, style }) =>
            escapeMarkdown(convertToUnicode(text, style))
                .replace(/\r\n|\r|\n/g, '  \n')
        ).join('').replace(/^ +/gm, spaces => '&#32;'.repeat(spaces.length));
    }

}
