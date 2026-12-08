import { TextNode } from '../ast/text-node.js';
import { lexerMLS } from '../core/lexer.js';
import { TokenStream } from '../core/token-stream.js';
import { MLSParser } from '../parser/parser.js';
import { MLSValidatorVisitor } from '../visitors/validator-visitor.js';
import { MLSStatsVisitor } from '../visitors/stats-visitor.js';
import { ShadowRenderer } from '../renderers/shadow-renderer.js';
import { lowerMLSToDocumentModel } from './document-model.js';

export function maskMLSCodeSpans(text) {
    const codeRanges = [];
    const pattern = /<code>([\s\S]*?)<\/code>/g;
    let match;

    while ((match = pattern.exec(text)) !== null) {
        codeRanges.push({ start: match.index, end: pattern.lastIndex });
    }

    if (codeRanges.length === 0) {
        return { text, codeRanges };
    }

    const masked = text.split('');
    codeRanges.forEach(({ start, end }) => {
        for (let index = start; index < end; index++) {
            if (masked[index] !== '\n' && masked[index] !== '\r') {
                masked[index] = ' ';
            }
        }
    });

    return { text: masked.join(''), codeRanges };
}

function restoreTextNodes(node, source) {
    if (node instanceof TextNode) {
        node.value = source.slice(node.start, node.end);
        return;
    }
    node.children.forEach(child => restoreTextNodes(child, source));
}

export class MLSLayer {
    constructor(rendererOptions = {}) {
        this.validator = new MLSValidatorVisitor();
        this.renderer = new ShadowRenderer(rendererOptions);
        this.statsVisitor = new MLSStatsVisitor(rendererOptions.baseStyle || 'fraktur');
    }

    parse(input) {
        const source = String(input ?? '');
        const { text } = maskMLSCodeSpans(source);
        const tokens = lexerMLS(text);
        const ast = new MLSParser(new TokenStream(tokens)).parseDocument();
        restoreTextNodes(ast, source);
        return { tokens, ast };
    }

    validate(ast) {
        return this.validator.validate(ast);
    }

    measure(ast) {
        return this.statsVisitor.measure(ast);
    }

    lower(ast) {
        return lowerMLSToDocumentModel(ast);
    }

    render(ast) {
        return this.renderer.render(ast);
    }
}
