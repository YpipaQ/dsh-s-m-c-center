/**
 * The shadow takeover.
 *
 * dsh stops publishing its catalog the moment `ctx.tools.get('skill', agent)`
 * resolves to anything but its own definition — and an agent-scoped same-name
 * tool is exactly that (asserted by dsh's own spec). What replaces it is ours:
 * a `skill` tool gated on the conversation's selection, and a catalog frame
 * that lists the selection plus the index and nothing else.
 * @module
 */
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { SkillSummary } from '../src/shared/protocol/index.ts'
import type { SkillsManager } from '../src/features/skills/index.ts'
import { catalogEntriesOf } from '../src/features/skills/index.ts'
import type { AgentLike } from '../src/features/context/index.ts'
import {
  CATALOG_KIND, buildShadowSkillTool, nextCatalogDecision, renderSmcCatalog,
  smcCatalogHistory, smcDigest, writeSelection,
} from '../src/features/context/index.ts'

let home: string
let origHome: string | undefined

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'smc-shadow-home-'))
  origHome = process.env.DSH_HOME
  process.env.DSH_HOME = home
})

afterEach(() => {
  if (origHome === undefined) delete process.env.DSH_HOME
  else process.env.DSH_HOME = origHome
  rmSync(home, { recursive: true, force: true })
})

const row = (over: Partial<SkillSummary>): SkillSummary => ({
  name: over.name ?? 'x', description: over.description ?? 'd', group: 'stored',
  linked: true, source: 'user-dsh', level: 'user', kind: 'bundle', path: 'p',
  slug: over.slug ?? over.name ?? 'x', ...over,
})

/**
 * A plugin context whose dsh registry owns the given skills.
 *
 * This is the shape that broke: `dsh-badge` and friends live in package
 * `assets/`, so `listSkills` never returns them and the old gate called
 * them unknown even though dsh had already advertised them to the model.
 * @param names - native skills, by name, with the body to hand back.
 * @returns a stand-in Context whose `get('skills')` answers from that table.
 */
function ctxWithNative(names: Record<string, { content: string; provider: string }>) {
  return {
    get: (service: string) =>
      service !== 'skills' ? undefined : {
        async get(name: string) {
          const entry = names[name]
          return entry === undefined ? undefined : { name, invocation: { modelInvocable: true, userInvocable: true }, ...entry }
        },
        async list() {
          return Object.keys(names).map((name) => ({ name, invocation: { modelInvocable: true, userInvocable: true } }))
        },
      },
  } as never
}

describe('catalogEntriesOf', () => {
  it('an empty selection publishes the index and nothing else', () => {
    const entries = catalogEntriesOf([row({ name: 'linked-skill', slug: 'linked-skill' })], [])
    expect(entries).toEqual([expect.objectContaining({ name: 'smc-skill-index' })])
  })

  it('lists exactly the enabled selection, plus the index — never the rest', () => {
    const rows = [
      row({ name: 'picked', description: 'picked skill', slug: 'picked' }),
      row({ name: 'unpicked', description: 'not in this conversation', slug: 'unpicked', linked: false }),
    ]
    const entries = catalogEntriesOf(rows, ['picked'])

    expect(entries.map((entry) => entry.name)).toEqual(['picked', 'smc-skill-index'])
    expect(entries[0]).toEqual({ name: 'picked', description: 'picked skill' })
  })

  it('folds a multi-line description onto one line, capped at 500', () => {
    const entries = catalogEntriesOf(
      [row({ name: 'verbatim', description: '第一行\n\n第二行', slug: 'verbatim' }), row({ name: 'long', description: 'x'.repeat(600), slug: 'long' })],
      ['verbatim', 'long'],
    )
    const byName = Object.fromEntries(entries.map((entry) => [entry.name, entry.description]))
    expect(byName.verbatim).toBe('第一行 第二行')
    expect(byName.long.length).toBe(500)
  })
})

describe('smcDigest', () => {
  it('is stable and order-sensitive', () => {
    const a = [{ name: 'x', description: 'd' }]
    expect(smcDigest(a)).toBe(smcDigest([{ name: 'x', description: 'd' }]))
    expect(smcDigest(a)).not.toBe(smcDigest([{ name: 'x', description: 'e' }]))
  })
})

