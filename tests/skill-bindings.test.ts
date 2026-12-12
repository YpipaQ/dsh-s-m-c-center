/**
 * `SkillBindings` — the live half of the context engine.
 *
 * These pin the promises the routes and the tool rely on:
 *
 * - **honest `applied`**: a missing `skills` service resolves the wait without
 *   running the callback, so success is decided by what the callback recorded,
 *   never by "the await returned";
 * - **off → on really comes back**: the registry silently drops a same-name
 *   registration from a second fiber, so the previous set must be disposed
 *   (and awaited) before the next is installed;
 * - **idempotence**: the lifecycle hook, the panel and the tool all call
 *   `ensureAgent`, and a repeat with an unchanged selection must be free;
 * - **serialized flips**: two toggles in a row must not interleave, or the
 *   loser's registration is swallowed and its handle leaked.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createScope } from '@deepseek-ai/dsh-scope'
import SkillRegistry from '@deepseek-ai/dsh-skill'
import type { SkillRegistration } from '@deepseek-ai/dsh-skill'
import {
  applyToAgent, buildSkillQueryTool, buildSkillSelectTool, SkillBindings, withoutMissing,
  WITHHELD_DESCRIPTION, writeSelection,
} from '../src/features/context/index.ts'

import type { AgentLike } from '../src/features/context/index.ts'
import type { SkillsManager } from '../src/features/skills/index.ts'
import { INDEX_NAME } from '../src/features/skills/index.ts'
import type { SkillSummary } from '../src/shared/protocol/index.ts'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

interface FakeAgent { id: string }

let globalCtx: Context
let registry: SkillRegistry

/**
 * Every selection now lives in one relay table under $DSH_HOME, so a test that
 * writes one must own the home directory — otherwise it edits the real
 * machine's table (and reads its rows).
 */
let home: string
let origHome: string | undefined

beforeEach(() => {
  globalCtx = new Context()
  registry = new SkillRegistry(globalCtx)
  home = mkdtempSync(join(tmpdir(), 'smc-bindings-home-'))
  origHome = process.env.DSH_HOME
  process.env.DSH_HOME = home
})

afterEach(() => {
  globalCtx = undefined as unknown as Context
  if (origHome === undefined) delete process.env.DSH_HOME
  else process.env.DSH_HOME = origHome
  rmSync(home, { recursive: true, force: true })
})

function registration(name: string): SkillRegistration {
  return { name, description: 'bound by test', content: 'body', source: 'runtime' }
}

/** Names one agent currently sees through the engine. */
async function visible(agent: FakeAgent): Promise<string[]> {
  return (await registry.list({ scope: agent })).map((s) => s.name).sort()
}

