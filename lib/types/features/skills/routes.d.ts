/**
 * The `/skills` route family.
 *
 * Every handler here is thin: validate the body, call one manager method,
 * answer. The fences (loopback, method, JSON body, 500) come from
 * `handle()` in the shared http layer, so what is left is the actual contract —
 * which field is required and which shape comes back.
 * @module
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver';
import type { ProvidedSkill } from '../../shared/protocol/index.ts';
import type { SkillsManager } from './manager.ts';
/**
 * What the route table needs beyond the manager, injected rather than imported.
 *
 * The provided-skill list lives in dsh's registry, which only the composition
 * root can reach (`ctx.get('skills')`). Passing it in keeps this module free of
 * a `Context` dependency and keeps the route table testable on its own.
 */
export interface SkillsRouteDeps {
    skills: SkillsManager;
    /**
     * Skills dsh itself provides, for the panel's read-only list.
     * `undefined` when the registry is unavailable — the route then reports an
     * empty list rather than failing.
     */
    providedSkills?: (cwd: string) => Promise<ProvidedSkill[] | undefined>;
}
/** Build the skills route table. */
export declare function skillsRoutes(deps: SkillsRouteDeps): WebRoute[];
//# sourceMappingURL=routes.d.ts.map