describe('nextCatalogDecision', () => {
  const entries = [{ name: 'picked', description: 'p' }, { name: 'smc-skill-index', description: 'i' }]
  const asSource = (messages: readonly { id: string; source?: { kind?: string } }[]) => messages

  it('appends the frame on the first publication, keeping the message whole', () => {
    const next = nextCatalogDecision(asSource([]), entries)
    expect(next).toHaveLength(1)
    // A brand-new frame is appended exactly as createUserMessage produced it —
    // including its generated id. The old code spread `id: existing?.id` over
    // it, writing an undefined id onto a fresh frame.
    const appended = next![0] as { id?: unknown }
    expect(typeof appended.id).toBe('string')
    expect((appended.id as string).length).toBeGreaterThan(0)
  })

  it('leaves the list alone when the digest is unchanged', () => {
    const published = renderSmcCatalog(entries, false) as unknown as { id: string; source?: { kind?: string; entries?: typeof entries } }
    const messages = [published]
    expect(nextCatalogDecision(asSource(messages), entries)).toBeUndefined()
  })

  it('replaces in place and announces a replacement when the selection changes', () => {
    const published = renderSmcCatalog(entries, false) as unknown as { id: string; source?: { kind?: string; entries?: typeof entries } }
    const nextEntries = [{ name: 'other', description: 'o' }, { name: 'smc-skill-index', description: 'i' }]
    const next = nextCatalogDecision(asSource([published]), nextEntries)

    expect(next).toHaveLength(1)
    expect(next![0].id).toBe(published.id)
    const source = (next![0] as { source?: { update?: boolean; entries?: typeof nextEntries } }).source
    expect(source?.update).toBe(true)
    expect(source?.entries.map((entry) => entry.name)).toEqual(['other', 'smc-skill-index'])
  })

  it('rewrites the frame the other listener appended, in place', () => {
    // dsh's listener runs inside ours and publishes with the same kind, listing
    // every linked skill regardless of the switch. There is no second kind to
    // tell them apart any more: that frame *is* the one this step must correct,
    // and it is corrected in place so the transcript shows an edit, not a pile.
    const dshFrame = { id: 'dsh-1', source: { kind: CATALOG_KIND, entries: [{ name: 'switched-off', description: 'x' }] } }
    const result = nextCatalogDecision(asSource([dshFrame]), entries)

    expect(result).toHaveLength(1)
    expect(result?.[0]?.id).toBe('dsh-1')
    const source = (result?.[0] as { source?: { entries?: typeof entries; update?: boolean } }).source
    expect(source?.entries.map((entry) => entry.name)).toEqual(['picked', 'smc-skill-index'])
    expect(source?.update).toBe(true)
  })

  it('sheds every in-step frame when the history already carries the right content', () => {
    // The visible history already holds a frame with exactly these entries, and
    // that frame is in the model's context. So this step publishes nothing —
    // including a stale frame the other listener appended, which would
    // otherwise contradict the history. Empty, not "keep the good copy": a
    // second identical frame is the per-turn pile this gate exists to prevent.
    const correct = { id: 'ours-1', source: { kind: CATALOG_KIND, entries } }
    const stale = { id: 'dsh-1', source: { kind: CATALOG_KIND, entries: [{ name: 'switched-off', description: 'x' }] } }
    const digest = smcDigest(entries)

    const result = nextCatalogDecision(asSource([correct, stale]), entries, { published: true, visibleDigest: digest })

    expect(result).toEqual([])
  })

  it('leaves the step untouched when the history is right and no frame was added', () => {
    const digest = smcDigest(entries)
    expect(nextCatalogDecision(asSource([]), entries, { published: true, visibleDigest: digest })).toBeUndefined()
  })

  it('keeps at most one frame no matter how many carried the kind', () => {
    const frames = [0, 1, 2].map((index) => ({
      id: 'f' + index,
      source: { kind: CATALOG_KIND, entries: [{ name: 'x' + index, description: 'd' }] },
    }))
    const result = nextCatalogDecision(asSource(frames), entries)

    expect(result).toHaveLength(1)
    expect(result?.[0]?.id).toBe('f0')
  })

  it('the frame declares dsh\'s own source kind', () => {
    // One kind, one catalog. Publishing under a private kind is what made two
    // competing frames possible in the first place.
    const published = renderSmcCatalog(entries, false) as unknown as { source?: { kind?: string } }
    expect(published.source?.kind).toBe('skill-catalog')
  })
})