describe('SkillBindings', () => {
  it('installs a selection into that conversation alone', async () => {
    const bindings = new SkillBindings()
    const agent: FakeAgent = { id: 'session-1' }
    const scope = createScope(globalCtx, agent)

    const outcome = await bindings.apply(agent, scope.ctx, [registration('demo-skill')])

    expect(outcome.applied).toBe(true)
    expect(outcome.registered).toEqual(['demo-skill'])
    expect(await visible(agent)).toEqual(['demo-skill'])
    expect(await registry.list()).toEqual([])
    await bindings.releaseAll()
  })

  it('reports applied:false when the skills service is not reachable', async () => {
    // The silent-lie scenario: awaiting the fiber succeeds, the callback never
    // runs. Reporting success here would tell the panel a skill is on while the
    // agent sees nothing.
    const bindings = new SkillBindings()
    const agent: FakeAgent = { id: 'session-1' }
    const withoutSkills = createScope(new Context(), agent)

    const outcome = await bindings.apply(agent, withoutSkills.ctx, [registration('demo-skill')])

    expect(outcome.applied).toBe(false)
    expect(outcome.error).toMatch(/skills/)
    expect(bindings.isApplied(agent)).toBe(false)
    await bindings.releaseAll()
  })

  it('off → on really comes back (the same-name guard must not swallow it)', async () => {
    const bindings = new SkillBindings()
    const agent: FakeAgent = { id: 'session-1' }
    const scope = createScope(globalCtx, agent)

    await bindings.apply(agent, scope.ctx, [registration('demo-skill')])
    expect(await visible(agent)).toEqual(['demo-skill'])

    // Off.
    await bindings.apply(agent, scope.ctx, [])
    expect(await visible(agent)).toEqual([])

    // On again — the registration must be real, not a no-op the registry
    // dropped because a previous layer still held the name.
    const again = await bindings.apply(agent, scope.ctx, [registration('demo-skill')])
    expect(again.applied).toBe(true)
    expect(await visible(agent)).toEqual(['demo-skill'])
    await bindings.releaseAll()
  })

  it('replaces a selection without leaving the old one behind', async () => {
    const bindings = new SkillBindings()
    const agent: FakeAgent = { id: 'session-1' }
    const scope = createScope(globalCtx, agent)

    await bindings.apply(agent, scope.ctx, [registration('old-a'), registration('old-b')])
    await bindings.apply(agent, scope.ctx, [registration('new')])

    expect(await visible(agent)).toEqual(['new'])
    await bindings.releaseAll()
  })

  it('is idempotent: the same selection twice disturbs nothing', async () => {
    const bindings = new SkillBindings()
    const agent: FakeAgent = { id: 'session-1' }
    const scope = createScope(globalCtx, agent)
    const wanted = [registration('demo-skill')]

    const first = await bindings.ensureAgent(agent, scope.ctx, wanted)
    const second = await bindings.ensureAgent(agent, scope.ctx, wanted)

    expect(first.applied).toBe(true)
    expect(second.applied).toBe(true)
    // One registration, not two: the second call reused the binding.
    expect(await visible(agent)).toEqual(['demo-skill'])
    await bindings.releaseAll()
  })

  it('serializes overlapping flips so the last one wins', async () => {
    const bindings = new SkillBindings()
    const agent: FakeAgent = { id: 'session-1' }
    const scope = createScope(globalCtx, agent)

    // Two flips in flight at once: without the queue the second inject would
    // find the first set installed and have its registration dropped.
    await Promise.all([
      bindings.apply(agent, scope.ctx, [registration('first')]),
      bindings.apply(agent, scope.ctx, [registration('second')]),
    ])

    expect(await visible(agent)).toEqual(['second'])
    await bindings.releaseAll()
  })

  it('releaseAll clears every conversation', async () => {
    const bindings = new SkillBindings()
    const one: FakeAgent = { id: 'session-1' }
    const two: FakeAgent = { id: 'session-2' }
    const scopeOne = createScope(globalCtx, one)
    const scopeTwo = createScope(globalCtx, two)

    await bindings.apply(one, scopeOne.ctx, [registration('a')])
    await bindings.apply(two, scopeTwo.ctx, [registration('b')])
    await bindings.releaseAll()

    expect(await registry.list()).toEqual([])
    expect(await visible(one)).toEqual([])
    expect(await visible(two)).toEqual([])
  })
})

/**
 * `applyToAgent` — which selection reaches the agent.
 *
 * The panel computes the new selection and then asks for it to be applied; the
 * file still holds the old one until the apply succeeds. Reading the file here
 * made the panel install the *previous* set, answer `applied: true` (the names
 * had not changed, so the idempotent short-circuit fired) and only then write
 * the new file — a flip that silently did nothing while the UI claimed it
 * worked. The lifecycle hook passes nothing, and still means "the file".
 */
/** Captures what the engine handed to the bindings, and claims success. */
function spyBindings(captured: SkillRegistration[][]): SkillBindings {
  return {
    async ensureAgent(_agent, _ctx, registrations) {
      captured.push(registrations)
      return { applied: true, registered: registrations.map((r) => r.name), missing: [] }
    },
  } as unknown as SkillBindings
}

/** A manager that resolves every slug except `ghost`, and lists two rows. */
function spyManager(): SkillsManager {
  return {
    resolveRegistration(slug: string) {
      return slug === 'ghost' ? undefined : registration(slug)
    },
    enableBlocker: () => undefined,
    listSkills: () => ([
      { name: 'ghost', description: 'unresolvable', group: 'native', linked: false, source: 'user-dsh', level: 'user', kind: 'bundle', path: 'x' },
      { name: 'planned', description: 'resolvable', group: 'stored', linked: true, source: 'user-dsh', level: 'user', kind: 'bundle', path: 'y', slug: 'planned' },
    ] satisfies SkillSummary[]),
  } as unknown as SkillsManager
}

