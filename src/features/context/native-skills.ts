/**
 * Reading skills from dsh's own registry.
 *
 * SMC sees the four skill *roots* on disk. dsh additionally merges in-process
 * providers whose bodies live in npm packages, and a manager that only walks
 * directories cannot name them: it cannot register them either (the registry
 * drops a duplicate, and the provider already owns the layer).
 *
 * Those providers are **not one layer**, which matters for anything that tries
 * to list them:
 *
 * - the global layer — `dsh-skill-badge`, `dsh-skill-office`,
 *   `dsh-plugin-recommendations`, `dsh-experimental-inspector`. A snapshot
 *   taken without a `scope` sees exactly these.
 * - a scoped layer, mounted by an agent preset — `dsh-doc` and
 *   `dsh-upgrade-plugin` (owned by `dsh-creation-recommendations`). They load
 *   under an agent's scope and are **absent from the global snapshot**, so a
 *   panel that lists without a scope will not show them. That is a limitation
 *   of the listing, not of loading.
 *
 * Loading is scope-tolerant: {@link loadNativeSkill} passes the calling agent
 * as `scope`, so both layers resolve, which is why the two preset skills load
 * even though the panel cannot list them.
 *
 * This module owns both halves of that gap:
 *
 * - {@link loadNativeSkill} — one body, in the shape our own loader returns, so
 *   the model cannot tell the two sources apart.
 * - {@link loadDshCatalog} — the whole model-facing list, which is what the
 *   published catalog must be based on now that dsh no longer suppresses its
 *   own catalog when a same-named `skill` tool exists.
 *
 * Kept out of `shadow.ts` on purpose: that file owns the takeover policy, this
 * one owns "how to read someone else's skills". The service is reached lazily
 * so a missing registry never breaks plugin apply.
 * @module
 */

import type { ProvidedSkill } from '../../shared/protocol/index.ts'
import type { CatalogEntry } from './shadow.ts'

/** A JSON value, the only thing that can cross a tool's output schema. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

/** What dsh's own `skill` tool returns for one load. */
export interface NativeSkillBody {
  name: string
  provider: string
  resourceBase?: Record<string, JsonValue>
  content: string
}

/**
 * dsh's invocation policy, spelled exactly as the registry declares it.
 *
 * These field names are the whole point: an earlier version of this module
 * guessed `invocation.model`, which is `undefined` on every real skill, so the
 * gate rejected every native skill while type-checking cleanly against the
 * hand-written interface below. Mirror the real shape, never a guess — the
 * test suite pins it in both directions.
 */
export interface SkillInvocationPolicyLike {
  modelInvocable: boolean
  userInvocable: boolean
}

/** Lookup options every call passes through to the providers. */
interface SkillLookup {
  cwd?: string
  scope?: unknown
  signal?: AbortSignal
}

/** The slice of `ctx.skills` this module reads. Exported so a test can pin it. */
export interface SkillRegistryLike {
  snapshot(options: SkillLookup): Promise<{
    complete: boolean
    skills: readonly {
      name: string
      description: string
      invocation: SkillInvocationPolicyLike
    }[]
  }>
  get(name: string, options: SkillLookup): Promise<
    | {
        name: string
        provider: string
        content: string
        resourceBase?: unknown
        invocation: SkillInvocationPolicyLike
      }
    | undefined
  >
}

/** The only capability this module needs from a context. */
interface ServiceLookup {
  get(name: string): unknown
}

/** Reach dsh's registry without assuming the service is present. */
function registryOf(ctx: ServiceLookup): SkillRegistryLike | undefined {
  try {
    return ctx.get('skills') as SkillRegistryLike | undefined
  } catch {
    // A context whose inject list omits `skills` throws on read; the caller
    // then reports "not ours, not dsh's" instead of failing the tool call.
    return undefined
  }
}

/**
 * Load one skill body from dsh's registry.
 *
 * Only model-invocable entries are returned: a skill dsh refuses to advertise
 * must not become loadable through this path either, or the takeover would
 * widen permissions rather than mirror them.
 *
 * Never throws — a provider that fails to read is reported as "not available"
 * so the caller can produce its own refusal message.
 * @param ctx - plugin context; `skills` is looked up lazily.
 * @param name - skill name as the model wrote it.
 * @param options - workspace, scope and cancellation for the lookup.
 * @returns the body, or undefined when dsh does not own this name.
 */
export async function loadNativeSkill(
  ctx: ServiceLookup,
  name: string,
  options: SkillLookup = {},
): Promise<NativeSkillBody | undefined> {
  const registry = registryOf(ctx)
  if (registry === undefined) return undefined
  try {
    const definition = await registry.get(name, options)
    if (definition === undefined || definition.invocation.modelInvocable !== true) return undefined
    return {
      name: definition.name,
      provider: definition.provider,
      ...(definition.resourceBase !== undefined
        ? { resourceBase: { ...(definition.resourceBase as Record<string, JsonValue>) } }
        : {}),
      content: definition.content,
    }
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
 * @param options - workspace, scope and cancellation for discovery.
 * @returns model-invocable entries, or undefined when unavailable.
 */
export async function loadDshCatalog(
  ctx: ServiceLookup,
  options: SkillLookup = {},
): Promise<CatalogEntry[] | undefined> {
  const registry = registryOf(ctx)
  if (registry === undefined) return undefined
  try {
    const snapshot = await registry.snapshot(options)
    return snapshot.skills
      .filter((skill) => skill.invocation.modelInvocable === true)
      .map((skill) => ({ name: skill.name, description: skill.description }))
  } catch {
    return undefined
  }
}

/**
 * Every skill dsh provides, including the ones it keeps away from models.
 *
 * Separate from {@link loadDshCatalog}, which must stay model-facing because it
 * feeds the published catalog. This one feeds the panel's read-only list, where
 * hiding a non-model skill would just look like it does not exist.
 *
 * The caller is expected to subtract the names this manager already owns: a
 * linked skill also appears in dsh's view, and listing it twice would suggest
 * two different things with one name.
 * @param ctx - plugin context; `skills` is read lazily.
 * @param options - workspace, scope and cancellation for discovery.
 * @returns provider rows, or undefined when the registry cannot be read.
 */
export async function loadProvidedSkills(
  ctx: ServiceLookup,
  options: SkillLookup = {},
): Promise<ProvidedSkill[] | undefined> {
  const registry = registryOf(ctx)
  if (registry === undefined) return undefined
  try {
    const snapshot = await registry.snapshot(options)
    return snapshot.skills.map((skill) => ({
      name: skill.name,
      description: skill.description,
      provider: (skill as { provider?: string }).provider ?? '',
      modelInvocable: skill.invocation.modelInvocable === true,
    }))
  } catch {
    return undefined
  }
}
