/**
 * Guide tab. Two halves, in this order:
 *
 * 1. How the plugin works — one top-level heading per tool family (skills /
 *    MCP servers / local CLI tools) plus a "where the data lives" section, each
 *    explained by second-level topics. The copy that used to sit on the three
 *    management tabs lives here, so those tabs stay purely operational.
 * 2. Uninstall preparation — the escape hatch itself: give back skills ("撤销
 *    迁移" / "迁移"), inject every archived MCP server back, and list the files
 *    that must be removed by hand.
 *
 * The two heading levels are visually distinct on purpose (`.docH1` for the
 * families, `.groupH` for the topics inside them).
 *
 * Presentation over the skills/mcp hooks the shell already owns: this panel
 * triggers the shared API and asks the shell to bump its refresh counter, so
 * the other tabs stay in step without extra fetching.
 */
import { useState } from 'react'
import { Button, EmptyState, ErrorText, Switch } from '../../shared/ui.tsx'
import type { UseMcpResult } from '../mcp/useMcp.ts'
import type { UseSkillsResult } from '../skills/useSkills.ts'
import type { UseManagerSettingsResult } from '../../shared/useManagerSettings.ts'
import { api } from '../../shared/useApi.ts'
import { errorText, format } from '../../shared/format.ts'
import type { Translate } from '../../shared/locales.ts'
import css from '../../shared/settings-card.module.css'

export interface GuidePanelProps {
  skills: UseSkillsResult
  mcp: UseMcpResult
  /** The plugin's own settings; the announce switch lives here now. */
  settings: UseManagerSettingsResult
  /** Bump the shell's refresh counter so the other tabs refetch. */
  refresh: () => void
  t: Translate
}

/** A second-level topic: heading plus its paragraph. */
/**
 * One topic inside a family card: its name, the sentence that answers "what
 * does this control do", and any facts worth stating outright.
 *
 * A topic is a **row of the card**, not a heading with a paragraph under it,
 * so a family reads as one surface with a few topics in it — the same shape
 * the three management tabs use. Facts are a list because they are things to
 * check off, not a paragraph to parse.
 */
function Topic({ h, p, facts = [] }: { h: string; p?: string; facts?: string[] }) {
  return (
    <div className={css.topic}>
      <div className={css.topicHead}>{h}</div>
      {p ? <div className={css.descWrap}>{p}</div> : null}
      {facts.length > 0
        ? (
          <ul className={css.factList}>
            {facts.map((fact) => <li key={fact}>{fact}</li>)}
          </ul>
        )
        : null}
    </div>
  )
}

