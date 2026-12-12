/**
 * The agent-facing half of the context engine: the `skill_select` tool the
 * model calls to enable/disable skills for its own conversation, plus the
 * apply-to-agent helper the routes and the lifecycle hook share.
 *
 * Installing the registrations is `./apply.ts`'s job — it owns the cordis
 * fiber lifetimes. What lives here is *deciding* what should be installed and
 * *reporting* what actually happened, honestly:
 *
 * - the requested state decides set/unset; nothing is flipped blind, so asking
 *   for `selected: true` on an already-selected skill is a no-op, not a
 *   surprise removal;
 * - the selection file is written **only after** an apply succeeded, so a
 *   failure can never leave the file (and the panel) claiming a skill is on;
 * - a failed apply is answered with `applied: false` + `error`, never thrown —
 *   the model needs to learn what state it left behind, and a bare throw tells
 *   it nothing.
 * @module
 */

import { defineTool } from '@deepseek-ai/dsh-tools'
import type { Context } from '@deepseek-ai/cordis'
import type { SkillRegistration } from '@deepseek-ai/dsh-skill'
import type { SkillsManager } from '../skills/index.ts'
import { buildIndexSkill, findProjectRoot } from '../skills/index.ts'
import type { ApplyOutcome, SkillBindings } from './apply.ts'
import type { ContextSelection } from './engine.ts'
import { commitSelection, planSelection, readSelection } from './engine.ts'
import { WITHHELD_DESCRIPTION } from './skill-groups.ts'
import { oneLine } from '../../shared/text.ts'

/** The slice of a real dsh Agent this engine touches. */
export interface AgentLike {
  /** Session id (stable across turns). */
  readonly id: string
  /** The agent's own (scoped) context — registrations land in its layer. */
  readonly ctx: Context
  /** Workspace the conversation runs in. */
  readonly session?: { header?: { cwd?: string } }
}

/**
 * The workspace a conversation runs in, as dsh reports it.
 *
 * Only the *skill list* depends on this now (project-level roots); which skills
 * a conversation has enabled does not — that is keyed by session id in the
 * relay table. See `./table.ts` for why that split matters.
 */
export function workspaceOfAgent(agent: AgentLike): string {
  return findProjectRoot(agent.session?.header?.cwd)
}

/**
 * Turn one selection into runtime registrations.
 * @returns the resolvable registrations, plus the slugs nothing could resolve
 *   (the canonical copy is gone) so the caller can report them.
 */
function registrationsFor(
  skills: SkillsManager,
  selection: ContextSelection,
): { registrations: SkillRegistration[]; missing: string[] } {
  const registrations: SkillRegistration[] = []
  const missing: string[] = []
  for (const slug of selection.selected) {
    const found = skills.resolveRegistration(slug)
    if (found === undefined) missing.push(slug)
    else registrations.push(found)
  }
  return { registrations, missing }
}

/** The slugs in `selection` whose canonical copy cannot be resolved. */
export function missingSlugs(skills: SkillsManager, selection: ContextSelection): string[] {
  return registrationsFor(skills, selection).missing
}

/**
 * Bring one conversation's agent in line with a selection.
 *
 * The lifecycle hook (a new or resumed conversation), the panel and the tool
 * all call this; it is idempotent, so calling it again with the same selection
 * costs nothing and never disturbs a working binding.
 *
 * `selection` exists because the caller has usually *just computed* the new
 * selection and the file still holds the old one. Re-reading the file here made
 * the panel apply one flip behind — it installed the previous set, answered
 * `applied: true` (the names had not changed, so the idempotent short-circuit
 * fired) and only then wrote the new file. The lifecycle hook passes nothing
 * and keeps reading the file, which is what "apply what this conversation
 * asked for" means at creation time.
 *
 * Never throws: the callers are on the session-creation path, where an
 * exception would veto the conversation itself.
 */
/**
 * What one conversation publishes: its resolved selection **plus the index**.
 *
 * Everything that installs registrations goes through here — the lifecycle hook
 * and the panel via {@link applyToAgent}, the model via `skill_select`. Sharing
 * it is what keeps the index in the model's catalog: an install replaces the
 * whole set, so a path that forgot the index would quietly drop it the first
 * time the model enabled a skill by itself.
 */
