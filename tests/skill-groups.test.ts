/**
 * The three groups a skill name belongs to, and who decides each.
 *
 * This is the contract the loader and the catalog both read, so it is worth
 * pinning on its own: native is dsh's to allow, virtual is always shown and
 * loadable, external follows the conversation switch.
 * @module
 */
import { describe, expect, it } from 'vitest'
import { groupOf } from '../src/features/context/skill-groups.ts'

const INDEX = 'smc-skill-index'
const owned = new Set(['hithink-finance', 'office-docs-skill'])

describe('groupOf', () => {
  it('classifies a skill this manager adopted as external', () => {
    // The only group the switch governs.
    expect(groupOf('hithink-finance', owned, INDEX)).toBe('external')
    expect(groupOf('office-docs-skill', owned, INDEX)).toBe('external')
  })

  it('classifies the synthesised index as virtual', () => {
    // Shown and loadable always: gating it would hide the map behind the
    // territory, because it is the pointer the model uses to find the rest.
    expect(groupOf(INDEX, owned, INDEX)).toBe('virtual')
  })

  it('classifies anything dsh offers beyond our own as native', () => {
    // Pass-through: dsh already decided these are model-invocable, and refusing
    // them here was never a choice — it was the bug that left six skills
    // visible and unloadable.
    expect(groupOf('dsh-badge', owned, INDEX)).toBe('native')
    expect(groupOf('office', owned, INDEX)).toBe('native')
    expect(groupOf('inspector-trace', owned, INDEX)).toBe('native')
  })

  it('treats the index as virtual even if it also has an owned row', () => {
    // Virtual wins: a store row for the index must not turn it into something
    // the switch could hide.
    const withIndexRow = new Set([...owned, INDEX])

    expect(groupOf(INDEX, withIndexRow, INDEX)).toBe('virtual')
  })

  it('classifies every name when the manager owns nothing', () => {
    const none = new Set<string>()

    expect(groupOf('dsh-badge', none, INDEX)).toBe('native')
    expect(groupOf(INDEX, none, INDEX)).toBe('virtual')
  })
})
