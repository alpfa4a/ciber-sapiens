export class MLSParseError extends Error {
    constructor(code, message, token = null) {
        super(message);
        this.name = 'MLSParseError';
        this.code = code;
        this.token = token;
    }
}
