/**
 * Reconciling the two catalogs.
 *
 * dsh stopped suppressing its own catalog when a same-named `skill` tool is
 * registered (0.2.3-alpha.3 removed the identity check), so both frames are
 * posted and each claims to replace every earlier list. Ours listed only the
 * conversation's own picks, which overwrote a complete catalog with a subset.
 * These cases pin the reconciliation that makes the two agree.
 * @module
 */
import { describe, expect, it } from 'vitest'
import { loadDshCatalog, mergeCatalog } from '../src/features/context/catalog-source.ts'

/** A lookup answering `get('skills')` from the given registry. */
const lookup = (registry: unknown) => ({
  get: (name: string) => (name === 'skills' ? registry : undefined),
})

/** A registry whose snapshot returns the given rows. */
const snapshotting = (rows: { name: string; description: string; model?: boolean }[]) => ({
  async snapshot() {
    return {
      complete: true,
      skills: rows.map((row) => ({
        name: row.name,
        description: row.description,
        invocation: { model: row.model ?? true, user: true },
      })),
    }
  },
})

describe('loadDshCatalog', () => {
  it('returns the model-invocable entries dsh would serve', async () => {
    const ctx = lookup(snapshotting([
      { name: 'dsh-badge', description: 'badge' },
      { name: 'office', description: 'office files' },
    ]))

    const entries = await loadDshCatalog(ctx, { cwd: '/w' })

    expect(entries).toEqual([
      { name: 'dsh-badge', description: 'badge' },
      { name: 'office', description: 'office files' },
    ])
  })

  it('drops entries dsh keeps away from models', async () => {
    const ctx = lookup(snapshotting([
      { name: 'dsh-badge', description: 'badge' },
      { name: 'hidden', description: 'nope', model: false },
    ]))

    const entries = await loadDshCatalog(ctx)

    // Mirroring dsh's policy, never widening it.
    expect(entries?.map((e) => e.name)).toEqual(['dsh-badge'])
  })

  it('answers undefined when there is no registry, so the caller keeps its own list', async () => {
    expect(await loadDshCatalog({ get: () => undefined })).toBeUndefined()
  })

  it('answers undefined when the lookup itself throws', async () => {
    const ctx = { get() { throw new Error('cannot get property "skills" without inject') } }

    expect(await loadDshCatalog(ctx)).toBeUndefined()
  })

  it('answers undefined when discovery throws', async () => {
    const ctx = lookup({ async snapshot() { throw new Error('provider exploded') } })

    // An unreadable source must not publish an empty catalog that would erase
    // the frame the model already has.
    expect(await loadDshCatalog(ctx)).toBeUndefined()
  })
})

describe('mergeCatalog', () => {
  it('keeps every entry dsh can serve', () => {
    const merged = mergeCatalog(
      [{ name: 'a', description: 'A' }, { name: 'b', description: 'B' }],
      [],
    )

    expect(merged.map((e) => e.name)).toEqual(['a', 'b'])
  })

  it('preserves dsh order and does not duplicate a name', () => {
    const merged = mergeCatalog(
      [{ name: 'b', description: 'B' }, { name: 'a', description: 'A' }],
      [{ name: 'a', description: 'A2' }, { name: 'c', description: 'C' }],
    )

    // 'a' appears once, in dsh's position; 'c' follows because this plugin can
    // serve it even though dsh never lists it.
    expect(merged.map((e) => e.name)).toEqual(['b', 'a', 'c'])
  })

  it('keeps a skill only this plugin can serve', () => {
    const merged = mergeCatalog(
      [{ name: 'dsh-badge', description: 'badge' }],
      [{ name: 'smc-skill-index', description: 'index' }],
    )

    // The index is synthesised from the store: no provider owns it, so dsh's
    // snapshot never carries it, yet the gate loads it. A catalog narrower than
    // the gate would leave the model never told about a skill it may call.
    expect(merged.map((e) => e.name)).toEqual(['dsh-badge', 'smc-skill-index'])
  })

  it('fills a missing description from our own scan', () => {
    const merged = mergeCatalog(
      [{ name: 'a', description: '' }],
      [{ name: 'a', description: 'from our scan' }],
    )

    expect(merged[0]?.description).toBe('from our scan')
  })

  it('falls back to the name when neither source describes it', () => {
    const merged = mergeCatalog([{ name: 'a', description: '' }], [])

    expect(merged[0]?.description).toBe('a')
  })
})
