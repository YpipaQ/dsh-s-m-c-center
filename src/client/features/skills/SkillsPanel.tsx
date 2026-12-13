/**
 * Skills tab view — one list, four groups.
 *
 * Every row shows which of the four groups it belongs to (native / stored /
 * registered — the group heading above it says which, so the row does not
 * repeat it) and offers exactly the operations its group allows:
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
import { format } from '../../shared/format.ts'
import type { SkillsMcpKey, Translate } from '../../shared/locales.ts'
import css from '../../shared/settings-card.module.css'

export interface SkillsPanelProps {
  skills: UseSkillsResult
  contexts: UseContextsResult
  t: Translate
}

/** Skills tab. */
export function SkillsPanel({ skills, contexts, t }: SkillsPanelProps) {
  return (
    <div className={css.panel}>
      {/* What can be acted on comes first, in the order a reader needs it: the
          list they came for, then the two blocks they rarely open. The one
          block nothing can be done to — dsh's own skills — closes the page. */}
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
      <RegisterSection skills={skills} t={t} />
      <ProvidedSection skills={skills} t={t} />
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
          <div className={css.collapsibleBody}>
            {/* One line: the sentence saying what this block decides, with the
                refresh beside it. The storage path is a debugging detail, so it
                lives on the sentence's title rather than taking a line. */}
            <div className={css.row}>
              <div className={css.descWrap} title={format(t('contextTableNote'), { path: contexts.tablePath || '—' })}>
                {t('contextNote')}
              </div>
              <div className={css.actions}>
                <Button onClick={contexts.reload}>{t('refresh')}</Button>
              </div>
            </div>
            {contexts.message ? <ErrorText>{contexts.message}</ErrorText> : null}
            {/* The candidates are rows of the same card as the sentence above,
                so the whole block reads as one surface rather than a heading
                with a separate list under it. */}
            {contexts.candidates.length === 0
              ? <div className={css.note}>{t('contextNoCandidates')}</div>
                : contexts.candidates.map((skill) => {
                    const slug = skill.slug ?? ''
                    const on = contexts.checked[slug] === true
                    return (
                      // The same row shape as the skill list above, and the same
                      // cue for "on" the sidebar panel uses: the name takes the
                      // accent, so the eye answers "which" without reading each
                      // switch.
                      <div key={slug || skill.path} className={on ? css.row + ' ' + css.rowOn : css.row}>
                        <div className={css.main}>
                          <div className={css.name}><span className={css.nameText}>{skill.name}</span></div>
                          {skill.description.trim() === ''
                            ? null
                            : <div className={css.desc}>{skill.description}</div>}
                        </div>
                        {/* No caption beside the track: the sentence above says
                            what these switches decide, and a word on each one
                            only repeated it. */}
                        <Switch
                          checked={on}
                          disabled={contexts.busySlug === slug}
                          onChange={() => { contexts.toggle(slug) }}
                        />
                      </div>
                    )
                  })}
          </div>
        )
        : null}
    </div>
  )
}

