/**
 * The shadow takeover: our own `skill` tool plus our own catalog publication.
 *
 * dsh's catalog listener only publishes when the *exact definition* it
 * registered is still what `ctx.tools.get('skill', agent)` resolves to
 * (tool-skill `:206-220`, asserted by its own spec `:754-772`). Registering a
 * same-named tool inside the agent's scope breaks that identity, so dsh stops
 * publishing its catalog — which is built from the skill roots and grows with
 * the machine, listing every linked skill whether or not this conversation
 * picked it.
 *
 * What replaces it is entirely ours:
 *
 * - The **shadow `skill` tool** loads a skill, but only one this conversation
 *   has enabled (the relay table's selection, index included). An unenabled
 *   name is a refusal with the way out, not a silent load: the switch the user
 *   flips finally decides what the model can *load*, not just what it sees.
 * - The **catalog publisher** is our own `agent/pre-step` listener that posts
 *   the same `<available_skills>` frame, but with exactly the entries this
 *   conversation publishes (the selection plus the index). Its message source
 *   uses a private kind, `smc-catalog`: dsh's catalog bookkeeping only
 *   recognizes its own `skill-catalog` kind, so the two catalogs never
 *   overwrite each other.
 *
 * `/name` is untouched: dsh's gesture listener is an independent pre-step that
 * resolves `user-invocable` skills through the skill service, not through the
 * tool, so the user's manual escape hatch survives the takeover.
 *
 * Everything here installs and unwinds with the conversation: the tool rides
 * the same injected fiber as the skill registrations (see `apply.ts`), and the
 * listener is registered through the plugin context whose teardown removes it.
 * @module
 */

import { createHash } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { renderSkillContent } from '@deepseek-ai/dsh-skill'
import type { SkillRegistration } from '@deepseek-ai/dsh-skill'
import type { SkillsManager } from '../skills/index.ts'
import { INDEX_NAME, buildIndexSkill, catalogEntriesOf, mergeCatalog } from '../skills/catalog.ts'
import { loadDshCatalog, loadNativeSkill } from './native-skills.ts'
import { groupOf } from './skill-groups.ts'
import { readSelection } from './engine.ts'
import type { AgentLike } from './tools.ts'
import { oneLine } from '../../shared/text.ts'

/** Message-source kind of our catalog frames — deliberately not dsh's. */
export const CATALOG_KIND = 'smc-catalog'

/**
 * The message-source kind dsh uses for its own catalog frame.
 *
 * Named here because this plugin has to *recognise* it: dsh's frame lists
 * every linked skill regardless of the conversation switch, so as long as it
 * survives the step the switch cannot control what the model is shown.
 */
export const NATIVE_CATALOG_KIND = 'skill-catalog'

/** One row of the model-facing catalog. */
export interface CatalogEntry {
  name: string
  description: string
}

/** The durable payload our catalog message records, mirroring dsh's shape. */
export interface SmcCatalogSource {
  readonly kind: 'smc-catalog'
  readonly form: 'catalog'
  /** Marks a replacement catalog rather than this session's first publication. */
  readonly update?: true
  readonly entries: readonly CatalogEntry[]
}

declare module '@deepseek-ai/dsh-llm' {
  interface MessageSourceMap {
    'smc-catalog': SmcCatalogSource
  }
}

/** Catalog identity, dsh-style: hash the entries, not the prose around them. */
export function smcDigest(entries: readonly CatalogEntry[]): string {
  const canonical = entries.map((entry) => JSON.stringify([entry.name, entry.description])).join('\n')
  return createHash('sha256').update(canonical).digest('hex')
}

/** What the session history says about our catalog frames (dsh `catalogHistory` twin). */
export interface CatalogHistory {
  /** Digest of the most recent frame still visible to the model, if any. */
  visibleDigest?: string
  /** True once any frame of ours exists in the session history. */
  published: boolean
}

