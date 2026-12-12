/**
 * The /api/dsh-s-m-c-center route family — the browser half's only data path.
 *
 * This module owns nothing but the assembly: it collects the per-feature route
 * tables into the one list the host registers. Each feature's own `routes.ts`
 * holds its handlers, and the shared trust fence they all sit behind
 * (loopback-only, with browser same-origin markers) lives in `shared/http.ts`.
 *
 * Reading this file should tell you what the plugin exposes, not how any of it
 * works — that is the split the feature directories are for.
 * @module
 */

import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import type { ManagerSettings, ProvidedSkill } from './shared/protocol/index.ts'
import { skillsRoutes } from './features/skills/index.ts'
import type { SkillsManager } from './features/skills/index.ts'
import { mcpRoutes } from './features/mcp/index.ts'
import type { McpManager } from './features/mcp/index.ts'
import { cliRoutes } from './features/cli/index.ts'
import type { CliManager } from './features/cli/index.ts'
import { contextRoutes } from './features/context/index.ts'
import type { AgentLike, ApplyOutcome, ContextSelection } from './features/context/index.ts'
import { settingsRoutes } from './features/settings/routes.ts'

export interface RoutesDeps {
  skills: SkillsManager
  mcp: McpManager
  cli: CliManager
  /**
   * Live agent registry, when the host provides one: flipping a switch in the
   * panel applies immediately to a running conversation through it.
   */
  agents?: { get(id: string): AgentLike | undefined }
  /**
   * Apply one live conversation's selection. Resolves with what really
   * happened — the context route persists only when `applied` is true. Called
   * with the selection the route just planned, so a flush of the panel applies
   * *that* set rather than the one still in the file.
   */
  applyToAgent?: (agent: AgentLike, selection: ContextSelection) => Promise<ApplyOutcome>
  /**
   * Skills dsh itself provides, for the panel's read-only list.
   *
   * Supplied by the composition root because reaching dsh's registry needs a
   * `Context`, which this assembly layer deliberately does not hold.
   */
  providedSkills?: (cwd: string) => Promise<ProvidedSkill[] | undefined>
  /** Read the plugin's own persisted settings ($STORE_ROOT/settings.json). */
  readOwnSettings: () => ManagerSettings
  /** Persist new settings, then re-apply surfaces; returns what landed. */
  writeOwnSettings: (next: ManagerSettings) => ManagerSettings
}

/**
 * Build every /api/dsh-s-m-c-center route (exact paths).
 * @param deps - skills engine, MCP connection manager, and CLI manager.
 * @returns the route registrations.
 */
export function makeRoutes(deps: RoutesDeps): { routes: WebRoute[]; settingsRoutes: WebRoute[] } {
  const settings = settingsRoutes({
    readOwnSettings: deps.readOwnSettings,
    writeOwnSettings: deps.writeOwnSettings,
  })
  return {
    // Everything that operates on data. The settings routes are kept apart so
    // the composition root can register them even while `enabled` is false —
    // otherwise turning the plugin off would take its own settings page down
    // with it, and with no dsh settings section left there would be no way
    // back in short of hand-editing the JSON.
    routes: [
      ...skillsRoutes({ skills: deps.skills, providedSkills: deps.providedSkills }),
      ...contextRoutes({
        skills: deps.skills,
        get agents() { return deps.agents },
        applyToAgent: deps.applyToAgent,
      }),
      ...mcpRoutes(deps.mcp),
      ...cliRoutes(deps.cli),
    ],
    settingsRoutes: settings,
  }
}
