import { MLSContextStack } from '../semantics/context-stack.js';
import { convertToUnicode } from '../renderers/unicode-mapper.js';

export class MLSShadowRenderVisitor {
    constructor(baseStyle = null, baseColor = '#e1e4ed', styleColors = {}) {
        this.context = new MLSContextStack(baseStyle, baseColor, styleColors);
        this.output = [];
        this.segments = [];
    }

    render(ast) {
        this.output = [];
        this.segments = [];
        ast.accept(this);
        return this.output.join('');
    }

    visitDocument(node) {
        node.children.forEach(child => child.accept(this));
    }

    visitText(node) {
        const effective = this.context.compose();
        const codePattern = /<code>([\s\S]*?)<\/code>/g;
        let lastIndex = 0;
        let match;

        const appendStyledText = text => {
            if (!text) {
                return;
            }
            const converted = convertToUnicode(text, effective.effectiveStyle);
            this.output.push(converted);
            this.segments.push({
                text: converted,
                color: effective.effectiveColor,
                kind: 'text'
            });
        };

        while ((match = codePattern.exec(node.value)) !== null) {
            appendStyledText(node.value.slice(lastIndex, match.index));
            this.context.push('monospace');
            const codeStyle = this.context.compose();
            const codeText = convertToUnicode(match[1], codeStyle.effectiveStyle);
            this.context.pop();
            this.output.push(codeText);
            this.segments.push({
                text: codeText,
                color: codeStyle.effectiveColor,
                kind: 'code'
            });
            lastIndex = codePattern.lastIndex;
        }

        appendStyledText(node.value.slice(lastIndex));
    }

    visitStyle(node) {
        this.context.push(node.style);
        try {
            node.children.forEach(child => child.accept(this));
        } finally {
            this.context.pop();
        }
    }
}