describe('shadow skill tool', () => {
  /** A manager that resolves every slug, with two rows to map name → slug. */
  function spyManager(): SkillsManager {
    return {
      listSkills: () => [
        row({ name: 'enabled', description: 'enabled skill', slug: 'enabled' }),
        row({ name: 'other', description: 'other skill', slug: 'other', linked: false }),
      ],
      resolveRegistration: (slug: string) => ({
        name: slug, description: slug + ' skill', content: 'body of ' + slug,
        source: 'runtime', resourceBase: { kind: 'directory', path: '/store/' + slug },
      }),
    } as unknown as SkillsManager
  }

  const agent = (id: string): { agent: AgentLike } => ({
    agent: { id, session: { header: { cwd: home } } } as unknown as AgentLike,
  })

  /** A plugin context with no dsh skill registry — the pre-0.3.0 behaviour. */
  const noNative = { get: () => undefined } as never



  it('loads a skill the conversation enabled', async () => {
    writeSelection({ sessionId: '_default', selected: ['enabled'], updatedAt: '' })
    const tool = buildShadowSkillTool(spyManager(), noNative)

    const result = await tool.execute({ name: 'enabled' }, agent('session-1') as never) as { content: string }

    expect(result.content).toBe('body of enabled')
    expect(result.provider).toBe('runtime')
  })

  it('refuses a skill the conversation never enabled, with the way out', async () => {
    writeSelection({ sessionId: '_default', selected: ['enabled'], updatedAt: '' })
    const tool = buildShadowSkillTool(spyManager(), noNative)

    await expect(tool.execute({ name: 'other' }, agent('session-1') as never)).rejects.toThrow(/not enabled/)
  })

  it('the index loads even with an empty selection', async () => {
    const tool = buildShadowSkillTool(spyManager(), noNative)

    const result = await tool.execute({ name: 'smc-skill-index' }, agent('session-1') as never) as { name: string }

    expect(result.name).toBe('smc-skill-index')
    expect(existsSync(home)).toBe(true)
  })
})

/**
 * dsh's in-process providers own skills this manager cannot see.
 *
 * Their bodies live in package `assets/`, never in a skill root, so
 * `listSkills` cannot return them and the old gate refused them as
 * "unknown or no longer available" — while dsh was at the same time listing
 * them in the catalog it publishes to the model. Ten skills were visible and
 * one was loadable. The gate now falls through to dsh's own registry, and
 * these cases pin that: a native name loads, ours still wins when both exist,
 * and a name neither source knows is still refused.
 */
describe('shadow skill tool reaching dsh native skills', () => {
  const agent = (id: string): { agent: AgentLike } => ({
    agent: { id, session: { header: { cwd: home } } } as unknown as AgentLike,
  })

  /** A manager owning one stored skill, plus nothing else. */
  function ownManager(): SkillsManager {
    return {
      listSkills: () => [row({ name: 'enabled', description: 'enabled skill', slug: 'enabled' })],
      resolveRegistration: () => ({
        name: 'enabled', description: 'enabled skill', content: 'body of enabled',
        source: 'runtime', resourceBase: { kind: 'directory', path: '/store/enabled' },
      }),
    } as unknown as SkillsManager
  }

  it('loads a dsh native skill the manager cannot see', async () => {
    // Nothing is selected: a native skill can never *be* selected, because
    // `skill_select` resolves slugs through this manager and the manager only
    // knows what is on disk. Applying the switch to it would refuse it forever.
    writeSelection({ sessionId: '_default', selected: [], updatedAt: '' })
    const ctx = ctxWithNative({ 'dsh-badge': { content: '# badge body', provider: 'dsh-skill-badge' } })
    const tool = buildShadowSkillTool(ownManager(), ctx)

    const result = await tool.execute({ name: 'dsh-badge' }, agent('session-1') as never) as {
      content: string; provider: string
    }

    expect(result.content).toBe('# badge body')
    expect(result.provider).toBe('dsh-skill-badge')
  })

  it('prefers this manager\'s own body when both sources know the name', async () => {
    writeSelection({ sessionId: '_default', selected: ['enabled'], updatedAt: '' })
    const ctx = ctxWithNative({ enabled: { content: 'body from dsh', provider: 'native' } })
    const tool = buildShadowSkillTool(ownManager(), ctx)

    const result = await tool.execute({ name: 'enabled' }, agent('session-1') as never) as { content: string }

    // The store copy is what the user sees in the panel; dsh must not shadow it.
    expect(result.content).toBe('body of enabled')
  })

  it('still refuses a name neither source knows', async () => {
    writeSelection({ sessionId: '_default', selected: ['ghost'], updatedAt: '' })
    const ctx = ctxWithNative({ 'dsh-badge': { content: 'b', provider: 'p' } })
    const tool = buildShadowSkillTool(ownManager(), ctx)

    await expect(tool.execute({ name: 'ghost' }, agent('session-1') as never))
      .rejects.toThrow(/unknown or no longer available/)
  })

  it('keeps the selection gate in front of skills this manager owns', async () => {
    writeSelection({ sessionId: '_default', selected: [], updatedAt: '' })
    const ctx = ctxWithNative({ 'dsh-badge': { content: 'b', provider: 'p' } })
    const tool = buildShadowSkillTool(ownManager(), ctx)

    // Our skills are linked into dsh's roots, so dsh lists them; the switch is
    // what turns "visible" into "loadable" for exactly those.
    await expect(tool.execute({ name: 'enabled' }, agent('session-1') as never))
      .rejects.toThrow(/not enabled/)
  })
})

