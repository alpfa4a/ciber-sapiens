import { validateDocumentModel } from '../semantics/document-model.js';
import { convertToUnicode } from './unicode-mapper.js';
import { resolveBaseStyle, resolveDocumentStyle } from './document-styles.js';
import { decodeDocumentEntity } from './document-entity.js';

export function renderDocumentText(model, { baseStyle = 'plain' } = {}) {
    validateDocumentModel(model);
    const warnings = new Set();
    const base = resolveBaseStyle(baseStyle);

    function inline(nodes, style) {
        return nodes.map(node => {
            switch (node.type) {
                case 'text': return convertToUnicode(node.text, style);
                case 'entity': {
                    const decoded = decodeDocumentEntity(node.text);
                    if (decoded !== null) return convertToUnicode(decoded, style);
                    warnings.add('Algunas entidades se conservaron literalmente en la salida de texto.');
                    return node.text;
                }
                case 'styled': return inline(node.children, resolveDocumentStyle(node.style));
                case 'strong':
                case 'em':
                case 'del':
                    warnings.add('El texto no conserva todo el formato semántico de énfasis.');
                    return inline(node.children, style);
                case 'code':
                    return node.origin === 'shadow' ? convertToUnicode(node.text, 'monospace') : node.text;
                case 'break': return '\n';
                case 'checkbox': return node.checked ? '☑ ' : '☐ ';
                default: throw new TypeError(`Elemento inline no admitido: ${node.type}`);
            }
        }).join('');
    }

    function blocks(nodes) {
        return nodes.map(node => {
            switch (node.type) {
                case 'heading':
                    warnings.add('Los niveles de título no se conservan en texto plano.');
                    return inline(node.children, base);
                case 'paragraph':
                case 'inline-block':
                    return inline(node.children, base);
                case 'code-block':
                    if (node.language) warnings.add('El lenguaje del bloque de código no se conserva en texto plano.');
                    return node.text;
                case 'literal-block': return node.text;
                case 'thematic-break': return '---';
                case 'blockquote':
                    return blocks(node.blocks).split('\n').map(line => `> ${line}`).join('\n');
                case 'list':
                    return node.items.map((item, index) => {
                        const marker = node.ordered ? `${node.start + index}. ` : '- ';
                        const lines = blocks(item.blocks).split('\n');
                        return marker + lines[0] + lines.slice(1)
                            .map(line => line ? `\n${' '.repeat(marker.length)}${line}` : '\n').join('');
                    }).join('\n');
                case 'table': {
                    warnings.add('La alineación de las tablas no se conserva en texto plano.');
                    const row = cells => cells.map(cell => inline(cell.children, base)).join('\t');
                    return [row(node.header), ...node.rows.map(row)].join('\n');
                }
                default: throw new TypeError(`Bloque no admitido: ${node.type}`);
            }
        }).join('\n\n');
    }

    return { content: blocks(model.blocks), warnings: [...warnings] };
}
