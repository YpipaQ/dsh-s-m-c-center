/**
 * Skills tab view — one list, four groups.
 *
 * Every row shows which of the four groups it belongs to (native / stored /
 * registered / the link state as its own flag) and offers exactly the
 * operations its group allows:
 *
 * - native:      迁移入库 (canonical copy → store, link back in place)
 * - stored:      联接 / 删除 (the canonical copy goes — the only delete)
 * - registered:  联接 / 取消登记 (the external copy stays where it lives)
 * - untracked:   a link on disk with no ledger record — red flag, with
 *                验证 / 删除联接 instead of the normal actions
 *
 * Deletion is store-only: the plugin destroys nothing but its own canonical
 * copies, because everything else on disk belongs to the user or to another
 * tool. The row offers it exactly where it applies.
 *
 * Migration is deliberately one-way here. Undoing it is an uninstall-time
 * concern, so the bulk 撤销迁移 lives on the Guide tab's uninstall prep.
 *
 * Pure presentation over {@link useSkills}: it owns no state beyond the scan
 * section and never calls the API directly.
 */
import { useState } from 'react'
import { Badge, Button, ConfirmButton, EmptyState, ErrorText, Loading, Switch } from '../../shared/ui.tsx'
import type { UseSkillsResult } from './useSkills.ts'
import type { UseContextsResult } from './useContexts.ts'
import { format, shortText } from '../../shared/format.ts'
import type { SkillGroup } from '../../../shared/protocol/index.ts'
import type { SkillsMcpKey, Translate } from '../../shared/locales.ts'
import css from '../../shared/settings-card.module.css'

export interface SkillsPanelProps {
  skills: UseSkillsResult
  contexts: UseContextsResult
  t: Translate
}

/** Locale key per group badge. */
const GROUP_KEY: Record<SkillGroup, SkillsMcpKey> = {
  native: 'groupNative',
  stored: 'groupStored',
  registered: 'groupRegistered',
}

/** Skills tab. */
export function SkillsPanel({ skills, contexts, t }: SkillsPanelProps) {
  return (
    <div className={css.panel}>
      {/* Order is by how often a reader needs it: the list they came for, then
          the two things they came for rarely, each folded to one quiet line.
          The header row carries the count, so "how many do I have" is answered
          before anything is expanded. */}
      <div className={css.inline}>
        <div className={css.hGrow}>
          {t('skillList')}
          {skills.total > 0 ? <span className={css.count}>{format(t('listCount'), { n: skills.total })}</span> : null}
        </div>
      </div>
      {/* Search and refresh share one row: they are the two ways to change what
          the list shows, and the refresh button used to float on its own line
          with nothing to say it belonged to the list. */}
      <Toolbar skills={skills} t={t} />
      <Messages skills={skills} />
      <SkillList skills={skills} t={t} />

      <ContextSection contexts={contexts} t={t} />
      <ProvidedSection skills={skills} t={t} />
      <RegisterSection skills={skills} t={t} />
    </div>
  )
}

/** Search box and refresh, on one line. */
function Toolbar({ skills, t }: { skills: UseSkillsResult; t: Translate }) {
  return (
    <div className={css.inline}>
      <input
        className={css.inputGrow}
        placeholder={t('phSearchSkill')}
        value={skills.query}
        onChange={(e) => { skills.setQuery(e.target.value) }}
      />
      <Button onClick={skills.reload} disabled={skills.refreshing}>{t('refresh')}</Button>
    </div>
  )
}

/** Errors and transient action feedback. */
function Messages({ skills }: { skills: UseSkillsResult }) {
  return (
    <>
      {skills.message ? <ErrorText>{skills.message}</ErrorText> : null}
      {skills.error ? <ErrorText>{skills.error}</ErrorText> : null}
    </>
  )
}

/**
 * Phase two: the workspace default skill selection, folded behind a toggle —
 * day-to-day the page is about the stored list, so the block stays collapsed.
 *
 * Only the default (`_default`) is offered: it is the selection every
 * conversation without a file of its own inherits, so it is the one a human
 * needs to set. A conversation's own selection is the agent's business — it
 * writes one through the `skill_select` tool at any time.
 */
