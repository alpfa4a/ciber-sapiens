import { validateDocumentModel } from '../semantics/document-model.js';
import { renderStructuredHtml } from './structured-html.js';
import { renderStructuredMarkdown } from './structured-markdown.js';
import { MarkdownRenderer } from './markdown-renderer.js';
import { renderDocumentText } from './document-text.js';
import { resolveDocumentStyle } from './document-styles.js';
import { decodeDocumentEntity } from './document-entity.js';

export function renderDocument(model, format, options = {}) {
    validateDocumentModel(model);
    const warnings = new Set();
    const mlsInline = nodes => nodes.every(node =>
        node.type === 'text' ||
        (node.type === 'code' && node.origin === 'shadow') ||
        (node.type === 'styled' && node.style.namespace === 'MLS' && mlsInline(node.children)));
    const singleInline = model.blocks.length === 1 && model.blocks[0].type === 'inline-block';
    const useMlsMarkdown = format === 'markdown' && singleInline && mlsInline(model.blocks[0].children);
    function inspectInline(nodes, styled = false) {
        for (const node of nodes) {
            if (format === 'markdown' && !useMlsMarkdown && node.type === 'text' &&
                /[\t\r\n]| {2,}/.test(node.text)) {
                warnings.add('Markdown puede normalizar espacios o saltos de línea del contenido.');
            }
            if (node.type === 'styled') {
                resolveDocumentStyle(node.style);
                warnings.add('Los estilos MLS se representan mediante Unicode cuando el formato no los conserva.');
            }
            if (node.type === 'entity' && styled && decodeDocumentEntity(node.text) === null) {
                warnings.add('Algunas entidades no admiten transformación Unicode y conservan su representación original.');
            }
            if (node.type === 'code' && node.origin === 'shadow') {
                warnings.add('El código Shadow se representa mediante Unicode en la exportación.');
            }
            if (node.children) inspectInline(node.children, styled || node.type === 'styled');
        }
    }
    function inspectBlocks(blocks) {
        for (const block of blocks) {
            if (block.children) inspectInline(block.children, !!options.baseStyle && options.baseStyle !== 'plain');
            if (format === 'markdown' && !useMlsMarkdown &&
                ['paragraph', 'heading', 'inline-block'].includes(block.type) &&
                (block.children[0]?.type === 'text' && /^\s/.test(block.children[0].text) ||
                 block.children[block.children.length - 1]?.type === 'text' &&
                 /\s$/.test(block.children[block.children.length - 1].text))) {
                warnings.add('Markdown puede normalizar espacios o saltos de línea del contenido.');
            }
            if (block.blocks) inspectBlocks(block.blocks);
            if (block.items) block.items.forEach(item => inspectBlocks(item.blocks));
            if (block.header) {
                for (const row of [block.header, ...block.rows]) {
                    row.forEach(cell => inspectInline(cell.children, !!options.baseStyle && options.baseStyle !== 'plain'));
                }
            }
            if (format === 'html' && block.type === 'code-block' && block.language) {
                warnings.add('El lenguaje del bloque de código no se conserva en HTML.');
            }
        }
    }
    if (format === 'html' || format === 'markdown') inspectBlocks(model.blocks);
    if (format === 'html') {
        return { format, content: renderStructuredHtml(model, options), warnings: [...warnings] };
    }
    if (format === 'markdown') {
        const content = useMlsMarkdown
            ? new MarkdownRenderer({ baseStyle: options.baseStyle ?? 'plain' }).renderModel(model)
            : renderStructuredMarkdown(model, options);
        return { format, content, warnings: [...warnings] };
    }
    if (format === 'text') {
        return { format, ...renderDocumentText(model, options) };
    }
    throw new TypeError(`Formato de documento no admitido: ${format}`);
}
