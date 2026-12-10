import { validateDocumentModel } from '../semantics/document-model.js';
import { convertToUnicode } from './unicode-mapper.js';
import { resolveBaseStyle, resolveDocumentStyle } from './document-styles.js';
import { decodeDocumentEntity } from './document-entity.js';

function escapeText(text) {
    return String(text).replace(
        /([\\`*_{}\[\]()#+|>~-])/g,
        '\\$1'
    );
}


function renderInline(nodes, active = [], style = 'plain') {
    const merged = [];
    for (const node of nodes) {
        const previous = merged[merged.length - 1];
        if (['strong', 'em', 'del'].includes(node.type) && previous?.type === node.type) {
            previous.children.push(...node.children);
        } else {
            merged.push(node.children ? { ...node, children: [...node.children] } : node);
        }
    }
    return merged.map(node => {
        
        if (node.type === 'text') return escapeText(convertToUnicode(node.text, style)).replace(/\n/g, '  \n');
        if (node.type === 'entity') {
            if (!/^&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]+);$/i.test(node.text)) {
                throw new TypeError('Entidad de documento no válida');
            }
            if (style !== 'plain') {
                const decoded = decodeDocumentEntity(node.text);
                if (decoded !== null) return escapeText(convertToUnicode(decoded, style));
            }
            return node.text;
        }
        if (node.type === 'break') return '  \n';
        if (node.type === 'checkbox') return node.checked ? '[x] ' : '[ ] ';
        if (node.type === 'code') {
            if (node.origin === 'shadow') return escapeText(convertToUnicode(node.text, 'monospace'));
            const longest = [...node.text.matchAll(/`+/g)]
                .reduce((length, match) => Math.max(length, match[0].length), 0);
            const marker = '`'.repeat(longest + 1);
            const pad = /^`|`$/.test(node.text) || (/^ .* $/.test(node.text) && /\S/.test(node.text));
            return `${marker}${pad ? ' ' : ''}${node.text}${pad ? ' ' : ''}${marker}`;
        }
        if (node.type === 'styled') {
            return renderInline(node.children, active, resolveDocumentStyle(node.style));
        }
        if (!['strong', 'em', 'del'].includes(node.type)) {
            throw new TypeError(`Elemento inline no admitido: ${node.type}`);
        }
        const content = renderInline(node.children, [...active, node.type], style);
        if (active.includes(node.type)) return content;
        const match = content.match(/^( *)([\s\S]*?)( *)$/);
        if (!match[2]) return content;
        const marker = node.type === 'strong' ? '**' : node.type === 'del' ? '~~' : '*';
        return `${match[1]}${marker}${match[2]}${marker}${match[3]}`;
    }).join('');
}

function renderBlocks(blocks, style) {
    return blocks.map(block => {
        if (block.type === 'code-block') {
            const longest = [...block.text.matchAll(/~+/g)]
                .reduce((length, match) => Math.max(length, match[0].length), 0);
            const marker = '~'.repeat(Math.max(3, longest + 1));
            if (block.language && !/^[\w+.-]+$/.test(block.language)) {
                throw new TypeError('Información de lenguaje Markdown no admitida');
            }
            return `${marker}${block.language || ''}\n${block.text}\n${marker}`;
        }
        if (block.type === 'literal-block') {
            return escapeText(block.text).replace(/\r\n|\r|\n/g, '  \n');
        }
        if (block.type === 'thematic-break') return '---';
        if (block.type === 'blockquote') {
            return renderBlocks(block.blocks, style).split('\n').map(line => `> ${line}`).join('\n');
        }
        if (block.type === 'table') {
            const row = cells => `| ${cells.map(cell => renderInline(cell.children, [], style).replace(/\|/g, '\\|')).join(' | ')} |`;
            const separator = block.header.map(cell =>
                cell.align === 'left' ? ':---' : cell.align === 'right' ? '---:' :
                    cell.align === 'center' ? ':---:' : '---'
            );
            return [row(block.header), `| ${separator.join(' | ')} |`, ...block.rows.map(row)].join('\n');
        }
        if (block.type === 'list') {
            return block.items.map((item, index) => {
                const number = block.start + index;
                const marker = block.ordered
                    ? `${number <= 999999999 ? number : 1}. ` : '- ';
                const lines = renderBlocks(item.blocks, style).split('\n');
                const first = lines.shift();
                if (!first && lines.length === 0) return marker.trimEnd();
                return marker + first + lines.map(line =>
                    line ? `\n${' '.repeat(marker.length)}${line}` : '\n'
                ).join('');
            }).join('\n');
        }
        if (!['heading', 'paragraph', 'inline-block'].includes(block.type)) {
            throw new TypeError(`Bloque no admitido: ${block.type}`);
        }
        const text = renderInline(block.children, [], style).trim();
        if (!text) return '';
        const safe = text.replace(/^ +/gm, spaces => '&#32;'.repeat(spaces.length));
        return block.type === 'heading' ? `${'#'.repeat(block.level)} ${safe}` : safe;
    }).filter(Boolean).join('\n\n');
}

export function renderStructuredMarkdown(model, { baseStyle = 'plain' } = {}) {
    if (model.schemaVersion !== undefined) validateDocumentModel(model);
    return renderBlocks(model.blocks, resolveBaseStyle(baseStyle));
}