/**
 * What dsh itself provides, listed for reference only.
 *
 * These rows deliberately have **no buttons**: the bodies live inside dsh's own
 * packages, so linking, migrating or deleting them is not a thing this plugin
 * could honestly offer. They are here because the loader has always served
 * them and a reader had no way to see that — the panel used to show only what
 * it manages, which reads as "these are all the skills there are".
 *
 * It is also the last block on the page: nothing here can be acted on, so it
 * sits below everything that can.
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
          <div className={css.collapsibleBody}>
            <div className={css.row}>
              <div className={css.descWrap}>{t('providedHint')}</div>
            </div>
            {rows.map((row) => (
              <div key={row.name} className={css.row}>
                <div className={css.main}>
                  <div className={css.name}>
                    <span className={css.nameText}>{row.name}</span>
                    {!row.modelInvocable && <Badge>{t('providedNotModel')}</Badge>}
                  </div>
                  <div className={css.desc}>
                    {row.description}
                    {row.provider !== '' ? ` — ${row.provider}` : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
        : null}
    </div>
  )
}

/** Pick-a-directory flow for registering external skills (copies stay put). */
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
      <div className={css.collapsibleBody}>
      <div className={css.row}>
        <div className={css.descWrap}>{t('registerHint')}</div>
        <div className={css.actions}>
          <Button onClick={skills.refreshRegistry} disabled={skills.refreshing}>{t('refreshRegistry')}</Button>
        </div>
      </div>
      <div className={css.row}>
        <input
          className={css.inputGrow}
          placeholder={t('phRegisterDir')}
          value={scan.dir}
          onChange={(e) => { skills.setScanDir(e.target.value) }}
        />
        <div className={css.actions}>
          <Button
            onClick={skills.chooseDir}
            disabled={scan.pickerUnavailable}
          >
            {t('chooseFolder')}
          </Button>
          <Button disabled={scan.busy} onClick={skills.doScan}>
            {scan.busy ? t('scanning') : t('scanDir')}
          </Button>
        </div>
      </div>
      {scan.error ? <div className={css.row}><ErrorText>{scan.error}</ErrorText></div> : null}
      {scan.pickerUnavailable ? <div className={css.row}><div className={css.note}>{t('msgPickerUnavailable')}</div></div> : null}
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
      {scan.items.length > 0
        ? (
          <div className={css.row}>
            <div className={css.actions}>
              <Button variant="primary" disabled={scan.busy} onClick={skills.doRegister}>
                {format(t('registerSelected'), { n: Object.keys(scan.selected).length })}
              </Button>
            </div>
          </div>
        )
        : null}
      {scan.note ? <div className={css.row}><div className={css.note}>{scan.note}</div></div> : null}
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
        <div key={group.level} className={css.section}>
          {/* The heading names the group and counts it; the card under it holds
              the rows. One surface per group, so a list of twenty skills reads
              as a few objects rather than twenty boxes. */}
          <div className={css.groupH}>
            {group.label}
            <span className={css.groupCount}>{group.items.length}</span>
          </div>
          <div className={css.card}>
            {group.items.map((skill) => (
              <SkillRow key={skill.path} skill={skill} skills={skills} t={t} />
            ))}
          </div>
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
 * One row: the name and description on the left, exactly the operations the
 * row's group allows on the right. Nothing is badged — the heading above says
 * which group this is and every row under it is the same, so a pill per row
 * said it once more; the path stays visible in 详情.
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
    <>
      <div className={flagged ? css.row + ' ' + css.rowFlagged : css.row}>
        <div className={css.main} style={{ cursor: 'pointer' }} onClick={() => { skills.view(skill) }}>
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
        {/* No group badge: the heading above the row already says which group
            this is, and every row under it is the same. One primary action, then
            详情 — a row used to carry up to four same-weight buttons, so "which
            one do I press" became a reading exercise. The rare operations live in
            the detail pane. */}
        <div className={css.actions}>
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
                    // hesitate over a reversible one-click action. No tooltip: the
                    // word already says what the click does.
                    <Button disabled={isBusy} onClick={() => { skills.unlink(skill) }}>
                      {t('btnUnlink')}
                    </Button>
                  )
                  : (
                    <Button variant="success" disabled={isBusy} onClick={() => { skills.link(skill) }}>
                      {t('btnLink')}
                    </Button>
                  ))}
          <Button onClick={() => { skills.view(skill) }}>{isOpen ? t('collapse') : t('details')}</Button>
        </div>
      </div>
      {isOpen
        ? (
          <div className={css.detail}>
            <div className={css.detailActions}>
              <DetailActions skill={skill} skills={skills} t={t} />
            </div>
            <SkillDetail detail={skills.detail} path={skill.path} fallback={skill.description} t={t} />
          </div>
        )
        : null}
    </>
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
    <>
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
    </>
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
