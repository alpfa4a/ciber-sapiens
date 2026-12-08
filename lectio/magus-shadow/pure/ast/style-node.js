import { ASTNode } from './ast-node.js';

export class StyleNode extends ASTNode {
    constructor(style, children = [], start = null, end = null) {
        super(start, end);
        this.style = style;
        this.children = children;
        this.kind = 'Style';
    }

    accept(visitor) {
        return visitor.visitStyle(this);
    }
}