/** A workspace of its own, so a persisted selection never lands in the repo. */
function tempWorkspace(): string {
  const dir = join(tmpdir(), 'dsh-tool-test-' + Math.random().toString(36).slice(2))
  mkdirSync(join(dir, '.git'), { recursive: true })
  return dir
}

describe('applyToAgent selection source', () => {
  it('applies the selection it is handed, not the one still in the file', async () => {
    const captured: SkillRegistration[][] = []
    const agent = { id: 'session-1' } as unknown as AgentLike

    await applyToAgent(spyManager(), spyBindings(captured), agent, {
      sessionId: 'session-1', selected: ['planned'], updatedAt: '',
    })

    // The *handed* selection is what gets published, not the file's.
    // The index rides along with every publish; what is under test is the
    // selection that gets installed alongside it.
    expect(captured[0].map((r) => r.name)).toEqual(['planned', INDEX_NAME])
  })

  it('falls back to the file when nothing is handed over (lifecycle hook)', async () => {
    const workspace = join(tmpdir(), 'dsh-apply-test-' + Math.random().toString(36).slice(2))
    mkdirSync(join(workspace, '.git'), { recursive: true })
    writeSelection({ sessionId: 'session-1', selected: ['from-file'], updatedAt: '' })
    const captured: SkillRegistration[][] = []
    const agent = {
      id: 'session-1', session: { header: { cwd: workspace } },
    } as unknown as AgentLike

    await applyToAgent(spyManager(), spyBindings(captured), agent)

    // 'planned' is an own skill this conversation did not pick, so it is
    // published as a same-name placeholder rather than left to dsh's global
    // layer — that is what makes the switch control visibility.
    expect(captured[0].map((r) => r.name)).toEqual(['from-file', INDEX_NAME, 'planned'])
    const placeholder = captured[0].find((r) => r.name === 'planned')
    expect(placeholder?.description).toBe(WITHHELD_DESCRIPTION)
    rmSync(workspace, { recursive: true, force: true })
  })

  it('drops the slugs nothing can resolve from the selection', () => {
    const selection = { sessionId: 's', selected: ['real', 'ghost'], updatedAt: '' }
    expect(withoutMissing(selection, ['ghost']).selected).toEqual(['real'])
    // Nothing to drop keeps the very same object, so callers can compare by
    // identity.
    expect(withoutMissing(selection, [])).toBe(selection)
  })
})

/** The slice of `skill_query`'s answer these tests read. */
interface QueryAnswer {
  workspace: string
  total: number
  skills: Array<{ name: string; linked: boolean; selected: boolean; usable: boolean; reason?: string }>
}

/**
 * The discovery channel: `skill_query`.
 *
 * The catalog only lists what is linked, so a stored-but-unlinked skill is
 * invisible to the model until it is enabled — and the model had no way to ask.
 * The answer is computed **at call time** and returned as plain JSON, rather
 * than shipped as a loadable pseudo-skill the model has to run a command for.
 */
