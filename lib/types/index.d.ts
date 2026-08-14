import type { Context } from '@deepseek-ai/cordis';
export { defaultOutputPath, escapeHtml, renderBlocks, renderDeck, renderInline, slugify, splitSlides } from './deck.ts';
export type { DeckOptions, Slide, SplitMode } from './deck.ts';
export { THEMES } from './theme.ts';
export type { Theme, ThemeId } from './theme.ts';
export declare const name = "deck-builder";
export declare const inject: string[];
export declare function apply(ctx: Context): void;
