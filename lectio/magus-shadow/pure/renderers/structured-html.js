import { validateDocumentModel } from '../semantics/document-model.js';
import { convertToUnicode } from './unicode-mapper.js';
import { resolveBaseStyle, resolveDocumentStyle } from './document-styles.js';
import { decodeDocumentEntity } from './document-entity.js';

function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
}

function renderInline(nodes, style) {
    return nodes.map(node => {
        switch (node.type) {
            case 'text': return escapeHtml(convertToUnicode(node.text, style));
            case 'entity':
                if (!/^&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]+);$/i.test(node.text)) {
                    throw new TypeError('Entidad de documento no válida');
                }
                if (style !== 'plain') {
                    const decoded = decodeDocumentEntity(node.text);
                    if (decoded !== null) return escapeHtml(convertToUnicode(decoded, style));
                }
                return node.text;
            case 'strong':
            case 'em':
            case 'del': return `<${node.type}>${renderInline(node.children, style)}</${node.type}>`;
            case 'styled': return renderInline(node.children, resolveDocumentStyle(node.style));
            case 'code':
                if (node.origin === 'shadow') {
                    return `<span style="padding:0.1em 0.3em;border-radius:3px;background:#e5e7eb;color:#1e2233">${escapeHtml(convertToUnicode(node.text, 'monospace'))}</span>`;
                }
                return `<code>${escapeHtml(node.text)}</code>`;
            case 'break': return '<br>';
            case 'checkbox': return node.checked ? '☑ ' : '☐ ';
            default: throw new TypeError(`Elemento inline no admitido: ${node.type}`);
        }
    }).join('');
}

function renderBlocks(blocks, style) {
    return blocks.map(block => {
        switch (block.type) {
            case 'heading':
                if (!Number.isInteger(block.level) || block.level < 1 || block.level > 6) {
                    throw new TypeError('Nivel de título no válido');
                }
                return `<h${block.level}>${renderInline(block.children, style)}</h${block.level}>`;
            case 'paragraph': return `<p>${renderInline(block.children, style)}</p>`;
            case 'inline-block': return `<span style="white-space:pre-wrap">${renderInline(block.children, style)}</span>`;
            case 'code-block': return `<pre><code>${escapeHtml(block.text)}</code></pre>`;
            case 'literal-block': return escapeHtml(block.text);
            case 'thematic-break': return '<hr>';
            case 'blockquote': return `<blockquote>${renderBlocks(block.blocks, style)}</blockquote>`;
            case 'list': {
                const tag = block.ordered ? 'ol' : 'ul';
                const start = block.ordered && Number.isSafeInteger(block.start) && block.start !== 1
                    ? ` start="${block.start}"` : '';
                return `<${tag}${start}>${block.items.map(item => `<li>${renderBlocks(item.blocks, style)}</li>`).join('')}</${tag}>`;
            }
            case 'table': {
                const row = (cells, tag) => `<tr>${cells.map(cell => {
                    const align = ['left', 'center', 'right'].includes(cell.align)
                        ? ` class="align-${cell.align}"` : '';
                    return `<${tag}${align}>${renderInline(cell.children, style)}</${tag}>`;
                }).join('')}</tr>`;
                return `<table><thead>${row(block.header, 'th')}</thead><tbody>${block.rows.map(cells => row(cells, 'td')).join('')}</tbody></table>`;
            }
            default: throw new TypeError(`Bloque no admitido: ${block.type}`);
        }
    }).join('');
}

export function renderStructuredHtml(model, { baseStyle = 'plain' } = {}) {
    if (model.schemaVersion !== undefined) validateDocumentModel(model);
    const body = renderBlocks(model.blocks, resolveBaseStyle(baseStyle));
    return `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Documento MAGUS</title>
<style>body{font:16px/1.6 sans-serif;max-width:70rem;margin:2rem auto;padding:0 1rem;overflow-wrap:anywhere;white-space:pre-wrap}pre{overflow:auto;background:#f2f2f2;padding:1rem}code{font-family:monospace}table{border-collapse:collapse}th,td{border:1px solid #888;padding:.35rem}.align-left{text-align:left}.align-center{text-align:center}.align-right{text-align:right}</style>
</head><body>${body}</body></html>`;
}

