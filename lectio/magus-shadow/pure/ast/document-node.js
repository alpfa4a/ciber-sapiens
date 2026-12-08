import { ASTNode } from './ast-node.js';

export class DocumentNode extends ASTNode {
    constructor(children = []) {
        const first = children[0] ?? null;
        const last = children[children.length - 1] ?? null;
        super(first?.start ?? null, last?.end ?? null);
        this.kind = 'Document';
        this.children = children;
    }

    accept(visitor) {
        return visitor.visitDocument(this);
    }
}