/**
 * Read our frames out of the session's durable history.
 *
 * This is the half the first implementation missed: `decision.messages` only
 * covers the current step, so "already published?" asked against it is
 * always no — every turn re-appended a first-publication frame and none was
 * ever marked as a replacement (BUG-A3). dsh's own catalog walks
 * `session.eventAt` for the same reason; this is that walk, filtered to our
 * private kind.
 */
export function smcCatalogHistory(agent: AgentLike | undefined): CatalogHistory {
  const session = (agent as { session?: {
    seq?: number
    surface?: { nodes?: Iterable<number> }
    eventAt?: (index: number) => { type?: string; seq?: number; data?: { source?: { kind?: string; entries?: unknown } } } | undefined
  } | undefined })?.session
  if (session === undefined || typeof session.seq !== 'number' || typeof session.eventAt !== 'function') {
    return { published: false }
  }
  const visible = new Set(session.surface?.nodes ?? [])
  let published = false
  for (let index = session.seq - 1; index >= 0; index -= 1) {
    let event: ReturnType<NonNullable<typeof session.eventAt>> | undefined
    try {
      event = session.eventAt(index)
    } catch {
      continue // an unreadable slot is a hole, not the end of history
    }
    if (event === undefined) continue
    const source = event.data?.source
    if (event.type !== 'user/message' || source?.kind !== CATALOG_KIND) continue
    const entries = source.entries
    if (!Array.isArray(entries)) continue
    const digest = smcDigest(entries as readonly CatalogEntry[])
    published = true
    if (typeof event.seq === 'number' && visible.has(event.seq)) return { visibleDigest: digest, published }
  }
  return { published }
}

function escapeText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function renderLines(entries: readonly CatalogEntry[]): string[] {
  return entries.map((entry) => `- \`${entry.name}\`: ${escapeText(oneLine(entry.description))}`)
}

const TOOL_GUIDANCE = [
  "If the user names a skill, or the task clearly matches a skill's description, call the `skill` tool with the exact skill name before taking task actions. Load all applicable skills, then follow their full instructions. This catalog contains summaries only; do not infer or follow a skill's instructions until it has been loaded.",
  'A user may also invoke a skill directly; its <skill_content> block then appears in this conversation. Follow it, and do not call the `skill` tool again for that skill.',
]

/**
 * The model-facing catalog message. First publication states the frame;
 * a replacement says so explicitly, so the model drops names it saw earlier.
 */
export function renderSmcCatalog(entries: readonly CatalogEntry[], update: boolean): ReturnType<typeof createUserMessage> {
  const body = update
    ? [
        '<system-reminder>',
        'The available skill catalog changed. This complete catalog replaces every earlier available-skills list in this session:',
        '',
        '<available_skills>',
        ...renderLines(entries),
        '</available_skills>',
        '',
        'Use only names in this replacement catalog. If the user names a listed skill, or the task clearly matches its description, call the `skill` tool with the exact name before acting.',
        ...TOOL_GUIDANCE.slice(1),
        '</system-reminder>',
      ]
    : [
        '<system-reminder>',
        'A skill is a reusable set of task-specific instructions. The following skills are available in this session:',
        '',
        '<available_skills>',
        ...renderLines(entries),
        '</available_skills>',
        '',
        ...TOOL_GUIDANCE,
        '</system-reminder>',
      ]
  return createUserMessage({
    content: [{ type: 'text', text: body.join('\n') }],
    source: { kind: CATALOG_KIND, form: 'catalog', ...(update ? { update: true as const } : {}), entries },
  })
}

/**
 * What this step's message list should look like for `entries`.
 *
 * Three outcomes, mirroring dsh's own catalog listener:
 *
 * - The session history already shows these exact entries → nothing to do
 *   (`undefined`); this is the gate that stops a frame per turn (BUG-A3).
 * - The current step's message list already carries one of our frames → it is
 *   replaced **in place**, keeping its id.
 * - Otherwise a new frame is appended — marked as a replacement when the
 *   history shows an earlier publication, so the model drops names it saw
 *   before. A brand-new frame is appended as-is and never touched with a
 *   fabricated `id`.
 *
 * Only our own kind is considered — dsh's catalog messages are another
 * plugin's property here.
 */
