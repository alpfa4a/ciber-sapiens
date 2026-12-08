import { unicodeMappings } from '../renderers/unicode-mapper.js';

export class MLSContextStack {
    constructor(baseStyle = null, baseColor = '#e1e4ed', styleColors = {}) {
        this.baseStyle = baseStyle;
        this.baseColor = baseColor;
        this.styleColors = styleColors;
        this.styles = [];
    }

    push(style) {
        if (typeof style === 'string' && unicodeMappings[style]) {
            this.styles.push(style);
        }
    }

    pop() {
        return this.styles.pop();
    }

    peek() {
        return this.styles[this.styles.length - 1] ?? null;
    }

    compose() {
        let effectiveColor = this.baseColor;
        for (let index = this.styles.length - 1; index >= 0; index--) {
            const color = this.styleColors[this.styles[index]];
            if (color) {
                effectiveColor = color;
                break;
            }
        }

        return {
            baseStyle: this.baseStyle,
            styles: [...this.styles],
            effectiveStyle: this.peek() || this.baseStyle || 'fraktur',
            effectiveColor
        };
    }

    snapshot() {
        return [...this.styles];
    }
}
