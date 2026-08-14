/**
 * Theme tokens for the deck. Each theme is a set of CSS custom properties
 * inlined into the generated document — no external stylesheet, no network.
 */
export type ThemeId = 'light' | 'dark' | 'deepseek'

export interface Theme {
  id: ThemeId
  label: { zh: string; en: string }
  /** CSS custom-property declarations (without the wrapping selector). */
  vars: string
}

const DEEPSEEK_VARS = [
  '--bg: #0e1117;',
  '--fg: #e6e9ef;',
  '--muted: #9aa4b2;',
  '--accent: #4d6bfe;',
  '--accent-2: #4deeea;',
  '--card: #171b24;',
  '--code-bg: #1e2430;',
  '--border: rgba(255,255,255,0.12);',
  '--shadow: 0 8px 40px rgba(0,0,0,0.45);',
  '--heading-font: "Segoe UI", system-ui, -apple-system, sans-serif;',
].join('')

const LIGHT_VARS = [
  '--bg: #ffffff;',
  '--fg: #1a1d23;',
  '--muted: #5b6470;',
  '--accent: #3b5bdb;',
  '--accent-2: #0ca678;',
  '--card: #f5f6f8;',
  '--code-bg: #eef1f5;',
  '--border: rgba(0,0,0,0.10);',
  '--shadow: 0 8px 40px rgba(0,0,0,0.10);',
  '--heading-font: "Segoe UI", system-ui, -apple-system, sans-serif;',
].join('')

const DARK_VARS = [
  '--bg: #101014;',
  '--fg: #e8e8ea;',
  '--muted: #a0a0aa;',
  '--accent: #8b5cf6;',
  '--accent-2: #22d3ee;',
  '--card: #1a1a20;',
  '--code-bg: #22222a;',
  '--border: rgba(255,255,255,0.10);',
  '--shadow: 0 8px 40px rgba(0,0,0,0.5);',
  '--heading-font: "Segoe UI", system-ui, -apple-system, sans-serif;',
].join('')

export const THEMES: readonly Theme[] = [
  { id: 'deepseek', label: { zh: 'DeepSeek 蓝', en: 'DeepSeek' }, vars: DEEPSEEK_VARS },
  { id: 'light', label: { zh: '明亮', en: 'Light' }, vars: LIGHT_VARS },
  { id: 'dark', label: { zh: '暗色', en: 'Dark' }, vars: DARK_VARS },
]

export function getTheme(id: ThemeId): Theme {
  return THEMES.find(theme => theme.id === id) ?? THEMES[0]!
}
