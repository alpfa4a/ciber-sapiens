import { importMarkdownDocument } from '../importers/structured-markdown.js';
import { renderDocument } from './document-renderer.js';

export function markdownToSafeHtml(source, lexer) {
    const { model, warnings } = importMarkdownDocument(source, lexer);
    const rendered = renderDocument(model, 'html');
    return { html: rendered.content, warnings: [...warnings, ...rendered.warnings] };
}