export function nextCatalogDecision<T extends { id: string; source?: { kind?: string } }>(
  messages: readonly T[],
  entries: readonly CatalogEntry[],
  history: CatalogHistory = { published: false },
): readonly T[] | undefined {
  const digest = smcDigest(entries)
  /** dsh's frame still has to go even when ours is already correct. */
  const withoutNative = (list: readonly T[]): T[] =>
    list.filter((message) => {
      const source = message.source as { kind?: string } | undefined
      return source?.kind !== NATIVE_CATALOG_KIND
    })
  // The step's message list does not contain what earlier turns published
  // (that lives in the session history) — hence the history parameter. Our
  // frame is already the right one, so nothing is published — but dsh may
  // have added its own in this very step, and that one would contradict us.
  if (history.visibleDigest === digest) {
    const stripped = withoutNative(messages)
    return stripped.length === messages.length ? undefined : stripped
  }
  const existing = messages.find((message) => {
    const source = message.source as { kind?: string; entries?: unknown } | undefined
    if (source?.kind !== CATALOG_KIND || !Array.isArray(source.entries)) return false
    const readable = source.entries as readonly CatalogEntry[]
    return readable.every((entry) => typeof entry.name === 'string' && typeof entry.description === 'string')
  })
  if (existing !== undefined) {
    const source = existing.source as { entries: readonly CatalogEntry[] }
    if (smcDigest(source.entries) === digest) return undefined
  }
  // dsh publishes its own `skill-catalog` frame whenever its snapshot changes,
  // and that frame lists every linked skill regardless of this conversation's
  // switch. Both frames claim to replace every earlier list, so leaving dsh's
  // in place means the model reads two contradictory catalogs — and the one
  // that happens to come last wins. This listener is prepended (outermost), so
  // dropping dsh's frame here is what makes the switch final: the only catalog
  // left in the step is the one the switch produced.
  const others = withoutNative(messages)
  const published = renderSmcCatalog(entries, history.published || existing !== undefined)
  if (existing === undefined) return [...others, published as unknown as T]
  const replacement = { ...published, id: existing.id }
  return others.map((message) => (message.id === existing.id ? replacement as unknown as T : message))
}

const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/**
 * The shadow `skill` tool.
 *
 * Same name, same call shape, same rendered output as dsh's — but the gate is
 * this conversation's selection, read from the relay table. Loading a skill
 * the conversation never enabled is a refusal that says how to get it, which
 * is what makes the panel's switch real beyond visibility.
 *
 * **Names this manager cannot see still load.** dsh merges in-process providers
 * whose bodies live in package `assets/` and are absent from every skill root,
 * so a directory scan can never enumerate them (see `native-skills.ts`).
 * dsh owns those bodies and has already decided they are model-invocable; the
 * gate therefore treats "dsh offers it" as an authorization it must not
 * second-guess. Only a name that *neither* source knows is refused.
 *
 * @param skills - the manager the registrations resolve through.
 * @param ctx - plugin context, used to reach dsh's own skill registry.
 */