function publishSet(
  skills: SkillsManager,
  workspace: string,
  registrations: SkillRegistration[],
  selected: string[],
): SkillRegistration[] {
  return [...registrations, buildIndexSkill(skills.listSkills(workspace), selected)]
}

/**
 * How a withheld skill is described when its placeholder shadows it.
 *
 * Kept short and explicit: this string reaches the model's catalog, so it has
 * to read as "not available here", not as an error or as the real skill.
 */


/**
 * Append one same-name placeholder per own skill the conversation did not pick.
 *
 * A placeholder is a real registration, not a deletion: this plugin cannot
 * remove a linked copy from dsh's global layer, but it can put a nearer one in
 * front of it. The body is a single line telling the model to ask for the
 * switch, so a load attempt that slips past the catalog still explains itself
 * instead of returning someone else's instructions.
 *
 * Names already in `registrations` are skipped, and so are rows without a
 * slug — those are container directories, not loadable skills.
 * @param skills - the manager, for the workspace's own skill rows.
 * @param workspace - the conversation's cwd, which decides which rows apply.
 * @param selected - the slugs this conversation switched on.
 * @param registrations - the set already being published for it.
 * @returns the set with placeholders appended.
 */
function withPlaceholders(
  skills: SkillsManager,
  workspace: string,
  selected: readonly string[],
  registrations: SkillRegistration[],
): SkillRegistration[] {
  const taken = new Set(registrations.map((registration) => registration.name))
  const picked = new Set(selected)
  const staged = [...registrations]
  for (const row of skills.listSkills(workspace)) {
    if (row.slug === undefined || row.slug === '') continue
    if (picked.has(row.name) || picked.has(row.slug)) continue
    if (taken.has(row.name)) continue
    taken.add(row.name)
    staged.push({
      name: row.name,
      description: WITHHELD_DESCRIPTION,
      content: `本会话未启用技能「${row.name}」。请在「会话技能」中开启它，或让用户开启后再试。`,
      source: 'runtime' as never,
      resourceBase: { kind: 'opaque' as const, description: 'hidden' },
    } as never)
  }
  return staged
}

export async function applyToAgent(
  skills: SkillsManager,
  bindings: SkillBindings,
  agent: AgentLike,
  selection?: ContextSelection,
): Promise<ApplyOutcome> {
  const workspace = workspaceOfAgent(agent)
  const chosen = selection ?? readSelection(agent.id)
  const { registrations, missing } = registrationsFor(skills, chosen)
  const publish = publishSet(skills, workspace, registrations, chosen.selected)
  // Hide every own skill this conversation did not pick, by registering a
  // same-name placeholder into the agent's own layer.
  //
  // dsh merges layers per read and lets the *nearest* layer win a duplicate
  // name outright, so a placeholder registered through `agent.ctx` should
  // shadow the linked copy in dsh's global layer. When that holds, the
  // per-conversation switch stops needing the shadow catalog frame at all:
  // dsh's own catalog already lists exactly the right set.
  //
  // `withPlaceholders` is deliberately tolerant. Registering into the layer
  // that already owns the name throws ("Duplicate names within one layer"), and
  // that is precisely the case where the mechanism does not apply — the switch
  // then falls back to filtering the published catalog, which is known to work.
  const staged = withPlaceholders(skills, workspace, chosen.selected, publish)
  return bindings.ensureAgent(agent, agent.ctx, staged, missing)
}

/**
 * Drop the slugs nothing could resolve, so a phantom name never reaches the
 * selection file and the copy never reports a skill that is not there.
 */
export function withoutMissing(selection: ContextSelection, missing: string[]): ContextSelection {
  if (missing.length === 0) return selection
  const gone = new Set(missing)
  return {
    ...selection,
    selected: selection.selected.filter((slug) => !gone.has(slug)),
    // A phantom name must not survive in the conversation's diff either: `on`
    // is the list that re-adds slugs, so dropping it there is what keeps a
    // deleted skill from coming back if a same-named copy is adopted later.
    ...(selection.overrides === undefined ? {} : {
      overrides: {
        on: selection.overrides.on.filter((slug) => !gone.has(slug)),
        off: selection.overrides.off,
      },
    }),
  }
}

