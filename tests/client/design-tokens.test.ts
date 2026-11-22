import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * Guards the documented token board against contrast regressions. The browser
 * audit still checks rendered pages; this keeps the source tokens honest.
 */
const css = readFileSync(
  new URL('../../src/styles/tokens.css', import.meta.url),
  'utf8',
)

function token(name: string): string {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))
  if (!match) throw new Error(`Token --${name} is missing or not a hex colour.`)
  return match[1]
}

interface Rgb {
  r: number
  g: number
  b: number
}

function rgb(hex: string): Rgb {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16) / 255,
    g: Number.parseInt(hex.slice(3, 5), 16) / 255,
    b: Number.parseInt(hex.slice(5, 7), 16) / 255,
  }
}

function channel(value: number): number {
  return value <= 0.03928
    ? value / 12.92
    : ((value + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const { r, g, b } = rgb(hex)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground)
  const b = luminance(background)
  const lighter = Math.max(a, b)
  const darker = Math.min(a, b)
  return (lighter + 0.05) / (darker + 0.05)
}

function expectContrast(
  foreground: string,
  background: string,
  minimum: number,
): void {
  expect(
    contrast(token(foreground), token(background)),
    `${foreground} on ${background}`,
  ).toBeGreaterThanOrEqual(minimum)
}

describe('design tokens', () => {
  it('keeps body text readable on the canvas', () => {
    expectContrast('color-text', 'color-canvas', 4.5)
    expectContrast('color-text-secondary', 'color-canvas', 4.5)
    expectContrast('color-text-muted', 'color-canvas', 4.5)
  })

  it('keeps text readable on white surfaces', () => {
    expectContrast('color-text', 'color-surface', 4.5)
    expectContrast('color-text-muted', 'color-surface', 4.5)
    expectContrast('color-placeholder', 'color-surface', 4.5)
    expectContrast('color-navy', 'color-surface', 4.5)
  })

  it('keeps control boundaries and focus rings at 3:1', () => {
    expectContrast('color-border-strong', 'color-surface', 3)
    expectContrast('color-focus', 'color-surface', 3)
    expectContrast('color-focus', 'color-canvas', 3)
  })

  it('keeps status text readable on its matched background', () => {
    expectContrast('status-pending-text', 'status-pending-bg', 4.5)
    expectContrast('status-confirmed-text', 'status-confirmed-bg', 4.5)
    expectContrast('status-rejected-text', 'status-rejected-bg', 4.5)
    expectContrast('status-cancelled-text', 'status-cancelled-bg', 4.5)
  })

  it('keeps feedback text readable on its matched background', () => {
    expectContrast('color-error-text', 'color-error-bg', 4.5)
    expectContrast('color-warning-text', 'color-warning-bg', 4.5)
    expectContrast('color-info-text', 'color-info-bg', 4.5)
  })

  it('keeps primary button text readable', () => {
    expect(contrast('#ffffff', token('color-navy'))).toBeGreaterThanOrEqual(4.5)
  })
})
