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
import { hasNativeSkill, loadNativeSkill } from '../src/features/context/native-skills.ts'

/** A context whose `get('skills')` answers from the given registry. */
function contextWith(skills: unknown): Context {
  return { get: (name: string) => (name === 'skills' ? skills : undefined) } as unknown as Context
}

/** A context that has no skills service at all. */
const bareContext = () => ({ get: () => undefined }) as unknown as Context

/** One definition as `ctx.skills.get` returns it. */
const definition = (over: Record<string, unknown> = {}) => ({
  name: 'dsh-badge',
  provider: 'dsh-skill-badge',
  content: '# badge body',
  invocation: { model: true, user: true },
  ...over,
})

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
      hidden: definition({ name: 'hidden', invocation: { model: false, user: true } }),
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

describe('hasNativeSkill', () => {
  it('finds a model-invocable name', async () => {
    const ctx = contextWith(registry({ 'dsh-badge': definition() }))

    expect(await hasNativeSkill(ctx, 'dsh-badge')).toBe(true)
  })

  it('does not report a name that is not in the catalog', async () => {
    const ctx = contextWith(registry({ 'dsh-badge': definition() }))

    expect(await hasNativeSkill(ctx, 'other')).toBe(false)
  })

  it('does not report a skill dsh keeps away from models', async () => {
    const ctx = contextWith(registry({
      hidden: definition({ name: 'hidden', invocation: { model: false, user: true } }),
    }))

    expect(await hasNativeSkill(ctx, 'hidden')).toBe(false)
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
        ? { name, provider: 'dsh-skill-badge', content: '# badge', invocation: { model: true, user: true } }
        : undefined
    }

    async list() {
      return [{ name: 'dsh-badge', invocation: { model: true, user: true } }]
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
    expect(await hasNativeSkill(ctx, 'dsh-badge', { cwd: '/w' })).toBe(false)
  })
})
