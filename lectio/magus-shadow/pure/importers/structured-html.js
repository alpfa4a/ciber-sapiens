import { DOCUMENT_SCHEMA_VERSION, validateDocumentModel } from '../semantics/document-model.js';

const DISCARDED_ELEMENTS = new Set([
    'script', 'style', 'template', 'iframe', 'object', 'embed', 'svg', 'math',
    'img', 'video', 'audio', 'link', 'meta', 'input', 'button', 'form'
]);
const CONTAINERS = new Set(['div', 'section', 'article', 'main', 'header', 'footer']);

export function importStructuredHTML(html, document) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const warnings = new Set();
    function checkAttributes(element, supported = []) {
        for (const attribute of element.attributes) {
            if (attribute.name !== 'style' && !supported.includes(attribute.name)) {
                warnings.add('Se ignoraron atributos y enlaces del HTML importado.');
            }
        }
    }

    function applyStyles(node, children, tag) {
        let bold = tag === 'strong' || tag === 'b';
        let italic = tag === 'em' || tag === 'i';
        if (node.hasAttribute('style')) {
            for (const declaration of node.getAttribute('style').split(';')) {
                if (!declaration.trim()) continue;
                const match = declaration.match(/^\s*([\w-]+)\s*:\s*([^;]+?)\s*$/);
                const name = match?.[1].toLowerCase();
                const value = match?.[2].toLowerCase();
                if (name === 'font-weight' && (value === 'bold' || /^[6-9]00$/.test(value))) {
                    bold = true;
                } else if (name === 'font-style' && value === 'italic') {
                    italic = true;
                } else {
                    warnings.add('Se ignoraron estilos CSS no admitidos.');
                }
            }
        }
        if (italic) children = [{ type: 'em', children }];
        if (bold) children = [{ type: 'strong', children }];
        return children;
    }

    function inlineNodes(nodes) {
        const result = [];
        for (const node of nodes) {
            if (node.nodeType === 3) {
                const text = node.nodeValue
                    .replace(/\r\n/g, '\n')
                    .replace(/\r/g, '\n')
                    .replace(/[ \t\f]+/g, ' ');
                
                if (text) {
                    result.push({ type: 'text', text });
                }
                continue;
            }
            if (node.nodeType !== 1) continue;
            const tag = node.localName.toLowerCase();
            if (DISCARDED_ELEMENTS.has(tag)) {
                warnings.add('Se descartaron elementos no admitidos o potencialmente activos.');
                continue;
            }
            checkAttributes(node);
            if (tag === 'br') {
                result.push({ type: 'break' });
                continue;
            }
            if (!['strong', 'b', 'em', 'i', 'span'].includes(tag)) {
                warnings.add('Se conservó texto de elementos cuya estructura no está admitida.');
            }
            result.push(...applyStyles(node, inlineNodes(node.childNodes), tag));
        }
        return result;
    }

    function parseList(node, tag) {
        const ordered = tag === 'ol';
        checkAttributes(node, ordered ? ['start'] : []);
        if (node.hasAttribute('style')) warnings.add('Se ignoraron estilos CSS de lista.');
        if (ordered && node.hasAttribute('reversed')) {
            warnings.add('No se pudo conservar la numeración inversa de una lista.');
        }
        let start = 1;
        if (ordered && node.hasAttribute('start')) {
            const value = node.getAttribute('start').trim();
            if (/^\d{1,9}$/.test(value)) {
                start = Number(value);
            } else {
                warnings.add('No se pudo conservar el número inicial de una lista.');
            }
        }
        const items = [];
        for (const child of node.childNodes) {
            if (child.nodeType === 3 && !child.nodeValue.trim()) continue;
            if (child.nodeType === 1 && child.localName.toLowerCase() === 'li') {
                checkAttributes(child);
                if (child.hasAttribute('style')) warnings.add('Se ignoraron estilos CSS de lista.');
                if (ordered && child.hasAttribute('value')) {
                    warnings.add('No se pudo conservar la numeración individual de un elemento.');
                }
                items.push({ blocks: parseBlocks(child.childNodes) });
            } else {
                warnings.add('Se conservó contenido fuera de un elemento de lista.');
                items.push({ blocks: parseBlocks([child]) });
            }
        }
        return { type: 'list', ordered, start, items };
    }

    function parseBlocks(nodes) {
        const blocks = [];
        let pending = [];
        function flush() {
            if (pending.length) {
                blocks.push({ type: 'paragraph', children: pending });
                pending = [];
            }
        }
        for (const node of nodes) {
            if (node.nodeType !== 1) {
                pending.push(...inlineNodes([node]));
                continue;
            }
            const tag = node.localName.toLowerCase();
            if (DISCARDED_ELEMENTS.has(tag)) {
                warnings.add('Se descartaron elementos no admitidos o potencialmente activos.');
            } else if (tag === 'ul' || tag === 'ol') {
                flush();
                blocks.push(parseList(node, tag));
            } else if (tag === 'p' || /^h[1-6]$/.test(tag)) {
                flush();
                checkAttributes(node);
                blocks.push({
                    type: tag === 'p' ? 'paragraph' : 'heading',
                    level: tag === 'p' ? null : Number(tag[1]),
                    children: applyStyles(node, inlineNodes(node.childNodes), tag)
                });
            } else if (CONTAINERS.has(tag)) {
                flush();
                checkAttributes(node);
                if (node.hasAttribute('style')) warnings.add('Se ignoraron estilos CSS de bloque.');
                blocks.push(...parseBlocks(node.childNodes));
            } else {
                pending.push(...inlineNodes([node]));
            }
        }
        flush();
        return blocks;
    }

    return { blocks: parseBlocks(template.content.childNodes), warnings: [...warnings] };
}

export function importHTMLDocument(html, document) {
    const result = importStructuredHTML(html, document);
    function normalizeBlocks(blocks) {
        return blocks.map(block => {
            if (block.type === 'paragraph') {
                return { type: 'paragraph', children: block.children };
            }
            if (block.type === 'list') {
                return { ...block, items: block.items.map(item => ({ blocks: normalizeBlocks(item.blocks) })) };
            }
            return block;
        });
    }
    const model = validateDocumentModel({
        schemaVersion: DOCUMENT_SCHEMA_VERSION, blocks: normalizeBlocks(result.blocks)
    });
    return { model, warnings: result.warnings };
}

