export const DOCUMENT_SCHEMA_VERSION = 1;

export function validateDocumentModel(model) {
    if (!model || model.schemaVersion !== DOCUMENT_SCHEMA_VERSION) {
        throw new TypeError('Versión del modelo de documento no admitida');
    }

    function array(value, label) {
        if (!Array.isArray(value)) throw new TypeError(`${label} debe ser una lista`);
    }

    function text(value) {
        if (typeof value !== 'string') throw new TypeError('Texto de documento no válido');
    }

    function inlines(nodes) {
        array(nodes, 'El contenido inline');
        for (const node of nodes) {
            if (!node || typeof node !== 'object') throw new TypeError('Elemento inline no válido');
            switch (node.type) {
                case 'text':
                    text(node.text);
                    break;
                case 'code':
                    text(node.text);
                    if (node.origin !== undefined && node.origin !== 'shadow') {
                        throw new TypeError('Origen de código no admitido');
                    }
                    break;
                case 'entity':
                    text(node.text);
                    if (!/^&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]+);$/i.test(node.text)) {
                        throw new TypeError('Entidad de documento no válida');
                    }
                    break;
                case 'strong':
                case 'em':
                case 'del':
                    inlines(node.children);
                    break;
                case 'styled':
                    if (!node.style || typeof node.style.namespace !== 'string' ||
                        !node.style.namespace || typeof node.style.id !== 'string' || !node.style.id) {
                        throw new TypeError('Estilo de documento no válido');
                    }
                    inlines(node.children);
                    break;
                case 'break':
                    break;
                case 'checkbox':
                    if (typeof node.checked !== 'boolean') throw new TypeError('Casilla no válida');
                    break;
                default:
                    throw new TypeError(`Elemento inline no admitido: ${node.type}`);
            }
        }
    }

    function blocks(nodes) {
        array(nodes, 'Los bloques');
        for (const node of nodes) {
            if (!node || typeof node !== 'object') throw new TypeError('Bloque no válido');
            switch (node.type) {
                case 'heading':
                    if (!Number.isInteger(node.level) || node.level < 1 || node.level > 6) {
                        throw new TypeError('Nivel de título no válido');
                    }
                    inlines(node.children);
                    break;
                case 'paragraph':
                case 'inline-block':
                    inlines(node.children);
                    break;
                case 'code-block':
                    text(node.text);
                    if (node.language !== undefined &&
                        (typeof node.language !== 'string' ||
                         (node.language && !/^[\w+.-]+$/.test(node.language)))) {
                        throw new TypeError('Información de lenguaje no válida');
                    }
                    break;
                case 'literal-block':
                    text(node.text);
                    break;
                case 'thematic-break':
                    break;
                case 'blockquote':
                    blocks(node.blocks);
                    break;
                case 'list':
                    if (typeof node.ordered !== 'boolean' || !Number.isSafeInteger(node.start) ||
                        node.start < 0 || node.start > 999999999) {
                        throw new TypeError('Lista no válida');
                    }
                    array(node.items, 'Los elementos de lista');
                    node.items.forEach(item => {
                        if (!item || typeof item !== 'object') throw new TypeError('Elemento de lista no válido');
                        blocks(item.blocks);
                    });
                    break;
                case 'table': {
                    const row = cells => {
                        array(cells, 'Las celdas');
                        cells.forEach(cell => {
                            if (!cell || ![null, undefined, 'left', 'center', 'right'].includes(cell.align)) {
                                throw new TypeError('Celda no válida');
                            }
                            inlines(cell.children);
                        });
                    };
                    row(node.header);
                    array(node.rows, 'Las filas');
                    node.rows.forEach(row);
                    break;
                }
                default:
                    throw new TypeError(`Bloque no admitido: ${node.type}`);
            }
        }
    }

    blocks(model.blocks);
    return model;
}
