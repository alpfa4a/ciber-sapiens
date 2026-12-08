export class ASTNode {
    constructor(start = null, end = null) {
        this.start = start;
        this.end = end;
    }

    accept(visitor) {
        throw new TypeError('El nodo AST debe implementar accept()');
    }
}
