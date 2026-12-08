import { DOCUMENT_SCHEMA_VERSION, validateDocumentModel } from '../semantics/document-model.js';

export function lowerMLSToDocumentModel(ast) {
    function lowerNode(node) {
        switch (node.kind) {
            case 'Document':
                return node.children.flatMap(lowerNode);
            case 'Style':
                return [{
                    type: 'styled',
                    style: { namespace: 'MLS', id: node.style },
                    children: node.children.flatMap(lowerNode)
                }];
            case 'Text': {
                const nodes = [];
                const pattern = /<code>([\s\S]*?)<\/code>/g;
                let last = 0;
                let match;
                while ((match = pattern.exec(node.value)) !== null) {
                    if (match.index > last) nodes.push({ type: 'text', text: node.value.slice(last, match.index) });
                    nodes.push({ type: 'code', text: match[1], origin: 'shadow' });
                    last = pattern.lastIndex;
                }
                if (last < node.value.length) nodes.push({ type: 'text', text: node.value.slice(last) });
                return nodes;
            }
            default:
                throw new TypeError(`Nodo MLS no admitido: ${node.kind}`);
        }
    }

    if (!ast || ast.kind !== 'Document') throw new TypeError('Se requiere un documento AST MLS');
    return validateDocumentModel({
        schemaVersion: DOCUMENT_SCHEMA_VERSION,
        blocks: [{ type: 'inline-block', children: lowerNode(ast) }]
    });
}