export function buildShadowSkillTool(skills: SkillsManager, ctx: Context) {
  return defineTool({
    name: 'skill',
    description: 'Load the full instructions for an available skill. Call this with the exact skill name from the session skill catalog before acting on a task that names or clearly matches that skill.',
    parameters: {
      name: { type: 'string', required: true, description: 'The exact skill name from the available skills list.' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          name: { type: 'string', required: true },
          provider: { type: 'string', required: true },
          resourceBase: { type: 'object', additionalProperties: true },
          content: { type: 'string', required: true },
        },
      },
      render: (_args: unknown, value: Parameters<typeof renderSkillContent>[0]) => [{ type: 'text', text: renderSkillContent(value) }],
    },
    async execute(args: { name: string }, exec: { agent?: AgentLike; signal?: AbortSignal }) {
      const name = typeof args.name === 'string' ? args.name : ''
      if (!SKILL_NAME.test(name)) throw new Error(`invalid skill name "${name}"`)
      const agent = exec.agent
      const workspace = agent?.session?.header?.cwd ?? ''
      const enabled = new Set(readSelection(agent?.id ?? '').selected)
      const rows = skills.listSkills(workspace)
      // Three groups, three policies — the split lives in `./skill-groups.ts`
      // so the loader, the catalog and the panel cannot drift apart.
      const group = groupOf(name, new Set(rows.map((row) => row.name)), INDEX_NAME)
      if (group === 'virtual') {
        const index = buildIndexSkill(rows, [...enabled])
        return {
          name: index.name,
          provider: index.source,
          ...(index.resourceBase !== undefined ? { resourceBase: { ...index.resourceBase } } : {}),
          content: index.content,
        }
      }
      // External: a skill this manager adopted keeps its store copy, which is
      // the body the user sees in the panel. This is the only group the switch
      // governs — they are linked into dsh's roots, so dsh lists them, and this
      // gate is what turns "linked but not picked" into "not loadable".
      const slug = rows.find((row) => row.name === name)?.slug
      const registration: SkillRegistration | undefined =
        slug === undefined || slug === '' ? undefined : skills.resolveRegistration(slug)
      if (group === 'external' && registration !== undefined) {
        if (!enabled.has(name)) {
          throw new Error(
            `skill "${name}" is not enabled in this conversation. Ask the user to enable it, or enable it yourself with the skill_select tool; skill_query lists what exists.`,
          )
        }
        return {
          name: registration.name,
          provider: registration.source,
          ...(registration.resourceBase !== undefined ? { resourceBase: { ...registration.resourceBase } } : {}),
          content: registration.content,
        }
      }
      // Native: dsh's own providers own the rest, and this plugin never
      // manages them — they are absent from every root we scan, so the panel
      // cannot list them and `skill_select` can never pick them. The rule for
      // this group is "not managed, pass through": dsh already decided they are
      // model-invocable, so refusing them here was never a choice, only a bug.
      if (group === 'native') {
        const native = await loadNativeSkill(ctx, name, {
          cwd: workspace,
          scope: agent,
          signal: exec.signal,
        })
        if (native !== undefined) return native
      }
      // An `external` row that resolves to no body is a stale selection entry,
      // not something dsh ever offered, so it is genuinely unavailable.
      throw new Error(`skill "${name}" is unknown or no longer available`)
    },
    presentCall(args: { name: string }) {
      return { card: 'generic' as const, title: `Load skill ${args.name}`, kind: 'read' as const, rawInput: args.name }
    },
  })
}

/**
 * Per-agent cache of the last published entries: a pre-step runs every turn,
 * and a full library scan per turn is exactly the cost this module exists to
 * avoid. Invalidated whenever the selection or the workspace changes.
 */
const lastPublished = new WeakMap<AgentLike, { workspace: string; selection: string; entries: CatalogEntry[] }>()

/**
 * Entries this conversation's catalog should show, with the scan cached.
 *
 * The cache key is workspace + selection, so a flip recomputes exactly once
 * and every untouched turn after it is a map lookup.
 */
/** One step decision, as loosely as this listener touches it. */
interface StepDecision {
  kind: string
  messages?: readonly unknown[]
}

/** What one `agent/pre-step` decision looks like to this listener. */
type PreStepNext = () => Promise<StepDecision>

/** The `agent/pre-step` listener signature this listener implements. */
type PreStepListener = (
  payload: { agent: AgentLike },
  next: PreStepNext,
) => Promise<StepDecision>

