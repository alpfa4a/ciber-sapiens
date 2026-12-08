import { countGraphemes, unicodeMappings, PLAIN_TEXT_STYLE } from '../renderers/unicode-mapper.js';

export const MLS_STATS_STYLES = Object.freeze([
    'cursiva',
    'sans',
    'bold',
    'sans_bold',
    'sans_bold_italic',
    'script',
    'script_bold',
    'fraktur',
    'double_struck',
    'monospace'
]);

export class MLSStatsVisitor {
    constructor(baseStyle = 'fraktur') {
        this.baseStyle = baseStyle === PLAIN_TEXT_STYLE || Object.hasOwn(unicodeMappings, baseStyle)
            ? baseStyle : 'fraktur';
        this.reset();
    }

    reset() {
        this.counts = Object.fromEntries(MLS_STATS_STYLES.map(style => [style, 0]));
        this.counts.base = 0;
        this.counts.blocks = 0;
        this.counts.maxDepth = 0;
        this.styleStack = [];
        this.profile = {
            visibleGraphemes: 0,
            styledGraphemes: 0,
            exclusiveByStyle: Object.fromEntries(MLS_STATS_STYLES.map(style => [style, 0]))
        };
        if (this.baseStyle === PLAIN_TEXT_STYLE) {
            this.profile.exclusiveByStyle[PLAIN_TEXT_STYLE] = 0;
        }
    }

    visitDocument(node) {
        node.children.forEach(child => child.accept(this));
    }

    visitText(node) {
        const codePattern = /<code>([\s\S]*?)<\/code>/g;
        let lastIndex = 0;
        let match;

        while ((match = codePattern.exec(node.value)) !== null) {
            this.measureText(node.value.slice(lastIndex, match.index));
            this.styleStack.push('monospace');
            try {
                this.measureText(match[1]);
            } finally {
                this.styleStack.pop();
            }
            lastIndex = codePattern.lastIndex;
        }

        this.measureText(node.value.slice(lastIndex));
    }

    measureText(text) {
        if (!text) {
            return;
        }
        const graphemes = countGraphemes(text);
        this.profile.visibleGraphemes += graphemes;
        if (this.styleStack.some(style => Object.hasOwn(this.profile.exclusiveByStyle, style))) {
            this.profile.styledGraphemes += graphemes;
        }

        const effectiveStyle = [...this.styleStack]
            .reverse()
            .find(style => Object.hasOwn(this.profile.exclusiveByStyle, style))
            || this.baseStyle;
        this.profile.exclusiveByStyle[effectiveStyle] += graphemes;

        if (this.styleStack.length === 0) {
            this.counts.base += graphemes;
            return;
        }

        this.styleStack.forEach(style => {
            if (Object.hasOwn(this.counts, style)) {
                this.counts[style] += graphemes;
            }
        });
    }

    visitStyle(node) {
        this.counts.blocks++;
        this.styleStack.push(node.style);
        this.counts.maxDepth = Math.max(this.counts.maxDepth, this.styleStack.length);
        try {
            node.children.forEach(child => child.accept(this));
        } finally {
            this.styleStack.pop();
        }
    }

    measure(ast) {
        this.reset();
        ast.accept(this);
        return {
            ...this.counts,
            profile: {
                ...this.profile,
                exclusiveByStyle: { ...this.profile.exclusiveByStyle }
            }
        };
    }
}
