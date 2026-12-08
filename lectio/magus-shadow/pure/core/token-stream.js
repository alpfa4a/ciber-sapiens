import { MLSParseError } from './errors.js';
import { MLSToken } from './token.js';

export class TokenStream {
    #tokens;
    #position = 0;

    constructor(tokens = []) {
        if (!Array.isArray(tokens)) {
            throw new TypeError('TokenStream requiere un array de tokens');
        }
        if (!tokens.every(token => token instanceof MLSToken)) {
            throw new TypeError('TokenStream requiere tokens MLSToken');
        }
        this.#tokens = [...tokens];
    }

    get position() {
        return this.#position;
    }

    get length() {
        return this.#tokens.length;
    }

    peek() {
        return this.#tokens[this.#position] ?? null;
    }

    next() {
        const token = this.peek();

        if (token) {
            this.#position++;
        }

        return token;
    }

    match(type) {
        return this.peek()?.type === type;
    }

    consume(type) {
        const token = this.peek();

        if (!token) {
            throw new MLSParseError(
                'EOF_UNEXPECTED',
                `EOF inesperado. Se esperaba ${type}`
            );
        }

        if (token.type !== type) {
            throw new MLSParseError(
                'UNEXPECTED_TOKEN',
                `Se esperaba ${type} pero se encontró ${token.type}`,
                token
            );
        }

        this.#position++;
        return token;
    }

    lookahead(offset = 1) {
        if (!Number.isInteger(offset) || offset < 0) {
            throw new RangeError('lookahead requiere un desplazamiento entero no negativo');
        }
        return this.#tokens[this.#position + offset] ?? null;
    }

    eof() {
        return this.#position >= this.#tokens.length || this.match('EOF');
    }

    reset(position = 0) {
        if (!Number.isInteger(position) || position < 0 || position > this.#tokens.length) {
            throw new RangeError('La posición inicial de TokenStream no es válida');
        }
        this.#position = position;
        return this;
    }

    snapshot() {
        return this.#position;
    }
}