/** The result shape `skill_select` answers with. */
interface SkillSelectResult {
  slug: string
  /** Whether `slug` ended up selected — the *outcome*, not the request. */
  selected: boolean
  selectedAll: string[]
  applied: boolean
  /** Slugs the selection named whose canonical copy is gone. */
  missing: string[]
  /** Why nothing was applied ('' when it was). */
  error: string
}

/**
 * The `skill_select` tool: the model's only sanctioned way to change which
 * skills its conversation sees. Plans the change, applies it through the
 * calling agent's own context, and persists only once that worked.
 */
export function buildSkillSelectTool(skills: SkillsManager, bindings: SkillBindings) {
  return defineTool({
    name: 'skill_select',
    description:
      '为本对话启用或停用一个技能（写入会话的技能选择配置并立即生效）。' +
      '仅可启用管理页清单中的技能；默认全部未选。',
    parameters: {
      slug: { type: 'string', required: true, description: '技能 slug（储存库目录名或登记表 slug）' },
      selected: { type: 'boolean', required: true, description: 'true=为本对话启用，false=停用' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          slug: { type: 'string' },
          selected: { type: 'boolean' },
          selectedAll: { type: 'array', items: { type: 'string' } },
          applied: { type: 'boolean' },
          missing: { type: 'array', items: { type: 'string' } },
          error: { type: 'string' },
        },
      },
      // Read the *result*, never the request: the previous version echoed the
      // argument, so asking to enable an already-enabled skill reported
      // "已启用" while the call had actually disabled it.
      render: (_args, value) => {
        const v = value as Partial<SkillSelectResult> | null
        if (v === null || typeof v !== 'object' || typeof v.slug !== 'string') {
          return [{ type: 'text', text: 'skill_select 完成' }]
        }
        const all = JSON.stringify(v.selectedAll ?? [])
        if (v.applied !== true) {
          return [{ type: 'text', text: `技能 ${v.slug} 未生效（${v.error || '原因未知'}）；本对话当前选择：${all}` }]
        }
        const gone = (v.missing?.length ?? 0) > 0 ? `；另有 ${v.missing?.length} 个已不存在，未列入` : ''
        return [{ type: 'text', text: `技能 ${v.slug} ${v.selected ? '已启用' : '已停用'}${gone}；本对话当前选择：${all}` }]
      },
    },
    execute: async (args, exec) => {
      const agent = exec.agent as AgentLike | undefined
      if (agent === undefined) throw new Error('skill_select 只能在会话内调用')
      const workspace = workspaceOfAgent(agent)
      // Containers (a directory with only DESCRIPTION.md) are injectable like
      // any other row: the shadow loader serves their DESCRIPTION.md as the
      // body, which is exactly what that file is for. The old refusal predates
      // the shadow takeover, when a dead line was all an enable produced.
      const planned = planSelection(agent.id, args.slug, args.selected)
      const { registrations, missing } = registrationsFor(skills, planned)
      try {
        const outcome = await bindings.ensureAgent(
          agent, agent.ctx, publishSet(skills, workspace, registrations, planned.selected), missing,
        )
        // Persist what can actually be resolved: the file is the panel's and
        // the next session's source of truth, so a slug whose copy is gone must
        // not be written into it.
        const keep = withoutMissing(planned, outcome.missing)
        if (outcome.applied) commitSelection(keep)
        return {
          slug: args.slug,
          selected: keep.selected.includes(args.slug),
          selectedAll: keep.selected,
          applied: outcome.applied,
          missing: outcome.missing,
          error: outcome.error ?? '',
        }
      } catch (error) {
        // Nothing was applied, so nothing was written: report the state the
        // conversation is really in rather than the one that was requested.
        const current = readSelection(agent.id)
        return {
          slug: args.slug,
          selected: current.selected.includes(args.slug),
          selectedAll: current.selected,
          applied: false,
          missing,
          error: String((error as Error)?.message ?? error),
        }
      }
    },
  })
}