function ContextSection({ contexts, t }: { contexts: UseContextsResult; t: Translate }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={css.collapsible}>
      <button type="button" className={css.collapsibleHead} onClick={() => { setOpen((v) => !v) }}>
        <span className={css.collapsibleChev}>{open ? '▾' : '▸'}</span>
        <span className={css.collapsibleLabel}>{t('contextTitle')}</span>
        {/* The chevron already says "this opens"; a second 展开/收起 word next to
            the count said it twice and made the two grey labels read as one
            run-on. */}
        <span className={css.collapsibleAction}>{format(t('contextCount'), { n: contexts.defaultCount })}</span>
      </button>
      {open
        ? (
          <div className={css.section}>
            {/* One sentence says what this block decides; the storage path is a
                debugging detail, so it lives on the line's title rather than
                taking a line of its own. The old copy restated the heading's
                own subject and then explained the relay table at length. */}
            {/* Three things, three lines: what the block decides, which list
                the switches belong to, and the refresh. Sharing one row made
                the sentence, the label and the button read as one run-on. */}
            <div className={css.descWrap} title={format(t('contextTableNote'), { path: contexts.tablePath || '—' })}>
              {t('contextNote')}
            </div>
            <div className={css.inline}>
              {/* No second label: the sentence above already says these are the
                  new conversation's defaults, and repeating it just added a
                  line to read before reaching the switches. */}
              <Button onClick={contexts.reload}>{t('refresh')}</Button>
            </div>
            {contexts.message ? <ErrorText>{contexts.message}</ErrorText> : null}
            <div className={css.scanList}>
              {contexts.candidates.length === 0
                ? <div className={css.note}>{t('contextNoCandidates')}</div>
                : contexts.candidates.map((skill) => {
                  const slug = skill.slug ?? ''
                  const on = contexts.checked[slug] === true
                  return (
                    <div key={slug || skill.path} className={css.row}>
                      <div className={css.main}>
                        <div className={css.name}><span className={css.nameText}>{skill.name}</span></div>
                        {skill.description.trim() === ''
                          ? null
                          : <div className={css.desc}>{shortText(skill.description)}</div>}
                      </div>
                      <Switch
                        checked={on}
                        disabled={contexts.busySlug === slug}
                        onChange={() => { contexts.toggle(slug) }}
                        label={on ? t('injectOn') : t('injectOff')}
                      />
                    </div>
                  )
                })}
            </div>
          </div>
        )
        : null}
    </div>
  )
}

/** Pick-a-directory flow for registering external skills (copies stay put). */
/**
 * What dsh itself provides, listed for reference only.
 *
 * These rows deliberately have **no buttons**: the bodies live inside dsh's own
 * packages, so linking, migrating or deleting them is not a thing this plugin
 * could honestly offer. They are here because the loader has always served
 * them and a reader had no way to see that — the panel used to show only what
 * it manages, which reads as "these are all the skills there are".
 * @param props.skills - the tab controller; only `provided` is used.
 * @param props.t - translator.
 */
function ProvidedSection({ skills, t }: { skills: UseSkillsResult; t: Translate }) {
  const [open, setOpen] = useState(false)
  const rows = skills.provided
  if (rows.length === 0) return null
  // Folded by default: these are read-only and nobody acts on them, so they
  // were taking three lines of the page's attention to say "these exist".
  return (
    <div className={css.collapsible}>
      <button type="button" className={css.collapsibleHead} onClick={() => { setOpen((v) => !v) }}>
        <span className={css.collapsibleChev}>{open ? '▾' : '▸'}</span>
        <span className={css.collapsibleLabel}>{t('groupProvided')}</span>
        <span className={css.collapsibleAction}>{rows.length}</span>
      </button>
      {open
        ? (
          <div className={css.section}>
            <div className={css.desc}>{t('providedHint')}</div>
            {rows.map((row) => (
              <div key={row.name} className={css.row}>
                <div className={css.rowHead}>
                  <div className={css.name}>
                    <span className={css.nameText}>{row.name}</span>
                    {!row.modelInvocable && <Badge>{t('providedNotModel')}</Badge>}
                  </div>
                </div>
                <div className={css.desc}>
                  {row.description}
                  {row.provider !== '' ? ` — ${row.provider}` : ''}
                </div>
              </div>
            ))}
          </div>
        )
        : null}
    </div>
  )
}

