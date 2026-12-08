import { MLSParseError } from './core/errors.js';
import { MLS_VALID_STYLES } from './visitors/validator-visitor.js';
import { MLS_STATS_STYLES } from './visitors/stats-visitor.js';
import { countGraphemes, PLAIN_TEXT_STYLE } from './renderers/unicode-mapper.js';
import { ShadowEngine } from './engine/shadow-engine.js';
import { importHTMLDocument } from './importers/structured-html.js';
import { importMarkdownDocument } from './importers/structured-markdown.js';
import { renderDocument } from './renderers/document-renderer.js';
import { getShadowCodeColor } from './renderers/code-segment-style.js';
import { renderSegmentsToClipboardHtml } from './renderers/clipboard-html.js';
import { serializeShadowDocument, parseShadowDocument } from './mls/persisted-document.js';

const sourceInput = document.querySelector('#source-input');
const baseStyleInput = document.querySelector('#base-style');
const themeInput = document.querySelector('#theme-select');
const outputFontInput = document.querySelector('#output-font');
const renderedOutput = document.querySelector('#rendered-output');
const validationStatus = document.querySelector('#validation-status');
const actionStatus = document.querySelector('#action-status');
const inspectionOutput = document.querySelector('#inspection-output');
const copyButton = document.querySelector('#copy-button');
const exportButton = document.querySelector('#export-button');
const exportMarkdownButton = document.querySelector('#export-markdown-button');
const exportHtmlButton = document.querySelector('#export-html-button');
const richHtmlInput = document.querySelector('#rich-html-input');
const richPasteSource = document.querySelector('#rich-paste-source');
const richConvertButton = document.querySelector('#rich-convert-button');
const richExportButton = document.querySelector('#rich-export-button');
const richStatus = document.querySelector('#rich-status');
const richMarkdownOutput = document.querySelector('#rich-markdown-output');
const markdownInput = document.querySelector('#markdown-input');
const markdownConvertButton = document.querySelector('#markdown-convert-button');
const markdownExportButton = document.querySelector('#markdown-export-button');
const markdownImportStatus = document.querySelector('#markdown-import-status');
const markdownPreview = document.querySelector('#markdown-preview');
const undoButton = document.querySelector('#undo-button');
const redoButton = document.querySelector('#redo-button');
const clearButton = document.querySelector('#clear-button');
const saveDocumentButton = document.querySelector('#save-document-button');
const openDocumentInput = document.querySelector('#open-document-input');
const sourceCount = document.querySelector('#source-count');
const statsStatus = document.querySelector('#stats-status');
const statsTokens = document.querySelector('#stats-tokens');
const statsVisible = document.querySelector('#stats-visible');
const statsStyled = document.querySelector('#stats-styled');
const statsBlocks = document.querySelector('#stats-blocks');
const statsDepth = document.querySelector('#stats-depth');
const styleStatistics = document.querySelector('#style-statistics');

if (
    !sourceInput ||
    !baseStyleInput ||
    !themeInput ||
    !outputFontInput ||
    !renderedOutput ||
    !validationStatus ||
    !actionStatus ||
    !inspectionOutput ||
    !copyButton ||
    !exportButton ||
    !exportMarkdownButton ||
    !exportHtmlButton ||
    !richHtmlInput ||
    !richPasteSource ||
    !richConvertButton ||
    !richExportButton ||
    !richStatus ||
    !richMarkdownOutput ||
    !markdownInput ||
    !markdownConvertButton ||
    !markdownExportButton ||
    !markdownImportStatus ||
    !markdownPreview ||
    !undoButton ||
    !redoButton ||
    !clearButton ||
    !saveDocumentButton ||
    !openDocumentInput ||
    !sourceCount ||
    !statsStatus ||
    !statsTokens ||
    !statsVisible ||
    !statsStyled ||
    !statsBlocks ||
    !statsDepth ||
    !styleStatistics
) {
    throw new Error('Faltan elementos requeridos de la interfaz Shadow puro');
}

if (!['system', 'light', 'dark'].includes(themeInput.value)) {
    throw new Error(`Tema visual no admitido en la interfaz: ${themeInput.value}`);
}

const OUTPUT_FONT_STACKS = Object.freeze({
    sans: 'Arial, Helvetica, sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    monospace: 'ui-monospace, SFMono-Regular, Consolas, monospace'
});