/** One row of `skill_query`'s answer. */
interface QueryRow {
  name: string
  description: string
  group: 'native' | 'stored' | 'registered'
  level: 'project' | 'user'
  /** Linked into a skills root → every conversation already sees it. */
  linked: boolean
  /** Enabled in *this* conversation. */
  selected: boolean
  slug?: string
  /** Whether a flip / load can actually do something with it. */
  usable: boolean
  /** Why not, when not usable. */
  reason?: string
}

interface QueryResult {
  workspace: string
  total: number
  skills: QueryRow[]
}

/** An optional string argument, whatever shape the caller sent. */
function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * The discovery channel: everything the manager knows about this workspace,
 * computed **at call time** — never a baked snapshot.
 *
 * It exists because the catalog only lists what is linked, so a stored-but-
 * unlinked skill is invisible to the model until enabled, and the model had no
 * way to ask. The answer is plain JSON: the previous attempt shipped the list
 * as a loadable pseudo-skill instead, which made the model run a command and
 * handed it a stale, workspace-scoped copy that went stale the moment a
 * selection changed.
 */
export function buildSkillQueryTool(skills: SkillsManager) {
  return defineTool({
    name: 'skill_query',
    description:
      '查询本工作区可见的技能清单（只读，动态计算）。返回全部技能：描述、分组、是否已联接（全局可见）、' +
      '本会话是否已启用，以及未启用原因。要找的技能不在目录里时先查这里。',
    parameters: {
      // Absent `required` is what makes a parameter optional.
      query: { type: 'string', description: '按名称或描述的关键词过滤（不区分大小写）' },
      group: { type: 'string', description: '按分组过滤：native / stored / registered' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          workspace: { type: 'string' },
          total: { type: 'number' },
          skills: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                name: { type: 'string' },
                description: { type: 'string' },
                group: { type: 'string' },
                level: { type: 'string' },
                linked: { type: 'boolean' },
                selected: { type: 'boolean' },
                slug: { type: 'string' },
                usable: { type: 'boolean' },
                reason: { type: 'string' },
              },
            },
          },
        },
      },
      render: (_args, value) => {
        const v = value as Partial<QueryResult> | null
        if (v === null || typeof v !== 'object' || !Array.isArray(v.skills)) {
          return [{ type: 'text', text: 'skill_query 完成' }]
        }
        const lines = v.skills.map((s) => {
          const state = [
            s.linked ? '已联接' : '未联接',
            s.selected ? '本会话已启用' : '本会话未启用',
            ...(s.reason ? [s.reason] : []),
          ].join('·')
          return `- \`${s.name}\`: ${oneLine(s.description || s.name)} 【${state}】`
        })
        return [{
          type: 'text',
          text: [`本工作区可见技能共 ${v.total ?? v.skills.length} 条（本次查询动态计算）。`, ...lines,
            '未启用但需要：用 skill_select 启用，或请用户在「会话技能」小窗勾选。'].join('\n'),
        }]
      },
    },
    execute: async (args, exec) => {
      const agent = exec.agent as AgentLike | undefined
      if (agent === undefined) throw new Error('skill_query 只能在会话内调用')
      const workspace = workspaceOfAgent(agent)
      const selected = new Set(readSelection(agent.id).selected)
      const keyword = text(args.query).toLowerCase()
      const group = text(args.group).toLowerCase()
      const rows = skills
        .listSkills(workspace)
        .filter((it) => (group === '' || it.group === group))
        .filter((it) => (
          keyword === ''
          || it.name.toLowerCase().includes(keyword)
          || it.description.toLowerCase().includes(keyword)
        ))
        .map((it): QueryRow => {
          const chosen = it.slug !== undefined && selected.has(it.slug)
          return {
            name: it.name,
            description: it.description,
            group: it.group,
            level: it.level,
            linked: it.linked,
            selected: chosen,
            slug: it.slug,
            // Containers load too now (their DESCRIPTION.md is the body), so
            // nothing is gated off here any more.
            usable: true,
          }
        })
      return { workspace, total: rows.length, skills: rows }
    },
  })
}
