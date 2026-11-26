import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * Source-level guards for the modal and responsive contracts that the browser
 * harness asserts on rendered pages. They keep a refactor from quietly
 * reintroducing a hand-built overlay or an overflowing field pair.
 */
const dialog = readFileSync(
  new URL('../../src/components/Dialog.tsx', import.meta.url),
  'utf8',
)
const actionBar = readFileSync(
  new URL('../../src/components/ActionBar.tsx', import.meta.url),
  'utf8',
)
const base = readFileSync(
  new URL('../../src/styles/base.css', import.meta.url),
  'utf8',
)
const landing = readFileSync(
  new URL('../../src/pages/Landing.tsx', import.meta.url),
  'utf8',
)
const landingCss = readFileSync(
  new URL('../../src/styles/landing.css', import.meta.url),
  'utf8',
)

describe('modal dialog contract', () => {
  it('uses the native modal dialog instead of a hand-built overlay', () => {
    expect(dialog).toContain('<dialog')
    expect(dialog).toContain('showModal()')
    expect(dialog).not.toContain('role="dialog"')
    expect(dialog).not.toContain('aria-modal')
    expect(dialog).not.toContain('FOCUSABLE')
  })

  it('contains scrolling inside the dialog and its backdrop', () => {
    expect(base).toMatch(/\.dialog:modal\s*\{[^}]*overscroll-behavior:\s*contain/s)
    expect(base).toMatch(/\.dialog::backdrop\s*\{[^}]*overscroll-behavior:\s*contain/s)
    expect(base).toMatch(/\.dialog::backdrop\s*\{[^}]*overflow:\s*hidden/s)
  })
})

describe('responsive layout contract', () => {
  it('echoes the primary action in a fixed bar only below 900px', () => {
    expect(actionBar).toContain('role="region"')
    expect(base).toMatch(/\.action-bar\s*\{\s*display:\s*none/s)
    expect(base).toMatch(
      /@media \(max-width: 900px\)[^@]*?\.action-bar\s*\{[^}]*position:\s*fixed/s,
    )
  })

  it('lets paired fields shrink instead of overflowing a narrow card', () => {
    expect(base).toMatch(
      /\.field-grid\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fit, minmax\(140px, 1fr\)\)/s,
    )
  })

  it('shows one set of review actions at a time', () => {
    expect(base).toMatch(
      /@media \(max-width: 900px\)[^@]*?\.card--mirrored-actions\s*\{\s*display:\s*none/s,
    )
  })
})

describe('landing page contract', () => {
  it('uses Slotly tokens instead of a separate landing theme', () => {
    expect(landing).not.toContain('data-theme="newsprint"')
    expect(landingCss).not.toContain('[data-theme')
    expect(landingCss).not.toMatch(/body:has\(\.landing\)\s*\{[^}]*overflow-x:\s*clip/s)
    expect(landingCss).toMatch(/@media\s*\(forced-colors:\s*active\)/)
  })

  it('disambiguates per-service booking links and reuses startup public data', () => {
    expect(landing).toContain('usePublicData()')
    expect(landing).not.toContain('listServices()')
    expect(landing).toMatch(/Book this service[\s\S]*visually-hidden[\s\S]*service\.name/)
  })
})