describe('skill_query', () => {
  /** Two rows: one regular skill, one container (loadable since the shadow takeover). */
  function queryManager(): SkillsManager {
    return {
      listSkills: () => ([
        { name: 'planned', description: 'resolvable', group: 'stored', linked: true, source: 'user-dsh', level: 'user', kind: 'bundle', path: 'y', slug: 'planned' },
        { name: 'demo-pack', description: 'a container', group: 'native', linked: true, source: 'user-dsh', level: 'user', kind: 'bundle', path: 'z', slug: 'demo-pack' },
      ] satisfies SkillSummary[]),
    } as unknown as SkillsManager
  }

  it('answers with live state: linked and selected for every row', async () => {
    const workspace = tempWorkspace()
    writeSelection({ sessionId: 'session-1', selected: ['planned'], updatedAt: '' })
    const tool = buildSkillQueryTool(queryManager())
    const agent = { id: 'session-1', session: { header: { cwd: workspace } } } as unknown as AgentLike

    const answer = await tool.execute({}, { agent } as never) as QueryAnswer

    expect(answer.workspace).toBe(workspace)
    expect(answer.total).toBe(2)
    expect(answer.skills.find((s) => s.name === 'planned')).toMatchObject({
      linked: true, selected: true, usable: true,
    })
    const container = answer.skills.find((s) => s.name === 'demo-pack')
    expect(container?.selected).toBe(false)
    // Containers load their DESCRIPTION.md under the shadow loader, so they
    // are as usable as anything else — no gate, no reason.
    expect(container?.usable).toBe(true)
    expect(container?.reason).toBeUndefined()
    rmSync(workspace, { recursive: true, force: true })
  })

  it('filters by keyword and by group', async () => {
    const workspace = tempWorkspace()
    const tool = buildSkillQueryTool(queryManager())
    const agent = { id: 'session-1', session: { header: { cwd: workspace } } } as unknown as AgentLike

    const byKeyword = await tool.execute({ query: 'CONTAINER' }, { agent } as never) as QueryAnswer
    expect(byKeyword.skills.map((s) => s.name)).toEqual(['demo-pack'])
    const byGroup = await tool.execute({ group: 'stored' }, { agent } as never) as QueryAnswer
    expect(byGroup.skills.map((s) => s.name)).toEqual(['planned'])
    rmSync(workspace, { recursive: true, force: true })
  })
})

/**
 * The model's own path: `skill_select` — the flip, and the one row type that
 * cannot be flipped usefully.
 */
describe('skill_select', () => {
  it('publishes exactly the selection the model asked for', async () => {
    const captured: SkillRegistration[][] = []
    const workspace = tempWorkspace()
    const tool = buildSkillSelectTool(spyManager(), spyBindings(captured))
    const agent = { id: 'session-1', session: { header: { cwd: workspace } } } as unknown as AgentLike

    await tool.execute({ slug: 'planned', selected: true }, { agent } as never)

    // The index rides along with every publish; what is under test is the
    // selection that gets installed alongside it.
    expect(captured[0].map((r) => r.name)).toEqual(['planned', INDEX_NAME])
    rmSync(workspace, { recursive: true, force: true })
  })

  it('accepts a container row — its DESCRIPTION.md is the loadable body', async () => {
    const captured: SkillRegistration[][] = []
    // A container admits by DESCRIPTION.md alone. Under the shadow loader that
    // document IS the body, so there is no dead line any more: the flip goes
    // through like any other row. (The pre-takeover refusal is gone.)
    const container: SkillsManager = {
      resolveRegistration: (slug: string) => (slug === 'demo-pack' ? registration('demo-pack') : undefined),
      listSkills: () => [],
    } as unknown as SkillsManager
    const tool = buildSkillSelectTool(container, spyBindings(captured))
    const agent = { id: 'session-1' } as unknown as AgentLike

    const result = await tool.execute({ slug: 'demo-pack', selected: true }, { agent } as never) as {
      applied: boolean
    }

    expect(result.applied).toBe(true)
    // The install carried the container's registration (and the index).
    expect(captured[0].map((r) => r.name)).toContain('demo-pack')
  })
})

/**
 * The catalog index skill.
 *
 * dsh's catalog only ever lists what the skill roots hold (plus what the
 * conversation's own layer registers), so a stored-but-unlinked skill is
 * invisible until enabled — and the model has no way to ask what exists. The
 * index rides along with every publish, selected or not, and carries the whole
 * list in the catalog's own shape: one line of standing cost, the full list
 * paid for only when the model loads it.
 */
