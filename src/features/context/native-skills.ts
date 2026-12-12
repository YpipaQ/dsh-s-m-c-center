/**
 * Reading a skill body from dsh's own registry.
 *
 * SMC sees the four skill *roots* on disk; dsh additionally merges in-process
 * providers — `dsh-skill-badge`, `dsh-skill-office`,
 * `dsh-plugin-recommendations`, `dsh-creation-recommendations`,
 * `dsh-agent-preset`, `dsh-experimental-inspector` — whose bodies live in
 * npm package `assets/` and never touch the filesystem. A manager that only
 * walks directories therefore cannot name them, cannot register them (the
 * registry drops a duplicate, and the provider already owns the layer), and
 * historically could not load them either.
 *
 * This module is the second half of the gate: when a name is not one of ours,
 * ask dsh through `ctx.skills.get()` and hand back the same
 * `{name, provider, resourceBase, content}` shape our own loader returns, so
 * the model cannot tell the two sources apart.
 *
 * Kept separate from `shadow.ts` on purpose: that file owns the takeover
 * policy, this one owns "how to read someone else's skill". The service is
 * reached lazily (`ctx.get`) so a missing registry never breaks plugin apply.
 * @module
 */

import type { Context } from '@deepseek-ai/cordis'

/** A JSON value, the only thing that can cross a tool's output schema. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

/** What dsh's own `skill` tool returns for one load. */
export interface NativeSkillBody {
  name: string
  provider: string
  resourceBase?: Record<string, JsonValue>
  content: string
}

/** The slice of `ctx.skills` this module reads. */
interface SkillRegistryLike {
  list(options: {
    cwd?: string
    scope?: unknown
    signal?: AbortSignal
  }): Promise<readonly { name: string; invocation: { model: boolean } }[]>
  get(
    name: string,
    options: { cwd?: string; scope?: unknown; signal?: AbortSignal },
  ): Promise<
    | {
        name: string
        provider: string
        content: string
        resourceBase?: unknown
        invocation: { model: boolean }
      }
    | undefined
  >
}

/** Narrow the untyped service handle to the shape used here. */
function registryOf(ctx: Context): SkillRegistryLike | undefined {
  try {
    const service = (ctx as unknown as { get?: (name: string) => unknown }).get?.('skills')
    return service as SkillRegistryLike | undefined
  } catch {
    // A context without `skills` in its inject list throws on read; the gate
    // then simply reports "not ours, not dsh's" instead of failing the call.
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
 * @param options.cwd - workspace the lookup is scoped to.
 * @param options.scope - the calling agent, so scoped registrations resolve.
 * @param options.signal - cancels provider work.
 * @returns the body, or undefined when dsh does not own this name.
 */
export async function loadNativeSkill(
  ctx: Context,
  name: string,
  options: { cwd?: string; scope?: unknown; signal?: AbortSignal } = {},
): Promise<NativeSkillBody | undefined> {
  const registry = registryOf(ctx)
  if (registry === undefined) return undefined
  const lookup = { cwd: options.cwd, scope: options.scope, signal: options.signal }
  try {
    const definition = await registry.get(name, lookup)
    if (definition === undefined || definition.invocation.model !== true) return undefined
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
 * Whether dsh's registry currently offers `name` to this scope.
 *
 * Cheaper than {@link loadNativeSkill} for the names-only question, and used
 * when deciding whether a refusal should point the user at the panel.
 * @param ctx - plugin context.
 * @param name - skill name to look for.
 * @param options - same lookup options as {@link loadNativeSkill}.
 * @returns true when a model-invocable entry with that name exists.
 */
export async function hasNativeSkill(
  ctx: Context,
  name: string,
  options: { cwd?: string; scope?: unknown; signal?: AbortSignal } = {},
): Promise<boolean> {
  const registry = registryOf(ctx)
  if (registry === undefined) return false
  try {
    const rows = await registry.list({ cwd: options.cwd, scope: options.scope, signal: options.signal })
    return rows.some((row) => row.name === name && row.invocation.model === true)
  } catch {
    return false
  }
}
