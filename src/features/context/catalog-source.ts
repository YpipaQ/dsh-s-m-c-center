/**
 * What one conversation's skill catalog should list.
 *
 * Two sources have to agree, and used to disagree:
 *
 * - **Ours** — the skills this manager owns, listed only when the conversation
 *   selected them. `catalogEntriesOf` is the existing truth for that.
 * - **dsh's** — everything `ctx.skills` merges, including the in-process
 *   providers whose bodies live in package `assets/` and never touch a skill
 *   root (`dsh-badge`, `office`, `official-plugins`, `personalized-pages`,
 *   `dsh-doc`, `inspector-trace`).
 *
 * The catalog used to be built from the first source alone. That was harmless
 * while dsh stopped publishing its own catalog whenever a same-named `skill`
 * tool was registered, because only our frame was ever posted. dsh removed
 * that identity check in `0.2.3-alpha.3`, so today **both** frames are posted,
 * each claiming to replace every earlier list — and ours, listing a single
 * entry, overwrote a complete one.
 *
 * This module is the reconciliation: list exactly what dsh can actually load,
 * so the two frames agree on the set and the only difference left is the
 * per-conversation annotation this plugin adds.
 * @module
 */

import type { CatalogEntry } from './shadow.ts'

/** The only capability this module needs from a context. */
export interface ServiceLookup {
  get(name: string): unknown
}

/** The slice of `ctx.skills` this module reads. */
interface SkillRegistryLike {
  snapshot(options: {
    cwd?: string
    scope?: unknown
    signal?: AbortSignal
  }): Promise<{
    complete: boolean
    skills: readonly {
      name: string
      description: string
      invocation: { model: boolean }
    }[]
  }>
}

/** Reach dsh's registry without assuming the service is present. */
function registryOf(ctx: ServiceLookup): SkillRegistryLike | undefined {
  try {
    return ctx.get('skills') as SkillRegistryLike | undefined
  } catch {
    return undefined
  }
}

/**
 * Every skill dsh would let this conversation load, model-facing only.
 *
 * Returns `undefined` when the registry cannot be read, so the caller can keep
 * its previous behaviour instead of publishing an empty catalog that would
 * erase what the model already knows.
 * @param ctx - plugin context; `skills` is read lazily.
 * @param options.cwd - workspace the lookup is scoped to.
 * @param options.scope - the calling agent, so scoped registrations resolve.
 * @param options.signal - cancels provider discovery.
 * @returns model-invocable entries, or undefined when unavailable.
 */
export async function loadDshCatalog(
  ctx: ServiceLookup,
  options: { cwd?: string; scope?: unknown; signal?: AbortSignal } = {},
): Promise<CatalogEntry[] | undefined> {
  const registry = registryOf(ctx)
  if (registry === undefined) return undefined
  try {
    const snapshot = await registry.snapshot({
      cwd: options.cwd,
      scope: options.scope,
      signal: options.signal,
    })
    return snapshot.skills
      .filter((skill) => skill.invocation.model === true)
      .map((skill) => ({ name: skill.name, description: skill.description }))
  } catch {
    return undefined
  }
}

/**
 * Merge dsh's catalog with this manager's own, keeping every loadable name.
 *
 * dsh's list is the base because it is what the native `skill` tool serves, and
 * its order is the one the host already decided on. Ours contributes two
 * things dsh cannot: a description for a row dsh reports blank, and **names
 * only this plugin can serve at all** — `smc-skill-index` is synthesised from
 * the store and exists in no provider, so it is absent from dsh's snapshot
 * even though the gate happily loads it. Dropping it here would leave the
 * catalog narrower than the gate, i.e. a skill the model may call but is never
 * told about.
 * @param fromDsh - dsh's model-invocable entries.
 * @param ours - entries this manager would have listed on its own.
 * @returns one entry per name, dsh's order first, then ours.
 */
export function mergeCatalog(fromDsh: readonly CatalogEntry[], ours: readonly CatalogEntry[]): CatalogEntry[] {
  const described = new Map(ours.map((entry) => [entry.name, entry.description]))
  const merged: CatalogEntry[] = []
  const seen = new Set<string>()
  for (const entry of fromDsh) {
    if (seen.has(entry.name)) continue
    seen.add(entry.name)
    const fallback = described.get(entry.name)
    merged.push({
      name: entry.name,
      description: entry.description !== '' ? entry.description : (fallback ?? entry.name),
    })
  }
  // Everything the gate can load but dsh never lists: our synthesised index,
  // and any adopted skill whose link dsh has not picked up yet.
  for (const entry of ours) {
    if (seen.has(entry.name)) continue
    seen.add(entry.name)
    merged.push({ name: entry.name, description: entry.description })
  }
  return merged
}
