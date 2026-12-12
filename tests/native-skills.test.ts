/**
 * Loading a skill body from dsh's own registry.
 *
 * SMC walks four skill roots on disk. dsh additionally merges in-process
 * providers whose bodies live in package `assets/` — `dsh-badge`, `office`,
 * `official-plugins`, `personalized-pages` and friends — so a manager that
 * only scans directories can never name them. This module is the second half
 * of the gate: ask dsh, and hand back the shape the model already understands.
 * @module
 */
import { describe, expect, it } from 'vitest'
import { Context, Service } from '@deepseek-ai/cordis'
import type { SkillDefinition, SkillSummary } from '@deepseek-ai/dsh-skill'
import { loadDshCatalog, loadNativeSkill } from '../src/features/context/native-skills.ts'
import type {
  SkillInvocationPolicyLike,
  SkillRegistryLike,
} from '../src/features/context/native-skills.ts'

/**
 * Pin the hand-written registry interface to dsh's real one.
 *
 * `native-skills.ts` cannot import dsh's types, so it declares its own. That
 * declaration once guessed `invocation.model` instead of dsh's
 * `modelInvocable`: the property read as `undefined`, every native skill was
 * refused, and the type checker stayed quiet because the guess was internally
 * consistent with the fixtures written from the same guess.
 *
 * These annotations make the guess fail to compile the moment it drifts — they
 * are checked against the module's *exported* interface, not a copy of it.
 */
const realPolicy: SkillSummary['invocation'] = {} as unknown as SkillInvocationPolicyLike
const ourPolicy: SkillInvocationPolicyLike = {} as unknown as SkillSummary['invocation']
void realPolicy
void ourPolicy
type RegistryGivesRealDefinitions = Awaited<ReturnType<SkillRegistryLike['get']>>
const realDefinition: SkillDefinition | undefined = {} as unknown as RegistryGivesRealDefinitions
const ourDefinition: RegistryGivesRealDefinitions = {} as unknown as SkillDefinition | undefined
void realDefinition
void ourDefinition

/** A context whose `get('skills')` answers from the given registry. */
function contextWith(skills: unknown): Context {
  return { get: (name: string) => (name === 'skills' ? skills : undefined) } as unknown as Context
}

/** A context that has no skills service at all. */
const bareContext = () => ({ get: () => undefined }) as unknown as Context

/** One definition as `ctx.skills.get` returns it, typed by dsh itself. */
const definition = (over: Record<string, unknown> = {}): SkillDefinition => ({
  name: 'dsh-badge',
  provider: 'dsh-skill-badge',
  content: '# badge body',
  invocation: { modelInvocable: true, userInvocable: true },
  ...over,
} as SkillDefinition)

/** A registry double: `get` by name, `list` with model-invocable rows only. */
function registry(entries: Record<string, ReturnType<typeof definition>>) {
  return {
    async get(name: string) {
      return entries[name]
    },
    async list() {
      return Object.values(entries).map((e) => ({ name: e.name, invocation: e.invocation }))
    },
  }
}

describe('loadNativeSkill', () => {
  it('returns the body dsh owns, in the shape our own loader returns', async () => {
    const ctx = contextWith(registry({ 'dsh-badge': definition() }))

    const body = await loadNativeSkill(ctx, 'dsh-badge', { cwd: '/w' })

    expect(body).toEqual({
      name: 'dsh-badge',
      provider: 'dsh-skill-badge',
      content: '# badge body',
    })
  })

  it('carries a resourceBase through when the provider supplies one', async () => {
    const ctx = contextWith(registry({
      office: definition({
        name: 'office',
        provider: 'dsh-skill-office',
        resourceBase: { kind: 'directory', path: '/pkg/assets/office' },
      }),
    }))

    const body = await loadNativeSkill(ctx, 'office')

    expect(body?.resourceBase).toEqual({ kind: 'directory', path: '/pkg/assets/office' })
  })

  it('refuses a skill dsh does not advertise to models', async () => {
    const ctx = contextWith(registry({
      hidden: definition({ name: 'hidden', invocation: { modelInvocable: false, userInvocable: true } }),
    }))

    // The takeover must mirror dsh's policy, never widen it.
    expect(await loadNativeSkill(ctx, 'hidden')).toBeUndefined()
  })

  it('answers undefined for a name dsh does not own', async () => {
    const ctx = contextWith(registry({ 'dsh-badge': definition() }))

    expect(await loadNativeSkill(ctx, 'not-a-skill')).toBeUndefined()
  })

  it('answers undefined when the context has no skills service', async () => {
    expect(await loadNativeSkill(bareContext(), 'dsh-badge')).toBeUndefined()
  })

  it('answers undefined when the provider throws', async () => {
    const ctx = contextWith({
      async get() {
        throw new Error('provider exploded')
      },
      async list() {
        return []
      },
    })

    // A failed read is "not available", not a failed tool call.
    expect(await loadNativeSkill(ctx, 'dsh-badge')).toBeUndefined()
  })

  it('answers undefined when reading the service itself throws', async () => {
    const ctx = {
      get() {
        throw new Error('cannot get property "skills" without inject')
      },
    } as unknown as Context

    expect(await loadNativeSkill(ctx, 'dsh-badge')).toBeUndefined()
  })
})

