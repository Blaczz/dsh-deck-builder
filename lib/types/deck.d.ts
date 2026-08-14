/**
 * Pure deck-generation logic: markdown → slides → a single self-contained
 * HTML presentation. No network, no external assets, no DOM — fully
 * unit-testable. The Host half only wires this into a `deck_build` tool.
 */
import { type ThemeId } from './theme.ts';
export type SplitMode = 'horizontal' | 'heading';
export interface Slide {
    title: string | null;
    /** Remaining markdown body (the title line, if any, is removed). */
    content: string;
}
export interface DeckOptions {
    title: string;
    theme: ThemeId;
    slides: Slide[];
    footer?: string;
}
export declare function escapeHtml(text: string): string;
/** Lowercase ASCII slug for a filename (falls back to 'deck'). */
export declare function slugify(title: string): string;
export declare function defaultOutputPath(title: string): string;
/** Render inline spans: code, images, links, bold, italic (after escaping). */
export declare function renderInline(text: string): string;
/** Render block-level markdown (headings, lists, code, quotes, paragraphs). */
export declare function renderBlocks(markdown: string): string;
/**
 * Split markdown into slides. `horizontal` splits on `---` / `***` / `___`
 * rules and falls back to H1/H2 headings when no rules exist; `heading`
 * always splits on H1/H2 headings.
 */
export declare function splitSlides(markdown: string, mode?: SplitMode): Slide[];
/** Render the complete self-contained HTML document. */
export declare function renderDeck(options: DeckOptions): string;
