/** Manifest contract tests: the package must satisfy the DSH bundle contract. */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { load as parseYaml } from 'js-yaml'
import rawPkg from '../package.json' with { type: 'json' }

const ROOT = resolve(import.meta.dirname, '..')

interface PackageManifest {
  name: string
  files: string[]
  exports?: Record<string, string | { types?: string; default?: string }>
  dsh?: { bundle?: { patch?: string }; client?: { platform?: string } }
}

const pkg = rawPkg as PackageManifest

describe('package manifest', () => {
  it('declares the bundle patch', () => {
    expect(pkg.dsh?.bundle?.patch).toBe('./cordis.patch.yml')
  })

  it('is a host-only tool plugin (no client half)', () => {
    expect(pkg.dsh?.client).toBeUndefined()
  })

  it('exports the patch', () => {
    expect(pkg.exports?.['./cordis.patch.yml']).toBe('./cordis.patch.yml')
  })

  it('files list covers the runtime artifacts', () => {
    for (const file of ['lib', 'cordis.patch.yml', 'README.md', 'LICENSE']) {
      expect(pkg.files).toContain(file)
    }
  })
})

describe('cordis.patch.yml', () => {
  const patch = parseYaml(readFileSync(resolve(ROOT, 'cordis.patch.yml'), 'utf8')) as unknown

  it('is a top-level array with one insert entry pointing at this package', () => {
    expect(Array.isArray(patch)).toBe(true)
    const entry = (patch as Array<{ insert?: Array<{ id?: string; name?: string }> }>)[0]
    expect(entry?.insert?.[0]?.id).toBe('deck-builder')
    expect(entry?.insert?.[0]?.name).toBe(pkg.name)
  })
})
