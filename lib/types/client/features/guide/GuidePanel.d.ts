import type { UseMcpResult } from '../mcp/useMcp.ts';
import type { UseSkillsResult } from '../skills/useSkills.ts';
import type { UseManagerSettingsResult } from '../../shared/useManagerSettings.ts';
import type { Translate } from '../../shared/locales.ts';
export interface GuidePanelProps {
    skills: UseSkillsResult;
    mcp: UseMcpResult;
    /** The plugin's own settings; the announce switch lives here now. */
    settings: UseManagerSettingsResult;
    /** Bump the shell's refresh counter so the other tabs refetch. */
    refresh: () => void;
    t: Translate;
}
/** Guide tab. */
export declare function GuidePanel({ skills, mcp, settings, refresh, t }: GuidePanelProps): import("react").JSX.Element;
//# sourceMappingURL=GuidePanel.d.ts.map