for (const option of outputFontInput.options) {
    if (!Object.hasOwn(OUTPUT_FONT_STACKS, option.value)) {
        throw new Error(`Fuente de vista previa no admitida: ${option.value}`);
    }
}

if (!Object.hasOwn(OUTPUT_FONT_STACKS, outputFontInput.value)) {
    throw new Error(`Fuente de vista previa no admitida: ${outputFontInput.value}`);
}

for (const option of baseStyleInput.options) {
    if (option.value !== PLAIN_TEXT_STYLE && !MLS_VALID_STYLES.includes(option.value)) {
        throw new Error(`Estilo base no admitido en la interfaz: ${option.value}`);
    }
}

if (MLS_STATS_STYLES.some(style => !MLS_VALID_STYLES.includes(style))) {
    throw new Error('Las estadísticas incluyen un estilo no validado');
}

const styleButtons = [...document.querySelectorAll('[data-wrap-style]')];
const templateButtons = [...document.querySelectorAll('[data-template]')];
const templates = Object.freeze({
    legal: 'El <<script_bold:contrato>> firmado en <<fraktur:Madrid>> establece que…',
    academic: 'El <<bold:teorema>> demuestra que <<script_bold:a² + b² = c²>>.',
    artistic: 'La <<script_bold:belleza>> reside en los <<fraktur:detalles>>.',
    formula: 'La ecuación <<script_bold:E = mc²>> transformó la <<fraktur:física>>.'
});

for (const button of styleButtons) {
    if (!MLS_VALID_STYLES.includes(button.dataset.wrapStyle)) {
        throw new Error(`Estilo de selección no admitido: ${button.dataset.wrapStyle}`);
    }
}

for (const button of templateButtons) {
    if (!Object.hasOwn(templates, button.dataset.template)) {
        throw new Error(`Plantilla no admitida: ${button.dataset.template}`);
    }
}

let latestOutput = '';
let latestMarkdown = '';
let latestMarkdownWarnings = [];
let latestModel = null;
let latestSegments = [];
let importedHtml = '';
let documentLoadSequence = 0;
let editorRevision = 0;
const editorHistory = [sourceInput.value];
let historyIndex = 0;
let lastHistoryInput = null;
let lastHistoryAt = 0;

function updateHistoryButtons() {
    undoButton.disabled = historyIndex === 0;
    redoButton.disabled = historyIndex === editorHistory.length - 1;
}

function recordEditorState(value, inputType = null) {
    if (editorHistory[historyIndex] === value) {
        return;
    }

    const now = Date.now();
    const canGroup = ['insertText', 'deleteContentBackward', 'deleteContentForward']
        .includes(inputType);
    const canMerge = canGroup &&
        inputType === lastHistoryInput &&
        now - lastHistoryAt < 700 &&
        historyIndex === editorHistory.length - 1;

    if (canMerge) {
        editorHistory[historyIndex] = value;
    } else {
        editorHistory.splice(historyIndex + 1);
        editorHistory.push(value);
        if (editorHistory.length > 50) {
            editorHistory.shift();
        }
        historyIndex = editorHistory.length - 1;
    }

    lastHistoryInput = canGroup ? inputType : null;
    lastHistoryAt = now;
    updateHistoryButtons();
}

function restoreEditorState(value) {
    sourceInput.value = value;
    sourceInput.setSelectionRange(value.length, value.length);
    renderSource();
    sourceInput.focus();
}

function undoEdit() {
    if (historyIndex === 0) {
        return;
    }
    historyIndex--;
    lastHistoryInput = null;
    restoreEditorState(editorHistory[historyIndex]);
    updateHistoryButtons();
    setActionStatus('Cambio deshecho.', 'success');
}

function redoEdit() {
    if (historyIndex >= editorHistory.length - 1) {
        return;
    }
    historyIndex++;
    lastHistoryInput = null;
    restoreEditorState(editorHistory[historyIndex]);
    updateHistoryButtons();
    setActionStatus('Cambio rehecho.', 'success');
}

const ENCODING_WARNING = 'El texto podría contener errores de codificación previos. Revisa la fuente y ábrela como UTF-8; MAGUS no la corrige automáticamente.';