/**
 * BUG-A3, pinned: the first implementation asked "already published?" against
 * the step's message list alone. That list does not carry what earlier turns
 * published — it lives in the session history — so every turn re-appended a
 * first-publication frame (32 frames in one session) and none was ever marked
 * as a replacement. The history parameter is the fix, mirroring dsh's own
 * `catalogHistory` walk.
 */
describe('nextCatalogDecision against session history (BUG-A3)', () => {
  const entries = [{ name: 'picked', description: 'p' }, { name: 'smc-skill-index', description: 'i' }]
  const asSource = (messages: readonly { id: string; source?: { kind?: string } }[]) => messages

  /** A session whose history holds the given frames, as dsh's eventAt exposes them. */
  function sessionWith(frames: { seq: number; entries: readonly { name: string; description: string }[] }, visibleSeqs: number[] = []) {
    const events = frames.map((f) => ({
      type: 'user/message', seq: f.seq,
      data: { source: { kind: CATALOG_KIND, form: 'catalog', entries: f.entries } },
    }))
    const agent = {
      session: {
        seq: frames.length + 10,
        surface: { nodes: visibleSeqs },
        eventAt: (index: number) => events.find((e) => e.seq === index),
      },
    }
    return agent as unknown as AgentLike
  }

  it('same entries already visible → no frame at all (the per-turn flood gate)', () => {
    const agent = sessionWith([{ seq: 1, entries }], [1])
    const history = smcCatalogHistory(agent)
    expect(history.visibleDigest).toBe(smcDigest(entries))
    expect(nextCatalogDecision(asSource([]), entries, history)).toBeUndefined()
  })

  it('an earlier publication exists → the frame is a replacement (update: true)', () => {
    const agent = sessionWith([{ seq: 1, entries }], [99]) // published, but scrolled out of view
    const history = smcCatalogHistory(agent)
    expect(history.published).toBe(true)

    const nextEntries = [{ name: 'other', description: 'o' }, { name: 'smc-skill-index', description: 'i' }]
    const next = nextCatalogDecision(asSource([]), nextEntries, history)
    expect(next).toHaveLength(1)
    const source = (next![0] as { source?: { update?: boolean } }).source
    expect(source?.update).toBe(true)
  })

  it('a session with none of our frames is a genuine first publication', () => {
    const history = smcCatalogHistory(undefined)
    expect(history).toEqual({ published: false })
    const next = nextCatalogDecision(asSource([]), entries, history)
    expect(next).toHaveLength(1)
    const source = (next![0] as { source?: { update?: boolean } }).source
    expect(source?.update).toBeUndefined()
  })

  it('unreadable history never fails the step', () => {
    const agent = {
      session: { seq: 3, surface: { nodes: [] }, eventAt: () => { throw new Error('seq gone') } },
    } as unknown as AgentLike
    expect(smcCatalogHistory(agent)).toEqual({ published: false })
  })
})
