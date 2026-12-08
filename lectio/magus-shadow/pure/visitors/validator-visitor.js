export const MLS_VALID_STYLES = Object.freeze([
    'cursiva',
    'bold',
    'sans_bold',
    'sans_bold_italic',
    'script',
    'script_bold',
    'fraktur',
    'double_struck',
    'sans',
    'monospace'
]);

export class MLSValidatorVisitor {
    constructor(validStyles = MLS_VALID_STYLES) {
        this.validStyles = new Set(validStyles);
        this.errors = [];
    }

    validate(ast) {
        this.errors = [];
        ast.accept(this);
        return this.errors;
    }

    visitDocument(node) {
        node.children.forEach(child => child.accept(this));
    }

    visitText() {}

    visitStyle(node) {
        if (!this.validStyles.has(node.style)) {
            this.errors.push(`Estilo "${node.style}" no válido`);
        }
        node.children.forEach(child => child.accept(this));
    }
}
