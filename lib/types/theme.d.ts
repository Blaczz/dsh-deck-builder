/**
 * Theme tokens for the deck. Each theme is a set of CSS custom properties
 * inlined into the generated document — no external stylesheet, no network.
 */
export type ThemeId = 'light' | 'dark' | 'deepseek';
export interface Theme {
    id: ThemeId;
    label: {
        zh: string;
        en: string;
    };
    /** CSS custom-property declarations (without the wrapping selector). */
    vars: string;
}
export declare const THEMES: readonly Theme[];
export declare function getTheme(id: ThemeId): Theme;
