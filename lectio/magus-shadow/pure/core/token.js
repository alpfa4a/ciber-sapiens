export const MLSTokenType = Object.freeze({
    OPEN_BLOCK: 'OPEN_BLOCK',
    CLOSE_BLOCK: 'CLOSE_BLOCK',
    COLON: 'COLON',
    IDENTIFIER: 'IDENTIFIER',
    TEXT: 'TEXT',
    EOF: 'EOF'
});

export class MLSToken {
    constructor(type, value = null, start = 0, end = start, line = 1, column = 1) {
        this.type = type;
        this.value = value;
        this.start = start;
        this.end = end;
        this.line = line;
        this.column = column;
    }
}