function withEncodingWarning(message, source, state) {
    if (state === 'error' || !/Ã[\u0080-\u00bf\u2018\u2019\u201c\u201d\u20ac]|Â[\u0080-\u00bf]|�/u.test(source)) {
        return message;
    }
    return [message, ENCODING_WARNING].filter(Boolean).join(' ');
}

function requireWellFormedUnicode(content) {
    if (/[\uD800-\uDFFF]/u.test(content)) {
        throw new Error('El texto contiene un sustituto Unicode aislado; corrígelo antes de copiar o exportar.');
    }
}

function setActionStatus(message, state) {
    actionStatus.textContent = withEncodingWarning(message, sourceInput.value, state);
    actionStatus.dataset.state = state;
}

function showRenderedSegments(segments) {
    const nodes = segments.map(segment => {
        const element = document.createElement('span');
        element.textContent = segment.text;
        element.dataset.kind = segment.kind;
        element.style.color = segment.color;
        if (segment.kind === 'code') {
            element.style.padding = '0.1em 0.3em';
            element.style.borderRadius = '3px';
            element.style.background = '#e5e7eb';
            element.style.fontSize = 'inherit';
            element.style.lineHeight = 'inherit';
            element.style.whiteSpace = 'pre-wrap';
        }
        return element;
    });
    renderedOutput.replaceChildren(...nodes);
    nodes.forEach((element, index) => {
        if (segments[index].kind === 'code') {
            element.style.color = getShadowCodeColor(getComputedStyle(element).color);
        }
    });
}

function updateSourceCount() {
    const count = countGraphemes(sourceInput.value);
    const formattedCount = new Intl.NumberFormat('es-ES').format(count);
    sourceCount.textContent = `${formattedCount} ${count === 1 ? 'grafema' : 'grafemas'}`;
}

function applyTheme() {
    if (themeInput.value === 'system') {
        document.documentElement.removeAttribute('data-theme');
        return;
    }
    document.documentElement.dataset.theme = themeInput.value;
}

function applyOutputFont() {
    renderedOutput.style.fontFamily = OUTPUT_FONT_STACKS[outputFontInput.value];
}

function showStatistics(stats, tokenCount) {
    const visible = stats.profile.visibleGraphemes;
    statsTokens.textContent = String(tokenCount);
    statsVisible.textContent = String(visible);
    statsStyled.textContent = String(stats.profile.styledGraphemes);
    statsBlocks.textContent = String(stats.blocks);
    statsDepth.textContent = String(stats.maxDepth);

    const formatRate = count => visible === 0
        ? '0%'
        : `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })
            .format((count / visible) * 100)}%`;
    const styles = Object.hasOwn(stats.profile.exclusiveByStyle, PLAIN_TEXT_STYLE)
        ? [PLAIN_TEXT_STYLE, ...MLS_STATS_STYLES] : MLS_STATS_STYLES;
    const items = styles.map(style => {
        const item = document.createElement('li');
        const count = stats.profile.exclusiveByStyle[style];
        item.textContent = `${style}: ${count} (${formatRate(count)})`;
        return item;
    });
    styleStatistics.replaceChildren(...items);
    statsStatus.textContent =
        'Se asigna cada grafema al estilo reconocido más interno; el contenido <code> cuenta como Monospace y se excluyen sus etiquetas.';
}

function clearStatistics() {
    statsTokens.textContent = '—';
    statsVisible.textContent = '—';
    statsStyled.textContent = '—';
    statsBlocks.textContent = '—';
    statsDepth.textContent = '—';
    styleStatistics.replaceChildren();
    statsStatus.textContent = 'Estadísticas no disponibles: corrige primero la sintaxis MLS.';
}

