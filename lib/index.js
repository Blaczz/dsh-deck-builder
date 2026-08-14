/**
 * Host half of the deck-builder plugin: registers the `deck_build` tool.
 * All generation logic lives in the pure ./deck.ts module.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { defaultOutputPath, renderDeck, splitSlides } from "./deck.js";
import { THEMES } from "./theme.js";
export { defaultOutputPath, escapeHtml, renderBlocks, renderDeck, renderInline, slugify, splitSlides } from "./deck.js";
export { THEMES } from "./theme.js";
export const name = 'deck-builder';
export const inject = ['tools'];
export function apply(ctx) {
    ctx.tools.register(defineTool({
        name: 'deck_build',
        description: 'Convert Markdown into a self-contained HTML presentation (slides). Separate slides with a line of --- (or *** / ___); otherwise H1/H2 headings become slide boundaries. Pick a theme; the result is a single HTML file the user opens in a browser (arrow keys to navigate, f for fullscreen).',
        parameters: {
            markdown: { type: 'string', required: true, description: 'Markdown content to convert into slides.' },
            title: { type: 'string', description: 'Deck title. Defaults to the first H1/H2 heading, or "Deck".' },
            theme: { type: 'string', enum: ['deepseek', 'light', 'dark'], description: 'Color theme. Default "deepseek".' },
            outputPath: { type: 'string', description: 'Output file path (absolute, or relative to the workspace). Defaults to deck-<slug>.html.' },
            footer: { type: 'string', description: 'Optional footer text shown in the corner.' },
        },
        output: {
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    path: { type: 'string', required: true },
                    slideCount: { type: 'number', required: true },
                    bytes: { type: 'number', required: true },
                    title: { type: 'string', required: true },
                },
            },
            render: (_args, value) => [{
                    type: 'text',
                    text: `Generated ${value.slideCount} slide(s) → ${value.path} (${value.bytes} bytes). Open the file in a browser; use ←/→ to navigate and f for fullscreen.`,
                }],
        },
        async execute(args) {
            const theme = (args.theme ?? 'deepseek');
            if (!THEMES.some(candidate => candidate.id === theme)) {
                throw new Error(`unknown theme ${JSON.stringify(args.theme)}; expected one of deepseek, light, dark`);
            }
            const slides = splitSlides(args.markdown, 'horizontal');
            if (slides.length === 0)
                throw new Error('markdown produced no slides');
            const title = args.title ?? slides.find(slide => slide.title !== null)?.title ?? 'Deck';
            const html = renderDeck({ title, theme, slides, footer: args.footer });
            const outputPath = resolve(process.cwd(), args.outputPath ?? defaultOutputPath(title));
            writeFileSync(outputPath, html, 'utf8');
            return { path: outputPath, slideCount: slides.length, bytes: Buffer.byteLength(html, 'utf8'), title };
        },
    }));
}