export function catalogEntriesFor(agent: AgentLike, skills: SkillsManager): CatalogEntry[] {
  const workspace = agent?.session?.header?.cwd ?? ''
  const selected = readSelection(agent?.id ?? '').selected
  const selection = selected.join(',')
  const cached = lastPublished.get(agent)
  if (cached !== undefined && cached.workspace === workspace && cached.selection === selection) {
    return cached.entries
  }
  const entries = catalogEntriesOf(skills.listSkills(workspace), selected)
  lastPublished.set(agent, { workspace, selection, entries })
  return entries
}

/**
 * Register our catalog publisher on the plugin context.
 *
 * Runs after the rest of the step's waterfall (`next()` first), appends or
 * replaces our frame, and never throws into the step: a catalog hiccup must
 * not fail the turn, so everything is wrapped.
 */
export function attachSmcCatalog(ctx: Pick<Context, 'on'> & Pick<Context, 'get'>, skills: SkillsManager): void {
  // `ctx.on` is generic over `keyof Events`, so a hand-written
  // `{ on(event: string, ...) }` shape stops being assignable the moment
  // cordis tightens that overload (it did, 4.0.2 -> 4.2.0). This single cast
  // is the honest version of the old duck type: the event name and the
  // listener's two parameters are stated exactly, and nothing else is widened.
  const listen = ctx.on as unknown as (
    event: 'agent/pre-step',
    listener: PreStepListener,
    options: { prepend: boolean },
  ) => unknown
  // `prepend` is what makes the switch mean anything. dsh registers its own
  // catalog listener in the base bundle, i.e. before us; a normal registration
  // ends up *inside* dsh's, so dsh's frame is written last and wins — which is
  // how a switched-off skill still appeared in the list the model read.
  // Prepending puts this listener outermost, so after `next()` resolves we are
  // the last writer and the published set is the one the switch chose.
  listen('agent/pre-step', async (
    { agent }: { agent: AgentLike },
    next: PreStepNext,
  ) => {
    const decision = await next()
    if (decision.kind === 'reject') return decision
    try {
      const messages = (decision.messages ?? []) as readonly { id: string; source?: { kind?: string } }[]
      const history = smcCatalogHistory(agent)
      const workspace = agent?.session?.header?.cwd
      // dsh's own set is the base: it is what the `skill` tool can serve, and
      // since 0.2.3-alpha.3 dsh publishes it whether or not we shadow the tool.
      // Publishing a narrower list here would claim to replace that complete
      // catalog with a subset — which is exactly what made six skills visible
      // and unloadable before. Falling back to ours keeps a broken registry
      // from erasing the frame the model already has.
      const fromDsh = await loadDshCatalog(ctx, { cwd: workspace, scope: agent })
      const ours = catalogEntriesFor(agent, skills)
      // The same three policies decide what the model is *shown*: external
      // skills appear only while switched on, native and virtual always. dsh
      // lists every linked skill regardless of the pick, so the withholding has
      // to happen here — otherwise the switch would have no visible effect.
      const ownRows = skills.listSkills(workspace)
      const picked = new Set(readSelection(agent?.id ?? '').selected)
      const withheld = ownRows
        .filter((row) => row.slug !== undefined && row.slug !== '')
        .filter((row) => !picked.has(row.name) && !picked.has(row.slug ?? ''))
        // The index is virtual, not external: it is shown and loadable always.
        // It has no row of its own, but a guard costs nothing and pins the rule.
        .filter((row) => row.name !== INDEX_NAME)
        .map((row) => row.name)
      const entries = fromDsh === undefined ? ours : mergeCatalog(fromDsh, ours, withheld)
      const nextMessages = nextCatalogDecision(messages, entries, history)
      if (nextMessages === undefined) return decision
      return { ...decision, messages: nextMessages }
    } catch {
      // A catalog hiccup must not become a failed turn; the next step retries.
      return decision
    }
  }, { prepend: true })
}
