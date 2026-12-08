import { DOCUMENT_SCHEMA_VERSION, validateDocumentModel } from '../semantics/document-model.js';

function textNodes(value) {
    return String(value).split(/(&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]+);)/gi)
        .filter(Boolean)
        .map(text => /^&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]+);$/i.test(text)
            ? { type: 'entity', text } : { type: 'text', text });
}

export function importStructuredMarkdown(source, lexer) {
    if (typeof lexer !== 'function') {
        throw new TypeError('El analizador Markdown no está disponible');
    }
    const warnings = new Set();
    const tokens = lexer(source.replace(/^\uFEFF/, ''), { gfm: true });

    function inline(tokens) {
        return tokens.flatMap(token => {
            switch (token.type) {
                case 'text': return token.tokens ? inline(token.tokens) : textNodes(token.text);
                case 'escape': return [{ type: 'text', text: token.text }];
                case 'strong':
                case 'em':
                case 'del': return [{ type: token.type, children: inline(token.tokens) }];
                case 'codespan': return [{ type: 'code', text: token.text }];
                case 'br': return [{ type: 'break' }];
                case 'checkbox': return [{ type: 'checkbox', checked: token.checked }];
                case 'link':
                    warnings.add('Los enlaces se muestran como texto y no son interactivos.');
                    return inline(token.tokens);
                case 'image':
                    warnings.add('Las imágenes no se cargan; se muestra su texto alternativo.');
                    return [{ type: 'text', text: token.text }];
                case 'html':
                    warnings.add('El HTML incrustado se muestra como texto, sin ejecutarlo.');
                    return [{ type: 'text', text: token.text }];
                default:
                    warnings.add(`Se muestra literalmente una construcción Markdown no admitida: ${token.type}.`);
                    return [{ type: 'text', text: token.raw ?? '' }];
            }
        });
    }

    function blocks(tokens) {
        const result = [];
        function appendInline(children) {
            const previous = result[result.length - 1];
            if (previous?.type === 'inline-block') previous.children.push(...children);
            else result.push({ type: 'inline-block', children });
        }
        for (const token of tokens) {
            switch (token.type) {
                case 'space': break;
                case 'heading':
                    result.push({ type: 'heading', level: token.depth, children: inline(token.tokens) });
                    break;
                case 'paragraph':
                    result.push({ type: 'paragraph', children: inline(token.tokens) });
                    break;
                case 'text':
                case 'checkbox':
                    appendInline(inline([token]));
                    break;
                case 'code': {
                    const language = token.lang || '';
                    if (language && !/^[\w+.-]+$/.test(language)) {
                        warnings.add('Se omitió información de lenguaje de un bloque de código.');
                    }
                    result.push({ type: 'code-block', text: token.text,
                        language: /^[\w+.-]+$/.test(language) ? language : '' });
                    break;
                }
                case 'hr':
                    result.push({ type: 'thematic-break' });
                    break;
                case 'blockquote':
                    result.push({ type: 'blockquote', blocks: blocks(token.tokens) });
                    break;
                case 'list':
                    result.push({
                        type: 'list',
                        ordered: token.ordered,
                        start: token.ordered && Number.isSafeInteger(token.start) ? token.start : 1,
                        items: token.items.map(item => ({ blocks: blocks(item.tokens) }))
                    });
                    break;
                case 'table': {
                    const cell = item => ({ align: item.align, children: inline(item.tokens) });
                    result.push({
                        type: 'table', header: token.header.map(cell),
                        rows: token.rows.map(row => row.map(cell))
                    });
                    break;
                }
                case 'html':
                    warnings.add('El HTML incrustado se muestra como texto, sin ejecutarlo.');
                    result.push({ type: 'literal-block', text: token.text });
                    break;
                default:
                    warnings.add(`Se muestra literalmente una construcción Markdown no admitida: ${token.type}.`);
                    result.push({ type: 'literal-block', text: token.raw ?? '' });
            }
        }
        return result;
    }

    return { blocks: blocks(tokens), warnings: [...warnings] };
}

export function importMarkdownDocument(source, lexer) {
    const result = importStructuredMarkdown(source, lexer);
    const model = validateDocumentModel({ schemaVersion: DOCUMENT_SCHEMA_VERSION, blocks: result.blocks });
    return { model, warnings: result.warnings };
}