function RegisterSection({ skills, t }: { skills: UseSkillsResult; t: Translate }) {
  const scan = skills.scan
  const [open, setOpen] = useState(false)
  // Registering is a setup step, not a daily one. Folded by default so the
  // page leads with the list; the scan state reopens it on its own, because a
  // result the user asked for must never appear to have vanished.
  const shown = open || scan.items.length > 0 || scan.busy || scan.error !== ''
  return (
    <div className={css.collapsible}>
      <button type="button" className={css.collapsibleHead} onClick={() => { setOpen((v) => !v) }}>
        <span className={css.collapsibleChev}>{shown ? '▾' : '▸'}</span>
        <span className={css.collapsibleLabel}>{t('registerSkill')}</span>
      </button>
      {shown ? (
      <div className={css.section}>
      <div className={css.inline}>
        <div className={css.descWrap}>{t('registerHint')}</div>
        <Button onClick={skills.refreshRegistry} disabled={skills.refreshing}>{t('refreshRegistry')}</Button>
      </div>
      <div className={css.inline}>
        <input
          className={css.inputGrow}
          placeholder={t('phRegisterDir')}
          value={scan.dir}
          onChange={(e) => { skills.setScanDir(e.target.value) }}
        />
        <Button
          onClick={skills.chooseDir}
          disabled={scan.pickerUnavailable}
          title={scan.pickerUnavailable ? t('msgPickerUnavailable') : undefined}
        >
          {t('chooseFolder')}
        </Button>
        <Button disabled={scan.busy} onClick={skills.doScan}>
          {scan.busy ? t('scanning') : t('scanDir')}
        </Button>
      </div>
      {scan.error ? <ErrorText>{scan.error}</ErrorText> : null}
      {scan.pickerUnavailable ? <div className={css.note}>{t('msgPickerUnavailable')}</div> : null}
      {scan.items.length > 0
        ? (
          <div className={css.scanList}>
            {scan.items.map((it) => (
              <label key={it.sourcePath} className={css.row}>
                <input
                  type="checkbox"
                  disabled={it.oversize}
                  checked={!!scan.selected[it.sourcePath]}
                  onChange={() => { skills.toggleSelect(it.sourcePath) }}
                />
                <div className={css.main}>
                  <div className={css.name}>
                    <span className={css.nameText}>
                      {it.name}{it.kind === 'bundle' ? t('suffixDir') : t('suffixFile')}
                      {it.oversize ? t('suffixOversize') : ''}
                    </span>
                  </div>
                  {it.description ? <div className={css.desc}>{it.description}</div> : null}
                </div>
              </label>
            ))}
            <Button disabled={scan.busy} onClick={skills.doRegister}>
              {format(t('registerSelected'), { n: Object.keys(scan.selected).length })}
            </Button>
          </div>
        )
        : null}
      {scan.note ? <div className={css.note}>{scan.note}</div> : null}
      </div>
      ) : null}
    </div>
  )
}

/** Grouped list of every skill, with the shared loading / empty states. */
function SkillList({ skills, t }: { skills: UseSkillsResult; t: Translate }) {
  if (skills.loading) return <Loading t={t} />
  if (skills.groups.length === 0) {
    return <EmptyState title={skills.query !== '' ? t('emptySkillMatch') : t('emptySkills')} />
  }
  return (
    <>
      {skills.groups.map((group) => (
        <div key={group.level}>
          <div className={css.groupH}>{group.label} ({group.items.length})</div>
          {group.items.map((skill) => (
            <SkillRow key={skill.path} skill={skill} skills={skills} t={t} />
          ))}
        </div>
      ))}
    </>
  )
}

interface SkillRowProps {
  skill: UseSkillsResult['filtered'][number]
  skills: UseSkillsResult
  t: Translate
}

/** Locale key per row flag, in the order a row can carry them. */
function rowFlagKey(skill: UseSkillsResult['filtered'][number]): SkillsMcpKey | undefined {
  if (skill.untracked === true) return 'suffixUntracked'
  if (skill.missing === true) return 'suffixMissing'
  if (skill.irregular === 'illegal') return 'suffixIllegal'
  return undefined
}

/**
 * One row: the group badge and exactly the operations the row's group allows.
 * The source is not badged — every row in a group comes from the same place, so
 * the pill said the same thing twice; the path stays visible in 详情.
 *
 * A row can be *flagged* rather than ordinary, and all three flags mean the same
 * thing to the user: this row will not work, and here is why. `untracked` is a
 * link with no ledger record, `missing` is a record whose source no longer
 * resolves, and `illegal` is a directory in a skill root that holds no skill
 * document at all. They are drawn the same way — red outline, no link button —
 * because a user does not care which layer produced the fault, only that the
 * row is not usable. The difference lives in the explanation, not the styling.
 */
