export class LanguageEngine {
    constructor(language) {
        for (const method of ['parse', 'validate', 'measure', 'render']) {
            if (typeof language?.[method] !== 'function') {
                throw new TypeError(`La capa de lenguaje debe implementar ${method}()`);
            }
        }
        this.language = language;
    }

    parse(input) {
        return this.language.parse(String(input ?? ''));
    }

    render(ast) {
        return this.language.render(ast);
    }

    process(input) {
        const source = String(input ?? '');
        const { tokens, ast } = this.parse(source);
        const validationErrors = this.language.validate(ast);
        const stats = this.language.measure(ast);
        const { output, segments } = this.render(ast);
        return { source, tokens, ast, validationErrors, stats, output, segments };
    }
}
