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
import type { Context } from '@deepseek-ai/cordis';
import { createUserMessage } from '@deepseek-ai/dsh-llm';
import type { SkillsManager } from '../skills/index.ts';
import type { AgentLike } from './tools.ts';
/**
 * The catalog message kind — dsh's own.
 *
 * This used to be a private `smc-catalog`. Making it dsh's `skill-catalog` is
 * what turns two competing catalogs into one: dsh's bookkeeping only recognises
 * its own kind, so publishing under it means dsh reads *our* frame as the last
 * publication and stops announcing a list of its own. One kind, one list, and
 * the switch decides what is in it.
 */
export declare const CATALOG_KIND = "skill-catalog";
/** One row of the model-facing catalog. */
export interface CatalogEntry {
    name: string;
    description: string;
}
/**
 * The durable payload a catalog message records — dsh's own shape, restated.
 *
 * dsh declares this in `dsh-tool-skill`, which this plugin does not depend on
 * (it is a host package, not a library). Restating it keeps the frame
 * byte-compatible: dsh's `catalogHistory` reads `entries` and `incomplete`
 * from the same source object, and its format migrations already admit the
 * kind as a first-party producer.
 */
export interface SmcCatalogSource {
    readonly kind: 'skill-catalog';
    readonly form: 'catalog';
    /** Marks a replacement catalog rather than this session's first publication. */
    readonly update?: true;
    /** Some discovery failed; entries contain only skills found in this observation. */
    readonly incomplete?: true;
    readonly entries: readonly CatalogEntry[];
}
declare module '@deepseek-ai/dsh-llm' {
    interface MessageSourceMap {
        'skill-catalog': SmcCatalogSource;
    }
}
/** Catalog identity, dsh-style: hash the entries, not the prose around them. */
export declare function smcDigest(entries: readonly CatalogEntry[]): string;
/** What the session history says about our catalog frames (dsh `catalogHistory` twin). */
export interface CatalogHistory {
    /** Digest of the most recent frame still visible to the model, if any. */
    visibleDigest?: string;
    /** True once any frame of ours exists in the session history. */
    published: boolean;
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
export declare function smcCatalogHistory(agent: AgentLike | undefined): CatalogHistory;
/**
 * The model-facing catalog message. First publication states the frame;
 * a replacement says so explicitly, so the model drops names it saw earlier.
 */
export declare function renderSmcCatalog(entries: readonly CatalogEntry[], update: boolean): ReturnType<typeof createUserMessage>;
/**
 * What this step's message list should look like for `entries`.
 *
 * The frame carries dsh's own kind, so there is only ever one catalog to
 * reason about: whatever dsh's listener appended earlier in this waterfall
 * *is* the frame we now correct.
 *
 * - The session history already shows these exact entries and the step carries
 *   no contradicting frame → nothing to do (`undefined`), the gate that stops
 *   a frame per turn.
 * - The step already carries a catalog frame → replaced **in place**, keeping
 *   its id, so the model does not accumulate one frame per turn.
 * - Otherwise a new frame is appended — marked as a replacement when the
 *   history shows an earlier publication, so the model drops names it saw
 *   before.
 */
export declare function nextCatalogDecision<T extends {
    id: string;
    source?: {
        kind?: string;
    };
}>(messages: readonly T[], entries: readonly CatalogEntry[], history?: CatalogHistory): readonly T[] | undefined;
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
export declare function buildShadowSkillTool(skills: SkillsManager, ctx: Context): import("@deepseek-ai/dsh-tools").ToolDefinition;
export declare function catalogEntriesFor(agent: AgentLike, skills: SkillsManager): CatalogEntry[];
/**
 * Register our catalog publisher on the plugin context.
 *
 * Runs after the rest of the step's waterfall (`next()` first), appends or
 * replaces our frame, and never throws into the step: a catalog hiccup must
 * not fail the turn, so everything is wrapped.
 */
export declare function attachSmcCatalog(ctx: Pick<Context, 'on'> & Pick<Context, 'get'>, skills: SkillsManager): void;
//# sourceMappingURL=shadow.d.ts.map