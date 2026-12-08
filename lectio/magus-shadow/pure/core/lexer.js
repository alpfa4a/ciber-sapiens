import { MLSToken, MLSTokenType } from './token.js';

export function lexerMLS(input) {
    const source = String(input ?? '');
    const tokens = [];
    let i = 0;
    let line = 1;
    let column = 1;
    let expectIdentifier = false;

    const advance = (length) => {
        for (let offset = 0; offset < length; offset++) {
            if (source[i + offset] === '\n') {
                line++;
                column = 1;
            } else {
                column++;
            }
        }
        i += length;
    };

    while (i < source.length) {
        const start = i;
        const startLine = line;
        const startColumn = column;

        if (source.startsWith('<<', i)) {
            advance(2);
            tokens.push(new MLSToken(
                MLSTokenType.OPEN_BLOCK,
                '<<',
                start,
                i,
                startLine,
                startColumn
            ));
            expectIdentifier = true;
            continue;
        }

        if (source.startsWith('>>', i)) {
            advance(2);
            tokens.push(new MLSToken(
                MLSTokenType.CLOSE_BLOCK,
                '>>',
                start,
                i,
                startLine,
                startColumn
            ));
            expectIdentifier = false;
            continue;
        }

        if (source[i] === ':') {
            advance(1);
            tokens.push(new MLSToken(
                MLSTokenType.COLON,
                ':',
                start,
                i,
                startLine,
                startColumn
            ));
            expectIdentifier = false;
            continue;
        }

        let text = '';
        while (
            i < source.length &&
            !source.startsWith('<<', i) &&
            !source.startsWith('>>', i) &&
            source[i] !== ':'
        ) {
            text += source[i];
            advance(1);
        }

        if (text.length) {
            tokens.push(new MLSToken(
                expectIdentifier ? MLSTokenType.IDENTIFIER : MLSTokenType.TEXT,
                text,
                start,
                i,
                startLine,
                startColumn
            ));
            expectIdentifier = false;
        }
    }

    tokens.push(new MLSToken(
        MLSTokenType.EOF,
        null,
        i,
        i,
        line,
        column
    ));

    return tokens;
}