function SkillRow({ skill, skills, t }: SkillRowProps) {
  const isBusy = skills.busyPath === skill.path
  const isOpen = skills.detailPath === skill.path
  const flagged = skill.untracked === true || skill.missing === true || skill.irregular !== undefined
  const irregular = skill.irregular !== undefined
  const flagKey = rowFlagKey(skill)

  return (
    <div>
      <div
        className={css.row}
        style={flagged ? { outline: '1px solid var(--dsh-danger, #d1242f)' } : undefined}
      >
        <div className={css.rowHead} style={{ cursor: 'pointer' }} onClick={() => { skills.view(skill) }}>
          <div className={css.name}>
            <span className={css.nameText}>
              {skill.name}
              {flagKey !== undefined ? t(flagKey) : ''}
            </span>
          </div>
          {skill.description
            ? <div className={css.desc}>{skill.description}</div>
            : irregular
              // Non-skill rows carry no frontmatter to read a description from,
              // so the reason is spelled out here rather than left as a blank
              // line the user has to interpret.
              ? <div className={css.desc}>{describeFlag(skill, t)}</div>
              : null}
        </div>
        <Badge>{t(GROUP_KEY[skill.group])}</Badge>
        {/* One primary action per row, then the rest behind 详情. A row used to
            carry up to four same-weight buttons, so "which one do I press" became
            a reading exercise; the state-changing one now leads and everything
            rare moved into the detail pane. */}
        {skill.untracked === true || skill.missing === true
          ? (
            <Button variant="danger" disabled={isBusy} onClick={() => {
              if (skill.untracked === true) skills.deleteUntracked(skill)
              else skills.unregister(skill)
            }}>
              {skill.untracked === true ? t('btnDeleteLink') : t('btnUnregister')}
            </Button>
          )
          : irregular
            ? null
            : skill.group === 'native'
              // A native row's one operation is adopting it into the store —
              // that is the whole reason it is listed, so it stays on the row.
              // Its detail pane carries nothing else worth hiding.
              ? (skill.level === 'user'
                ? <Button disabled={isBusy} onClick={() => { skills.migrate(skill) }}>{t('btnMigrate')}</Button>
                : null)
              : (skill.linked
                ? (
                  // Neutral, not red: unlinking removes a *link*, and the body
                  // stays in the store. Red said "destructive" and made readers
                  // hesitate over a reversible one-click action.
                  <Button disabled={isBusy} title={t('tipUnlink')} onClick={() => { skills.unlink(skill) }}>
                    {t('btnUnlink')}
                  </Button>
                )
                : (
                  <Button variant="success" disabled={isBusy} title={t('tipLink')} onClick={() => { skills.link(skill) }}>
                    {t('btnLink')}
                  </Button>
                ))}
        <Button onClick={() => { skills.view(skill) }}>{isOpen ? t('collapse') : t('details')}</Button>
      </div>
      {isOpen
        ? (
          <div className={css.detail}>
            <DetailActions skill={skill} skills={skills} t={t} />
            <SkillDetail detail={skills.detail} path={skill.path} fallback={skill.description} t={t} />
          </div>
        )
        : null}
    </div>
  )
}

/**
 * The sentence a flagged row shows in place of a description.
 *
 * Kept in the locale, not in the host: the reason a traceability pass recorded
 * is a diagnostic string (`path is gone: …`) and is shown as-is in the tooltip,
 * while what the user reads is a translated explanation of what to do.
 */
function describeFlag(skill: UseSkillsResult['filtered'][number], t: Translate): string {
  if (skill.irregular === 'illegal') return t('noteIllegal')
  return ''
}

interface SkillDetailProps {
  detail: UseSkillsResult['detail']
  path: string
  /** Description from the list row, shown if the detail payload lacks one. */
  fallback: string
  t: Translate
}

/** Expanded SKILL.md preview for one row. */
/**
 * The row's rare actions, shown only once the row is open.
 *
 * These are the same operations the row used to carry beside its primary one.
 * Moving them here is what let a row read as "a skill with one switch" instead
 * of "a skill with four buttons" — and the destructive ones now sit a scroll
 * away from the line the pointer travels along, which is where they belong.
 */
function DetailActions({ skill, skills, t }: SkillRowProps) {
  const isBusy = skills.busyPath === skill.path
  return (
    <div className={css.inline} style={{ marginBottom: 8 }}>
      {skill.group === 'registered'
        ? <Button disabled={isBusy} onClick={() => { skills.unregister(skill) }}>{t('btnUnregister')}</Button>
        : null}
      {skill.untracked === true
        ? <Button disabled={isBusy} onClick={() => { skills.verify(skill) }}>{t('btnVerify')}</Button>
        : null}
      {/* Deletion is store-only: the canonical copy under S-M-C/skills is the
          one thing this plugin owns, so it is the only thing it destroys. A
          native skill is deleted by migrating it in first; a registered one by
          取消登记, which drops the record and leaves the copy where it lives. */}
      {skill.group === 'stored'
        ? (
          <ConfirmButton
            variant="danger"
            label={t('delete')}
            confirmLabel={t('confirmDelete')}
            disabled={isBusy}
            onConfirm={() => { skills.remove(skill) }}
          />
        )
        : null}
    </div>
  )
}

function SkillDetail({ detail, path, fallback, t }: SkillDetailProps) {
  const d = detail && detail.path === path ? detail.data : null
  return (
    <div className={css.detail}>
      {d === null
        ? <div>{t('loading')}</div>
        : d && d.error
          ? <div>{d.error}</div>
          : (
            <div>
              <div className={css.name}><span className={css.nameText}>{d.description || fallback}</span></div>
              {d.whenToUse ? <div className={css.desc}>{t('detailWhenToUse')}: {d.whenToUse}</div> : null}
              <pre className={css.pre}>{d.content || ''}</pre>
            </div>
          )}
    </div>
  )
}