/**
 * The same contract against a real cordis service rather than a stub.
 *
 * The stub in `native-skills.test.ts` answers `get('skills')` directly, which
 * would also pass if the real lookup were broken — `ctx.get` only sees a
 * service that was actually provided, and a wrongly-declared one silently
 * reads as `undefined`. This case mounts a real Service so the lookup path
 * itself is exercised.
 */
describe('native-skills against a real cordis service', () => {
  /** A `ctx.skills` stand-in declaring the service for real. */
  class FakeSkills extends Service {
    constructor(ctx: Context) {
      super(ctx, 'skills' as never, true)
    }

    async get(name: string) {
      return name === 'dsh-badge'
        ? { name, provider: 'dsh-skill-badge', content: '# badge', invocation: { modelInvocable: true, userInvocable: true } }
        : undefined
    }

    async list() {
      return [{ name: 'dsh-badge', invocation: { modelInvocable: true, userInvocable: true } }]
    }
  }

  it('reaches a service provided by an independent plugin', async () => {
    const ctx = new Context()
    await ctx.plugin(FakeSkills)

    const body = await loadNativeSkill(ctx, 'dsh-badge', { cwd: '/w' })

    expect(body?.content).toBe('# badge')
    expect(body?.provider).toBe('dsh-skill-badge')
  })

  it('answers undefined for a name the service does not own', async () => {
    const ctx = new Context()
    await ctx.plugin(FakeSkills)

    expect(await loadNativeSkill(ctx, 'nope', { cwd: '/w' })).toBeUndefined()
  })

  it('answers undefined when no service is mounted at all', async () => {
    const ctx = new Context()

    // Accessing an unprovided service throws in cordis; the loader must not.
    expect(await loadNativeSkill(ctx, 'dsh-badge', { cwd: '/w' })).toBeUndefined()
    expect(await loadDshCatalog(ctx, { cwd: '/w' })).toBeUndefined()
  })
})
/**
 * The whole model-facing list, which the published catalog is now based on.
 *
 * dsh stopped suppressing its own catalog when a same-named `skill` tool is
 * registered (0.2.3-alpha.3 removed the identity check), so publishing a
 * narrower list here would claim to replace a complete catalog with a subset.
 */
describe('loadDshCatalog', () => {
  /** A registry whose snapshot returns the given rows. */
  const snapshotting = (rows: { name: string; description: string; model?: boolean }[]) => ({
    async snapshot() {
      return {
        complete: true,
        skills: rows.map((row) => ({
          name: row.name,
          description: row.description,
          invocation: { modelInvocable: row.model ?? true, userInvocable: true },
        })),
      }
    },
    async get() {
      return undefined
    },
  })

  /** A context answering `get('skills')` from the given registry. */
  const lookup = (registry: unknown) => ({
    get: (name: string) => (name === 'skills' ? registry : undefined),
  })

  it('returns the model-invocable entries dsh would serve', async () => {
    const ctx = lookup(snapshotting([
      { name: 'dsh-badge', description: 'badge' },
      { name: 'office', description: 'office files' },
    ]))

    expect(await loadDshCatalog(ctx, { cwd: '/w' })).toEqual([
      { name: 'dsh-badge', description: 'badge' },
      { name: 'office', description: 'office files' },
    ])
  })

  it('drops entries dsh keeps away from models', async () => {
    const ctx = lookup(snapshotting([
      { name: 'dsh-badge', description: 'badge' },
      { name: 'hidden', description: 'nope', model: false },
    ]))

    // Mirroring dsh's policy, never widening it.
    expect((await loadDshCatalog(ctx))?.map((e) => e.name)).toEqual(['dsh-badge'])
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