/** Guide tab. */
export function GuidePanel({ skills, mcp, settings, refresh, t }: GuidePanelProps) {
  const [busy, setBusy] = useState<'rollback' | 'migrate' | 'restore' | ''>('')
  const [message, setMessage] = useState('')

  const store = skills.store
  const storeRoot = store?.root || '~/.dsh/S-M-C'
  const storeCount = store?.count ?? 0
  const archivedCount = mcp.servers.filter((s) => s.archived).length

  // Conditional button: store populated → destructive rollback (red); store
  // empty but unmanaged skills on disk → constructive migration (green).
  const canRollback = storeCount > 0
  const canMigrate = storeCount === 0 && skills.userUnmanaged > 0
  const canRestoreMcp = archivedCount > 0
  const nothingToDo = !canRollback && !canMigrate && !canRestoreMcp

  const run = (which: 'rollback' | 'migrate' | 'restore', action: () => Promise<void>) => {
    setBusy(which)
    setMessage('')
    action()
      .catch((e) => { setMessage(errorText(e)) })
      .finally(() => { setBusy(''); refresh() })
  }

  const doRollback = () => run('rollback', async () => {
    const op = await api.rollbackStore()
    setMessage(op.failures.length === 0
      ? format(t('msgRollbackOk'), { moved: op.moved })
      : format(t('msgRollbackPartial'), { moved: op.moved, failed: op.failures.length }))
  })

  const doMigrate = () => run('migrate', async () => {
    const op = await api.reMigrateStore()
    setMessage(format(t('msgMigrateDone'), { moved: op.moved }))
  })

  const doRestore = () => run('restore', async () => {
    const restored = await api.restoreAllMcp()
    setMessage(format(t('msgRestoreDone'), { restored }))
  })

  return (
    <div className={css.panel}>
      <div className={css.section}>
        <div className={css.hGrow}>{t('panelGuide')}</div>
        <div className={css.descWrap}>{t('guideIntro')}</div>
        {/* The ask leads the page. At the foot it sat directly under the
            uninstall steps, where it read as "since you are about to remove
            this, leave a Star" — the wrong moment and the wrong tone. Up here
            it is said while the reader is still using the plugin. */}
        <div className={css.descWrap}>
          {t('starNoteA')}{' '}
          <a className={css.starLink} href="https://github.com/YpipaQ/dsh-s-m-c-center" target="_blank" rel="noreferrer">
            ⭐ Star
          </a>{' '}
          {t('starNoteB')}
        </div>
      </div>

      {/* One card per tool family. The heading names the family; the card holds
          its topics as rows, so a reader scans a few surfaces instead of
          reading one long column of prose. */}
      <div className={css.section}>
        <div className={css.groupH}>{t('guideSkillsH')}</div>
        <div className={css.card}>
          <Topic
            h={t('guideStoreH')}
            p={t('guideStoreP')}
            facts={[t('guideStoreA'), t('guideStoreB'), t('guideStoreC')]}
          />
          <Topic h={t('guideEnableH')} p={t('guideEnableP')} />
          <Topic
            h={t('guideSessionH')}
            p={t('guideSessionP')}
            facts={[t('guideSessionA'), t('guideSessionB')]}
          />
        </div>
      </div>

      <div className={css.section}>
        <div className={css.groupH}>{t('guideMcpH')}</div>
        <div className={css.card}>
          <Topic h={t('guideConnectH')} p={t('guideConnectP')} />
          <Topic h={t('guideArchiveH')} p={t('guideArchiveP')} />
        </div>
      </div>

      <div className={css.section}>
        <div className={css.groupH}>{t('guideCliH')}</div>
        <div className={css.card}>
          <Topic
            h={t('guideDiscoverH')}
            p={t('guideDiscoverP')}
            facts={[t('guideDiscoverA'), t('guideDiscoverB')]}
          />
        </div>
      </div>

      <div className={css.section}>
        <div className={css.groupH}>{t('guideDataH')}</div>
        <div className={css.card}>
          <Topic h={t('guideDataP')} facts={[t('guideDataA'), t('guideDataB')]} />
          <div className={css.topic}>
            <div className={css.pathList}>
              <div className={css.pathMain}>{storeRoot}{store === null ? '' : '/'}</div>
              <div className={css.pathSub}>{t('uninstallFilesList')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* The plugin's own switch. It belongs with the explanation, not with the
          management tabs (it changes nothing those tabs manage) and not with
          the uninstall block (where it read as an uninstall step). */}
      <div className={css.section}>
        <div className={css.groupH}>{t('announceTitle')}</div>
        <div className={css.card}>
          <div className={css.row}>
            <div className={css.main}>
              <div className={css.descWrap}>
                {settings.value?.announceToAgent === true ? t('announceOnNote') : t('announceOffNote')}
              </div>
            </div>
            <div className={css.actions}>
              <Switch
                checked={settings.value?.announceToAgent ?? false}
                disabled={settings.loading || settings.saving || settings.value === null}
                onChange={settings.toggleAnnounce}
                label={settings.loading
                  ? t('announceReading')
                  : (settings.value?.announceToAgent === true ? t('announceOnState') : t('announceOffState'))}
              />
            </div>
          </div>
          {settings.error ? <div className={css.row}><ErrorText>{settings.error}</ErrorText></div> : null}
        </div>
      </div>

      <div className={css.section}>
        <div className={css.hGrow}>{t('panelUninstall')}</div>
        <div className={css.descWrap}>{t('uninstallIntro')}</div>
        {message ? <ErrorText>{message}</ErrorText> : null}
        {nothingToDo
          ? <EmptyState title={t('uninstallNothing')} />
          : (
            <>
              {/* The two give-back actions share one card, because they are one
                  job with two halves: hand the skills back, hand the MCP
                  definitions back. Each row says what its button will do and
                  carries the button at the right edge, like every other row. */}
              <div className={css.card}>
                {canRollback || canMigrate
                  ? (
                    <div className={css.row}>
                      <div className={css.main}>
                        <div className={css.name}><span className={css.nameText}>{t('uninstallSkillsTitle')}</span></div>
                        {/* Full text, never clamped: this button moves files
                            back and removes links, and a reader has to see
                            exactly what it will do before pressing it. */}
                        <div className={css.descWrap}>{t('uninstallSkillsNote')}</div>
                      </div>
                      <div className={css.actions}>
                        {canRollback
                          ? (
                            <Button variant="danger" disabled={busy !== ''} onClick={doRollback}>
                              {busy === 'rollback' ? t('rollingBack') : t('rollback')}
                            </Button>
                          )
                          : null}
                        {canMigrate
                          ? (
                            <Button variant="success" disabled={busy !== ''} onClick={doMigrate}>
                              {busy === 'migrate' ? t('migratingSkills') : t('migrateSkills')}
                            </Button>
                          )
                          : null}
                      </div>
                    </div>
                  )
                  : null}
                {canRestoreMcp
                  ? (
                    <div className={css.row}>
                      <div className={css.main}>
                        <div className={css.name}><span className={css.nameText}>{t('uninstallMcpTitle')}</span></div>
                        <div className={css.descWrap}>{t('uninstallMcpNote')}</div>
                      </div>
                      <div className={css.actions}>
                        <Button variant="primary" disabled={busy !== ''} onClick={doRestore}>
                          {busy === 'restore' ? t('restoringMcp') : t('restoreAllMcp')}
                        </Button>
                      </div>
                    </div>
                  )
                  : null}
              </div>
            </>
          )}

        <div className={css.section}>
          <div className={css.groupH}>{t('uninstallFilesTitle')}</div>
          <div className={css.card}>
            <div className={css.topic}>
              <div className={css.descWrap}>{t('uninstallFilesNote')}</div>
              <div className={css.pathList}>
                <div className={css.pathMain}>{storeRoot}{store === null ? '' : '/'}</div>
                <div className={css.pathSub}>{t('uninstallFilesList')}</div>
              </div>
              <div className={css.descWrap}>{t('uninstallSettingsPath')}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