function renderSource() {
    editorRevision++;
    updateSourceCount();
    try {
        const engine = new ShadowEngine({
            baseStyle: baseStyleInput.value,
            baseColor: 'var(--shadow-output-color)'
        });
        const result = engine.processDocument(sourceInput.value);
        latestModel = result.model;
        latestSegments = result.segments;
        showRenderedSegments(result.segments);
        inspectionOutput.textContent = JSON.stringify({
            tokens: result.tokens,
            ast: result.ast,
            validationErrors: result.validationErrors,
            stats: result.stats
        }, null, 2);
        showStatistics(result.stats, result.tokens.filter(token => token.type !== 'EOF').length);

        const isValid = result.validationErrors.length === 0;
        latestOutput = result.output;
        latestMarkdown = result.markdown;
        latestMarkdownWarnings = result.markdownWarnings;
        copyButton.disabled = !isValid;
        exportButton.disabled = !isValid;
        exportMarkdownButton.disabled = !isValid;
        exportHtmlButton.disabled = !isValid;
        setActionStatus('', 'idle');
        validationStatus.dataset.state = isValid ? 'valid' : 'error';
        validationStatus.textContent = result.validationErrors.length
            ? result.validationErrors.join('\n')
            : 'MLS válido';
    } catch (error) {
        if (!(error instanceof MLSParseError)) {
            throw error;
        }

        renderedOutput.replaceChildren();
        inspectionOutput.textContent = '';
        clearStatistics();
        latestOutput = '';
        latestMarkdown = '';
        latestMarkdownWarnings = [];
        latestModel = null;
        latestSegments = [];
        copyButton.disabled = true;
        exportButton.disabled = true;
        exportMarkdownButton.disabled = true;
        exportHtmlButton.disabled = true;
        setActionStatus('', 'idle');
        validationStatus.dataset.state = 'error';
        validationStatus.textContent = `${error.code}: ${error.message}`;
    }
}

function wrapSelection(style) {
    const start = sourceInput.selectionStart;
    const end = sourceInput.selectionEnd;
    const prefix = `<<${style}:`;
    const selectedText = sourceInput.value.slice(start, end);
    const wrapped = `${prefix}${selectedText}>>`;
    sourceInput.value =
        sourceInput.value.slice(0, start) +
        wrapped +
        sourceInput.value.slice(end);
    recordEditorState(sourceInput.value);

    const selectionStart = start + prefix.length;
    const selectionEnd = selectionStart + selectedText.length;
    sourceInput.setSelectionRange(selectionStart, selectionEnd);
    sourceInput.focus();
    renderSource();
    setActionStatus(`Bloque ${style} insertado.`, 'success');
}

function loadTemplate(name) {
    sourceInput.value = templates[name];
    recordEditorState(sourceInput.value);
    sourceInput.setSelectionRange(sourceInput.value.length, sourceInput.value.length);
    renderSource();
    setActionStatus('Plantilla cargada en el editor.', 'success');
    sourceInput.focus();
}

function clearEditor() {
    sourceInput.value = '';
    recordEditorState(sourceInput.value);
    sourceInput.setSelectionRange(0, 0);
    richHtmlInput.value = '';
    invalidateRichOutput();
    markdownInput.value = '';
    invalidateMarkdownImport();
    renderSource();
    setActionStatus('Editor e importaciones vacíos. Deshacer solo recupera el texto MLS.', 'success');
    sourceInput.focus();
}

async function copyOutput() {
    if (copyButton.disabled) {
        return;
    }

    const clipboard = globalThis.navigator?.clipboard;
    if (!clipboard || (typeof clipboard.writeText !== 'function' &&
        !(typeof clipboard.write === 'function' && typeof globalThis.ClipboardItem === 'function'))) {
        setActionStatus('El portapapeles no está disponible en este contexto.', 'error');
        return;
    }

    try {
        requireWellFormedUnicode(latestOutput);
        if (typeof clipboard.write === 'function' && typeof globalThis.ClipboardItem === 'function') {
            const nodes = [...renderedOutput.children];
            if (nodes.length !== latestSegments.length) {
                throw new Error('La vista previa y los segmentos de copia están desincronizados');
            }
            const colors = nodes.map(node => getComputedStyle(node).color);
            const html = renderSegmentsToClipboardHtml(latestSegments, colors);
            const item = new ClipboardItem({
                'text/html': new Blob([html], { type: 'text/html' }),
                'text/plain': new Blob([latestOutput], { type: 'text/plain' })
            });
            await clipboard.write([item]);
            setActionStatus('Texto y formato copiados al portapapeles.', 'success');
            return;
        }

        await clipboard.writeText(latestOutput);
        setActionStatus('Texto copiado sin formato; este navegador no admite copiar el formato enriquecido.', 'success');
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        setActionStatus(`No se pudo copiar el texto: ${reason}`, 'error');
    }
}

