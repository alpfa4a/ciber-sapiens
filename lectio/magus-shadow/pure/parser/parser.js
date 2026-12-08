import { DocumentNode } from '../ast/document-node.js';
import { StyleNode } from '../ast/style-node.js';
import { TextNode } from '../ast/text-node.js';
import { MLSParseError } from '../core/errors.js';
import { TokenStream } from '../core/token-stream.js';

export class MLSParser {
    constructor(stream) {
        if (!(stream instanceof TokenStream)) {
            throw new TypeError('MLSParser requiere un TokenStream');
        }
        this.stream = stream;
    }

    parseDocument() {
        const children = [];

        while (!this.stream.eof()) {
            if (this.stream.match('TEXT')) {
                const token = this.stream.next();
                children.push(new TextNode(token.value, token.start, token.end));
            } else if (this.stream.match('OPEN_BLOCK')) {
                children.push(this.parseBlock());
            } else if (this.stream.match('CLOSE_BLOCK')) {
                const token = this.stream.next();
                throw new MLSParseError(
                    'UNEXPECTED_CLOSE',
                    'Marcador de cierre sin abrir',
                    token
                );
            } else if (this.stream.match('COLON')) {
                const token = this.stream.next();
                children.push(new TextNode(token.value, token.start, token.end));
            } else {
                const token = this.stream.next();
                throw new MLSParseError(
                    'UNEXPECTED_TOKEN',
                    'Secuencia MLS inesperada',
                    token
                );
            }
        }

        return new DocumentNode(children);
    }

    parseBlock() {
        const openToken = this.stream.consume('OPEN_BLOCK');

        if (this.stream.match('COLON')) {
            throw new MLSParseError(
                'STYLE_MISSING',
                'Falta el estilo del marcador',
                this.stream.peek()
            );
        }

        if (!this.stream.match('IDENTIFIER')) {
            if (this.stream.eof()) {
                throw new MLSParseError(
                    'UNCLOSED_BLOCK',
                    '1 marcador(es) sin cerrar',
                    openToken
                );
            }
            throw new MLSParseError(
                'UNCLOSED_BLOCK',
                '1 marcador(es) sin cerrar',
                this.stream.peek()
            );
        }

        const styleToken = this.stream.next();
        const style = styleToken.value.trim();

        if (!style) {
            throw new MLSParseError(
                'STYLE_MISSING',
                'Falta el estilo del marcador',
                styleToken
            );
        }

        if (!this.stream.match('COLON')) {
            throw new MLSParseError(
                'UNCLOSED_BLOCK',
                '1 marcador(es) sin cerrar',
                styleToken
            );
        }
        this.stream.consume('COLON');

        if (this.stream.match('CLOSE_BLOCK')) {
            throw new MLSParseError(
                'EMPTY_BLOCK',
                'El bloque no puede estar vacío',
                this.stream.peek()
            );
        }

        const children = [];
        while (!this.stream.eof() && !this.stream.match('CLOSE_BLOCK')) {
            if (this.stream.match('OPEN_BLOCK')) {
                children.push(this.parseBlock());
            } else if (this.stream.match('TEXT')) {
                const token = this.stream.next();
                children.push(new TextNode(token.value, token.start, token.end));
            } else if (this.stream.match('COLON')) {
                const token = this.stream.next();
                children.push(new TextNode(token.value, token.start, token.end));
            } else {
                this.stream.next();
            }
        }

        if (!this.stream.match('CLOSE_BLOCK')) {
            throw new MLSParseError(
                'UNCLOSED_BLOCK',
                '1 marcador(es) sin cerrar',
                openToken
            );
        }
        const closeToken = this.stream.consume('CLOSE_BLOCK');

        return new StyleNode(
            style,
            children,
            openToken.start,
            closeToken.end
        );
    }
}
