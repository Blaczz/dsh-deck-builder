/** Pure deck-generation tests: splitting, rendering, self-containment. */
import { describe, expect, it } from 'vitest'
import {
  defaultOutputPath, escapeHtml, renderBlocks, renderDeck, renderInline, slugify, splitSlides,
} from '../src/deck.ts'
import { THEMES } from '../src/theme.ts'

describe('slugify / paths', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('My Deck Title')).toBe('my-deck-title')
    expect(slugify('  Hello, World!  ')).toBe('hello-world')
  })

  it('falls back to "deck" for non-ASCII-only titles', () => {
    expect(slugify('演示文稿')).toBe('deck')
    expect(defaultOutputPath('Q1 Review')).toBe('deck-q1-review.html')
  })
})

describe('escapeHtml', () => {
  it('escapes the four dangerous characters', () => {
    expect(escapeHtml('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;')
  })
})

describe('renderInline', () => {
  it('renders code, bold, italic, links and images', () => {
    expect(renderInline('**bold** and *italic* and `code`'))
      .toBe('<strong>bold</strong> and <em>italic</em> and <code>code</code>')
    expect(renderInline('[link](https://x.dev)'))
      .toBe('<a href="https://x.dev" target="_blank" rel="noopener">link</a>')
    expect(renderInline('![alt](img.png)')).toContain('<img src="img.png" alt="alt">')
  })

  it('escapes raw HTML before adding markup', () => {
    expect(renderInline('<script>alert(1)</script>')).not.toContain('<script>')
  })
})

describe('renderBlocks', () => {
  it('renders headings, lists, code fences, quotes and paragraphs', () => {
    const html = renderBlocks([
      '# Title',
      '',
      'A paragraph with **bold**.',
      '',
      '- one',
      '- two',
      '',
      '1. first',
      '2. second',
      '',
      '> quoted text',
      '',
      '```ts',
      'const x = 1',
      '```',
    ].join('\n'))
    expect(html).toContain('<h1>Title</h1>')
    expect(html).toContain('<p>A paragraph with <strong>bold</strong>.</p>')
    expect(html).toContain('<ul>')
    expect(html).toContain('<li>one</li>')
    expect(html).toContain('<ol>')
    expect(html).toContain('<li>first</li>')
    expect(html).toContain('<blockquote>')
    expect(html).toContain('<pre><code class="language-ts">const x = 1</code></pre>')
  })
})

describe('splitSlides', () => {
  it('splits on horizontal rules', () => {
    const slides = splitSlides('# One\ncontent\n\n---\n\n# Two\nmore', 'horizontal')
    expect(slides).toHaveLength(2)
    expect(slides[0]!.title).toBe('One')
    expect(slides[1]!.title).toBe('Two')
  })

  it('falls back to headings when no rules exist', () => {
    const slides = splitSlides('# One\ncontent\n\n## Two\nmore', 'horizontal')
    expect(slides).toHaveLength(2)
    expect(slides[0]!.title).toBe('One')
    expect(slides[1]!.title).toBe('Two')
  })

  it('splits on headings in heading mode', () => {
    const slides = splitSlides('# A\nx\n## B\ny\n### C\nz', 'heading')
    expect(slides).toHaveLength(2) // H3 is not a slide boundary
  })

  it('returns a single slide when there is nothing to split', () => {
    const slides = splitSlides('just a paragraph', 'horizontal')
    expect(slides).toHaveLength(1)
    expect(slides[0]!.title).toBeNull()
  })
})

describe('renderDeck', () => {
  const slides = splitSlides('# Alpha\nbody\n\n---\n\n# Beta\nmore', 'horizontal')

  it('embeds every slide and the title', () => {
    const html = renderDeck({ title: 'My Deck', theme: 'deepseek', slides })
    expect(html).toContain('<title>My Deck</title>')
    expect(html).toContain('<h1>Alpha</h1>')
    expect(html).toContain('<h1>Beta</h1>')
    expect(html).toContain('2') // slide counter
  })

  it('is self-contained (no external asset URLs)', () => {
    const html = renderDeck({ title: 'D', theme: 'light', slides })
    expect(html).not.toMatch(/src="https?:\/\//)
    expect(html).not.toMatch(/href="https?:\/\//)
    expect(html).not.toContain('@import')
  })

  it('injects the selected theme variables', () => {
    for (const theme of THEMES) {
      const html = renderDeck({ title: 'T', theme: theme.id, slides })
      expect(html).toContain(`:root{${theme.vars}}`)
    }
  })

  it('escapes the title', () => {
    const html = renderDeck({ title: '<script>', theme: 'dark', slides })
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toContain('<title><script>')
  })
})