function exportFile(button, content, filename, contentType, report = setActionStatus) {
    if (button.disabled) {
        return;
    }

    let objectUrl;
    let link;
    try {
        requireWellFormedUnicode(content);
        const bom = contentType.startsWith('text/plain;') || contentType.startsWith('text/markdown;')
            ? '\uFEFF' : '';
        const blob = new Blob([bom, content], { type: contentType });
        objectUrl = URL.createObjectURL(blob);
        link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.append(link);
        link.click();
        report(`Descarga ${filename} iniciada.`, 'success');
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        report(`No se pudo exportar el texto: ${reason}`, 'error');
    } finally {
        link?.remove();
        if (objectUrl) {
            setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
        }
    }
}

function exportOutput() {
    exportFile(exportButton, latestOutput, 'magus-shadow.txt', 'text/plain;charset=utf-8');
}

function saveDocument() {
    try {
        const content = serializeShadowDocument(sourceInput.value, baseStyleInput.value);
        exportFile(saveDocumentButton, content, 'magus-shadow.magus.json', 'application/json;charset=utf-8');
    } catch (error) {
        setActionStatus(`No se pudo guardar el documento: ${error instanceof Error ? error.message : String(error)}`, 'error');
    }
}

async function openDocument() {
    const file = openDocumentInput.files?.[0];
    if (!file) return;
    const sequence = ++documentLoadSequence;
    const previousRevision = editorRevision;
    try {
        const document = parseShadowDocument(new TextDecoder('utf-8', { fatal: true })
            .decode(await file.arrayBuffer()));
        if (sequence !== documentLoadSequence) return;
        if (editorRevision !== previousRevision) {
            throw new Error('El editor cambió durante la lectura; vuelve a seleccionar el archivo');
        }
        if (document.source.includes('\r')) {
            throw new Error('El archivo contiene retornos de carro que el editor no puede conservar');
        }
        sourceInput.value = document.source;
        baseStyleInput.value = document.presentation.baseStyle;
        recordEditorState(sourceInput.value);
        sourceInput.setSelectionRange(sourceInput.value.length, sourceInput.value.length);
        renderSource();
        setActionStatus('Documento MLS 1.001 abierto. Deshacer solo recupera el texto MLS, no el estilo base.', 'success');
        sourceInput.focus();
    } catch (error) {
        if (sequence === documentLoadSequence) {
            setActionStatus(`No se pudo abrir el documento: ${error instanceof Error ? error.message : String(error)}`, 'error');
        }
    } finally {
        if (sequence === documentLoadSequence) openDocumentInput.value = '';
    }
}

function exportMarkdown() {
    exportFile(exportMarkdownButton, latestMarkdown, 'magus-shadow.md', 'text/markdown;charset=utf-8',
        (message, state) => setActionStatus(
            state === 'success' && latestMarkdownWarnings.length
                ? `${message} ${latestMarkdownWarnings.join(' ')}` : message, state));
}

function exportHtml() {
    if (exportHtmlButton.disabled || !latestModel) return;
    try {
        const result = renderDocument(latestModel, 'html', { baseStyle: baseStyleInput.value });
        exportFile(exportHtmlButton, result.content, 'magus-shadow.html', 'text/html;charset=utf-8',
            (message, state) => setActionStatus(
                state === 'success' && result.warnings.length
                    ? `${message} ${result.warnings.join(' ')}` : message, state));
    } catch (error) {
        setActionStatus(`No se pudo exportar el HTML: ${error instanceof Error ? error.message : String(error)}`, 'error');
    }
}

function setRichStatus(message, state) {
    richStatus.textContent = withEncodingWarning(message, richHtmlInput.value, state);
    richStatus.dataset.state = state;
}

function invalidateRichOutput() {
    richMarkdownOutput.value = '';
    richExportButton.disabled = true;
    setRichStatus('', 'idle');
}

function convertRichInput() {
    invalidateRichOutput();
    try {
        const { model, warnings } = importHTMLDocument(richHtmlInput.value, document);
        const rendered = renderDocument(model, 'markdown');
        const output = rendered.content;
        richMarkdownOutput.value = output;
        richExportButton.disabled = !output;
        const warningText = [...warnings, ...rendered.warnings].join(' ');
        setRichStatus(output
            ? `Conversión completada.${warningText ? ` ${warningText}` : ''}`
            : `No se encontró texto para exportar.${warningText ? ` ${warningText}` : ''}`,
        output ? 'success' : 'error');
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        setRichStatus(`No se pudo importar el HTML: ${reason}`, 'error');
    }
}

