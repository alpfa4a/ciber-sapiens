(function (root, factory) {
    const tokenModule = factory();

    if (typeof module === 'object' && module.exports) {
        module.exports = tokenModule;
    } else if (root) {
        root.MagusShadowToken = tokenModule;
    }
})(typeof globalThis === 'object' ? globalThis : this, function () {
    const MLSTokenType = Object.freeze({
        OPEN_BLOCK: 'OPEN_BLOCK',
        CLOSE_BLOCK: 'CLOSE_BLOCK',
        COLON: 'COLON',
        IDENTIFIER: 'IDENTIFIER',
        TEXT: 'TEXT',
        EOF: 'EOF'
    });

    class MLSToken {
        constructor(type, value = null, start = 0, end = start, line = 1, column = 1) {
            this.type = type;
            this.value = value;
            this.start = start;
            this.end = end;
            this.line = line;
            this.column = column;
        }
    }

    return Object.freeze({ MLSTokenType, MLSToken });
});
