/**
 * Pure deck-generation logic: markdown → slides → a single self-contained
 * HTML presentation. No network, no external assets, no DOM — fully
 * unit-testable. The Host half only wires this into a `deck_build` tool.
 */
import { getTheme } from "./theme.js";
/* ------------------------------------------------------------------ */
/* Text helpers                                                       */
/* ------------------------------------------------------------------ */
export function escapeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
/** Lowercase ASCII slug for a filename (falls back to 'deck'). */
export function slugify(title) {
    const ascii = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return (ascii || 'deck').slice(0, 60);
}
export function defaultOutputPath(title) {
    return `deck-${slugify(title)}.html`;
}
/* ------------------------------------------------------------------ */
/* Markdown → HTML                                                    */
/* ------------------------------------------------------------------ */
/** Render inline spans: code, images, links, bold, italic (after escaping). */
export function renderInline(text) {
    let html = escapeHtml(text);
    // inline code first (no further processing inside)
    html = html.replace(/`([^`]+)`/g, (_m, code) => `<code>${code}</code>`);
    // images ![alt](src)
    html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt, src) => `<img src="${src}" alt="${alt}">`);
    // links [text](url)
    html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, txt, url) => `<a href="${url}" target="_blank" rel="noopener">${txt}</a>`);
    // bold
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    // italic (single * / _)
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    html = html.replace(/(^|[^_])_([^_]+)_(?!_)/g, '$1<em>$2</em>');
    return html;
}
/** Whether a line begins a new block (used to delimit paragraphs). */
function isBlockStart(line) {
    return /^(#{1,6}\s|```|>\s?|[-*+]\s|\d+\.\s|-{3,}\s*$|\*{3,}\s*$|_{3,}\s*$)/.test(line);
}
/** Render block-level markdown (headings, lists, code, quotes, paragraphs). */
export function renderBlocks(markdown) {
    const lines = markdown.replace(/\r\n/g, '\n').split('\n');
    const html = [];
    let i = 0;
    let inCode = false;
    let codeLang = '';
    let codeLines = [];
    let listType = null;
    const flushList = () => {
        if (listType !== null) {
            html.push(`</${listType}>`);
            listType = null;
        }
    };
    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();
        if (!inCode && /^```/.test(trimmed)) {
            flushList();
            inCode = true;
            codeLang = trimmed.slice(3).trim();
            codeLines = [];
            i += 1;
            continue;
        }
        if (inCode) {
            if (/^```/.test(trimmed)) {
                const langAttr = codeLang === '' ? '' : ` class="language-${escapeHtml(codeLang)}"`;
                html.push(`<pre><code${langAttr}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
                inCode = false;
            }
            else {
                codeLines.push(line);
            }
            i += 1;
            continue;
        }
        if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(trimmed)) {
            flushList();
            html.push('<hr>');
            i += 1;
            continue;
        }
        const heading = /^(#{1,6})\s+(.*)$/.exec(line);
        if (heading !== null) {
            flushList();
            html.push(`<h${heading[1].length}>${renderInline(heading[2])}</h${heading[1].length}>`);
            i += 1;
            continue;
        }
        if (/^>\s?/.test(line)) {
            flushList();
            const quote = [];
            while (i < lines.length && /^>\s?/.test(lines[i])) {
                quote.push(lines[i].replace(/^>\s?/, ''));
                i += 1;
            }
            html.push(`<blockquote>${renderBlocks(quote.join('\n'))}</blockquote>`);
            continue;
        }
        if (/^[-*+]\s+/.test(line)) {
            if (listType !== 'ul') {
                flushList();
                html.push('<ul>');
                listType = 'ul';
            }
            html.push(`<li>${renderInline(line.replace(/^[-*+]\s+/, ''))}</li>`);
            i += 1;
            continue;
        }
        if (/^\d+\.\s+/.test(line)) {
            if (listType !== 'ol') {
                flushList();
                html.push('<ol>');
                listType = 'ol';
            }
            html.push(`<li>${renderInline(line.replace(/^\d+\.\s+/, ''))}</li>`);
            i += 1;
            continue;
        }
        if (trimmed === '') {
            flushList();
            i += 1;
            continue;
        }
        // Paragraph: gather consecutive text lines.
        flushList();
        const para = [trimmed];
        i += 1;
        while (i < lines.length && lines[i].trim() !== '' && !isBlockStart(lines[i])) {
            para.push(lines[i].trim());
            i += 1;
        }
        html.push(`<p>${renderInline(para.join(' '))}</p>`);
    }
    if (inCode)
        html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
    flushList();
    return html.join('\n');
}
/* ------------------------------------------------------------------ */
/* Slide splitting                                                    */
/* ------------------------------------------------------------------ */
/** Extract an H1/H2 title from the first line of a slide, leaving the rest as body. */
function extractTitle(slide) {
    const trimmed = slide.trim();
    const match = /^#\s+([^\n]+)/.exec(trimmed) ?? /^##\s+([^\n]+)/.exec(trimmed);
    if (match !== null) {
        return { title: match[1].trim(), content: trimmed.slice(match[0].length).trim() };
    }
    return { title: null, content: trimmed };
}
function splitByHorizontal(markdown) {
    return markdown
        .split(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/m)
        .map(extractTitle)
        .filter(slide => slide.title !== null || slide.content !== '');
}
function splitByHeading(markdown) {
    const lines = markdown.replace(/\r\n/g, '\n').split('\n');
    const chunks = [];
    let current = [];
    for (const line of lines) {
        if (/^#{1,2}\s+/.test(line) && current.length > 0) {
            chunks.push(current.join('\n'));
            current = [line];
        }
        else {
            current.push(line);
        }
    }
    if (current.length > 0)
        chunks.push(current.join('\n'));
    return chunks.map(extractTitle).filter(slide => slide.title !== null || slide.content !== '');
}
/**
 * Split markdown into slides. `horizontal` splits on `---` / `***` / `___`
 * rules and falls back to H1/H2 headings when no rules exist; `heading`
 * always splits on H1/H2 headings.
 */
export function splitSlides(markdown, mode = 'horizontal') {
    const normalized = markdown.replace(/\r\n/g, '\n');
    if (mode === 'heading')
        return splitByHeading(normalized);
    const horizontal = splitByHorizontal(normalized);
    if (horizontal.length > 1)
        return horizontal;
    const byHeading = splitByHeading(normalized);
    if (byHeading.length > 1)
        return byHeading;
    return [{ title: null, content: normalized.trim() }];
}
/* ------------------------------------------------------------------ */
/* Full document                                                      */
/* ------------------------------------------------------------------ */
const STYLESHEET = `
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { height: 100%; }
body {
  background: var(--bg);
  color: var(--fg);
  font-family: var(--heading-font);
  line-height: 1.6;
  overflow: hidden;
}
#deck { height: 100%; }
.slide {
  display: none;
  flex-direction: column;
  justify-content: center;
  gap: 0.6em;
  min-height: 100%;
  padding: 8vh 9vw;
  font-size: clamp(18px, 2.6vw, 34px);
}
.slide.active { display: flex; }
.slide h1 { font-size: clamp(32px, 5vw, 64px); color: var(--accent); margin-bottom: 0.25em; }
.slide h2 { font-size: clamp(26px, 4vw, 48px); color: var(--accent-2); margin-top: 0.4em; }
.slide h3, .slide h4 { margin-top: 0.3em; }
.slide p { max-width: 42ch; }
.slide ul, .slide ol { padding-left: 1.4em; display: grid; gap: 0.35em; }
.slide code { background: var(--code-bg); padding: 0.08em 0.4em; border-radius: 6px; font-family: "Cascadia Code", Consolas, monospace; font-size: 0.85em; }
.slide pre { background: var(--code-bg); border: 1px solid var(--border); border-radius: 12px; padding: 0.9em 1em; overflow: auto; box-shadow: var(--shadow); }
.slide pre code { background: none; padding: 0; }
.slide blockquote { border-left: 4px solid var(--accent); padding-left: 0.9em; color: var(--muted); }
.slide img { max-width: 100%; border-radius: 12px; }
.slide a { color: var(--accent-2); }
.slide hr { border: none; border-top: 2px solid var(--border); margin: 0.4em 0; }
.counter {
  position: fixed;
  right: 18px;
  bottom: 14px;
  color: var(--muted);
  font-size: 13px;
  opacity: 0.8;
}
@media print {
  body { overflow: visible; }
  #deck { height: auto; }
  .slide { display: block; min-height: 0; page-break-after: always; padding: 4vh 6vw; }
  .counter { display: none; }
}
`.trim();
const SCRIPT = `
(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  if (slides.length === 0) return;
  var current = 0;
  var counter = document.getElementById('current');
  function show(n) {
    slides[current].classList.remove('active');
    current = (n + slides.length) % slides.length;
    slides[current].classList.add('active');
    if (counter) counter.textContent = String(current + 1);
  }
  show(0);
  window.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' ') show(current + 1);
    else if (event.key === 'ArrowLeft' || event.key === 'PageUp') show(current - 1);
    else if (event.key === 'Home') show(0);
    else if (event.key === 'End') show(slides.length - 1);
    else if (event.key === 'f' || event.key === 'F') {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    }
  });
})();
`.trim();
/** Render the complete self-contained HTML document. */
export function renderDeck(options) {
    const theme = getTheme(options.theme);
    const slidesHtml = options.slides.map(slide => {
        const title = slide.title !== null ? `<h1>${renderInline(slide.title)}</h1>` : '';
        return `<section class="slide">${title}${renderBlocks(slide.content)}</section>`;
    }).join('\n');
    const footer = options.footer ?? '';
    return `<!doctype html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(options.title)}</title>
<style>
:root{${theme.vars}}
${STYLESHEET}
</style>
</head>
<body>
<main id="deck">
${slidesHtml}
</main>
${footer ? `<footer class="counter">${escapeHtml(footer)}</footer>` : ''}
<footer class="counter"><span id="current">1</span> / ${options.slides.length}</footer>
<script>${SCRIPT}</script>
</body>
</html>
`;
}