function setMarkdownImportStatus(message, state) {
    markdownImportStatus.textContent = withEncodingWarning(message, markdownInput.value, state);
    markdownImportStatus.dataset.state = state;
}

function invalidateMarkdownImport() {
    importedHtml = '';
    markdownPreview.srcdoc = '';
    markdownExportButton.disabled = true;
    setMarkdownImportStatus('', 'idle');
}

function convertMarkdownInput() {
    invalidateMarkdownImport();
    if (!markdownInput.value.trim()) {
        setMarkdownImportStatus('Introduce Markdown para convertir.', 'error');
        return;
    }
    try {
        const { model, warnings } = importMarkdownDocument(markdownInput.value, globalThis.marked?.lexer);
        const rendered = renderDocument(model, 'html');
        importedHtml = rendered.content;
        markdownPreview.srcdoc = importedHtml;
        markdownExportButton.disabled = false;
        const warningText = [...warnings, ...rendered.warnings].join(' ');
        setMarkdownImportStatus(`Conversión completada.${warningText ? ` ${warningText}` : ''}`, 'success');
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        setMarkdownImportStatus(`No se pudo convertir el Markdown: ${reason}`, 'error');
    }
}

markdownInput.addEventListener('input', invalidateMarkdownImport);
markdownConvertButton.addEventListener('click', convertMarkdownInput);
markdownExportButton.addEventListener('click', () =>
    exportFile(markdownExportButton, importedHtml, 'magus-desde-markdown.html',
        'text/html;charset=utf-8', setMarkdownImportStatus));

richHtmlInput.addEventListener('input', invalidateRichOutput);
richHtmlInput.addEventListener('paste', event => {
    if (richPasteSource.checked) {
        event.preventDefault();
        const text = event.clipboardData?.getData('text/plain');
        if (!text) {
            setRichStatus('El portapapeles no contiene código HTML como texto.', 'error');
            return;
        }
        richHtmlInput.setRangeText(text, richHtmlInput.selectionStart, richHtmlInput.selectionEnd, 'end');
        invalidateRichOutput();
        setRichStatus('Código HTML pegado. Pulsa Convertir a Markdown.', 'idle');
        return;
    }
    const html = event.clipboardData?.getData('text/html');
    if (!html) return;
    event.preventDefault();
    richHtmlInput.setRangeText(html, richHtmlInput.selectionStart, richHtmlInput.selectionEnd, 'end');
    invalidateRichOutput();
    setRichStatus('HTML enriquecido pegado. Pulsa Convertir a Markdown.', 'idle');
});
richConvertButton.addEventListener('click', convertRichInput);
richExportButton.addEventListener('click', () =>
    exportFile(richExportButton, richMarkdownOutput.value, 'magus-importado.md',
        'text/markdown;charset=utf-8', setRichStatus));

sourceInput.addEventListener('input', event => {
    recordEditorState(sourceInput.value, event?.inputType);
    renderSource();
});
sourceInput.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey)) {
        return;
    }
    const key = event.key.toLowerCase();
    if ((key === 'z' && event.shiftKey) || key === 'y') {
        event.preventDefault();
        redoEdit();
    } else if (key === 'z') {
        event.preventDefault();
        undoEdit();
    }
});
baseStyleInput.addEventListener('change', renderSource);
themeInput.addEventListener('change', applyTheme);
outputFontInput.addEventListener('change', applyOutputFont);
copyButton.addEventListener('click', copyOutput);
exportButton.addEventListener('click', exportOutput);
exportMarkdownButton.addEventListener('click', exportMarkdown);
exportHtmlButton.addEventListener('click', exportHtml);
undoButton.addEventListener('click', undoEdit);
redoButton.addEventListener('click', redoEdit);
clearButton.addEventListener('click', clearEditor);
saveDocumentButton.addEventListener('click', saveDocument);
openDocumentInput.addEventListener('change', openDocument);
styleButtons.forEach(button => {
    button.addEventListener('click', () => wrapSelection(button.dataset.wrapStyle));
});
templateButtons.forEach(button => {
    button.addEventListener('click', () => loadTemplate(button.dataset.template));
});
applyTheme();
applyOutputFont();
updateHistoryButtons();
renderSource();