describe('catalog index skill', () => {
  it('rides along even when nothing is selected', async () => {
    const captured: SkillRegistration[][] = []
    const agent = { id: 'session-1' } as unknown as AgentLike

    await applyToAgent(spyManager(), spyBindings(captured), agent, {
      sessionId: 'session-1', selected: [], updatedAt: '',
    })

    // Nothing selected → the index is the only thing published, which is what
    // makes the catalog non-empty for a conversation that has picked nothing.
    // The index plus one placeholder per unpicked own skill: nothing else is
    // visible, but every withheld name still explains itself if loaded.
    expect(captured[0].map((r) => r.name)).toEqual([INDEX_NAME, 'planned'])
  })

  it('carries the whole list with both state bits, in the catalog\'s own shape', async () => {
    const captured: SkillRegistration[][] = []
    const agent = { id: 'session-1' } as unknown as AgentLike

    await applyToAgent(spyManager(), spyBindings(captured), agent, {
      sessionId: 'session-1', selected: ['planned'], updatedAt: '',
    })

    const index = captured[0].find((r) => r.name === INDEX_NAME)
    expect(index).toBeDefined()
    // Same shape as dsh's own catalog lines.
    expect(index?.content).toContain('- `planned`: resolvable 【已联接·本会话已启用】')
    expect(index?.content).toContain('- `ghost`: unresolvable 【未联接·本会话未启用】')
    // An index has no files of its own, and must be model-invocable or dsh
    // filters the line out of the catalog entirely.
    expect(index?.resourceBase?.kind).toBe('opaque')
    expect(index?.invocation).toEqual({ modelInvocable: true, userInvocable: true })
  })

  it('folds a multi-line description onto one line, so the list cannot be torn apart', async () => {
    const captured: SkillRegistration[][] = []
    const multiline: SkillsManager = {
      resolveRegistration: () => undefined,
      enableBlocker: () => undefined,
      listSkills: () => ([{
        name: 'verbatim', description: '第一行\n\n第二行', group: 'stored', linked: false,
        source: 'user-dsh', level: 'user', kind: 'bundle', path: 'x', slug: 'verbatim',
      }] satisfies SkillSummary[]),
    } as unknown as SkillsManager
    const agent = { id: 'session-1' } as unknown as AgentLike

    await applyToAgent(multiline, spyBindings(captured), agent, {
      sessionId: 'session-1', selected: [], updatedAt: '',
    })

    const index = captured[0].find((r) => r.name === INDEX_NAME)
    expect(index?.content).toContain('- `verbatim`: 第一行 第二行 【')
    expect(index?.content).not.toContain('第一行\n')
  })
})
/**
 * Withheld skills are shadowed, not deleted.
 *
 * This plugin cannot remove a linked copy from dsh's global layer. What it can
 * do is register a nearer same-name entry in the conversation's own layer, and
 * dsh lets the nearest layer win a duplicate name outright. So an unpicked
 * skill is published as a placeholder whose body says "not enabled here".
 *
 * The tolerance matters as much as the shadow: if the name already lives in
 * the target layer, `register` throws, and rethrowing would take the whole
 * apply down — the conversation would lose its picked skills too. Only
 * placeholder registrations are allowed to fail that way.
 */
describe('withheld skills are shadowed', () => {
  it('publishes a placeholder for every unpicked own skill', async () => {
    const captured: SkillRegistration[][] = []
    const agent = { id: 'session-1' } as unknown as AgentLike

    await applyToAgent(spyManager(), spyBindings(captured), agent, {
      sessionId: 'session-1', selected: ['planned'], updatedAt: '',
    })

    const names = captured[0].map((r) => r.name)
    // 'planned' is picked so it publishes its real body; the other own skill
    // is withheld and must still appear, as a placeholder.
    expect(names).toContain('planned')
    expect(names).toContain(INDEX_NAME)
    const withheld = captured[0].filter((r) => r.description === WITHHELD_DESCRIPTION)
    for (const row of withheld) {
      expect(row.content).toContain(row.name)
    }
  })

  it('never publishes a placeholder for a name it also publishes in full', () => {
    // A placeholder that duplicated a real registration would be a second entry
    // for one name; `withPlaceholders` skips names already staged.
    const agent = { id: 'session-1' } as unknown as AgentLike
    const captured: SkillRegistration[][] = []
    return applyToAgent(spyManager(), spyBindings(captured), agent, {
      sessionId: 'session-1', selected: ['from-file'], updatedAt: '',
    }).then(() => {
      const byName = new Map<string, number>()
      for (const row of captured[0]) byName.set(row.name, (byName.get(row.name) ?? 0) + 1)
      for (const [, count] of byName) expect(count).toBe(1)
    })
  })
})
