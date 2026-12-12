/**
 * The three groups a skill name can belong to, and who decides each one.
 *
 * The loader, the catalog and the panel must all agree on this split, or the
 * switch stops meaning "show this to the agent" and starts meaning "refuse
 * this at random". Keeping the classification in one place is what makes that
 * possible.
 *
 * 1. **native** — owned by dsh, body in an npm package `assets/` or in one of
 *    dsh's own roots. Not ours: never listed in the panel, never selectable,
 *    and **always allowed** — we have no standing to refuse what dsh itself
 *    offers, and doing so is what once left six skills visible and unloadable.
 * 2. **virtual** — synthesised here (`smc-skill-index`). **Always shown and
 *    always loadable**: it is the pointer the model uses to discover the rest,
 *    so gating it would hide the map behind the territory.
 * 3. **external** — a skill this manager adopted: a directory in one of the
 *    four roots, or an entry in the store / registry. **Shown and loadable only
 *    while the conversation's switch has it on.**
 * @module
 */
/** Which of the three groups a name belongs to. */
export type SkillGroupKind = 'native' | 'virtual' | 'external';
/**
 * Catalog text of a placeholder — the same-name shadow of a withheld skill.
 *
 * It doubles as identity: the registration loop treats a failure carrying this
 * description as expected, because it means the name already lives in the
 * layer we are registering into, and re-throws anything else.
 */
export declare const WITHHELD_DESCRIPTION = "\u672C\u4F1A\u8BDD\u672A\u542F\u7528\uFF08\u5728\u300C\u4F1A\u8BDD\u6280\u80FD\u300D\u4E2D\u5F00\u542F\uFF09";
/** The names this manager owns, split the way the switch needs them. */
export interface SkillClassification {
    /** Adopted skills by name — the only group the switch governs. */
    external: Set<string>;
    /** Whether `name` is the synthesised index skill. */
    isVirtual: (name: string) => boolean;
}
/**
 * Classify a name against what this manager knows.
 *
 * A name is `external` exactly when this manager can resolve a body for it —
 * which is the same test the loader applies, so the classification cannot
 * drift from what actually loads. Anything dsh offers beyond that set is
 * `native`; the index is `virtual` by name.
 * @param name - the skill name being classified.
 * @param ownedNames - names the manager can resolve (see `listSkills`).
 * @param indexName - the synthesised index skill's name.
 * @returns the group kind.
 */
export declare function groupOf(name: string, ownedNames: ReadonlySet<string>, indexName: string): SkillGroupKind;
//# sourceMappingURL=skill-groups.d.ts.map