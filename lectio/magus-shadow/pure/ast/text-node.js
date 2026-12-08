import { ASTNode } from './ast-node.js';

export class TextNode extends ASTNode {
    constructor(value, start = null, end = null) {
        super(start, end);
        this.value = value;
        this.kind = 'Text';
    }

    accept(visitor) {
        return visitor.visitText(this);
    }
}
