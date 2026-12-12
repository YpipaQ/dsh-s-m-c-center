/**
 * Folding a description onto one catalog line.
 *
 * Three modules carried their own copy of this and had drifted — two used
 * `...`, one used `…` — so the same skill could render differently depending on
 * which surface printed it. dsh's own rows use `...` and ours sit directly
 * beside them, so that is the one form.
 * @module
 */
import { describe, expect, it } from 'vitest'
import { CATALOG_LINE_MAX, oneLine } from '../src/shared/text.ts'

describe('oneLine', () => {
  it('collapses newlines and runs of whitespace', () => {
    expect(oneLine('first\n\nsecond   third')).toBe('first second third')
  })

  it('trims the ends', () => {
    expect(oneLine('  padded  ')).toBe('padded')
  })

  it('leaves a line at the cap alone', () => {
    const exact = 'a'.repeat(CATALOG_LINE_MAX)

    expect(oneLine(exact)).toBe(exact)
  })

  it('ellipsises with three dots, the form dsh uses', () => {
    const long = 'a'.repeat(CATALOG_LINE_MAX + 10)

    const folded = oneLine(long)

    expect(folded.length).toBe(CATALOG_LINE_MAX)
    expect(folded.endsWith('...')).toBe(true)
    // Not the single-character ellipsis: that is the drift this replaced.
    expect(folded.endsWith('\u2026')).toBe(false)
  })

  it('honours a tighter cap when one is given', () => {
    expect(oneLine('abcdefghij', 8)).toBe('abcde...')
  })
})
