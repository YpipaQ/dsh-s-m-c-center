/**
 * CLI tab view. Presentation over {@link useCli}; the probe result pane is
 * folded in as a small local sub-component since it is only used here.
 */
import { useState } from 'react'
import { Badge, Button, ConfirmButton, EmptyState, ErrorText, Loading, StateRow, Switch } from '../../shared/ui.tsx'
import type { CliDetailState, UseCliResult } from './useCli.ts'
import { format } from '../../shared/format.ts'
import { cliAnnounceLabel } from '../../shared/constants.ts'
import type { Translate } from '../../shared/locales.ts'
import css from '../../shared/settings-card.module.css'

export interface CliPanelProps {
  cli: UseCliResult
  t: Translate
}

/** CLI tab. */
export function CliPanel({ cli, t }: CliPanelProps) {
  return (
    <div className={css.panel}>
      <div className={css.section}>
        <div className={css.inline}>
          <div className={css.hGrow}>
            {t('panelCli')}
            {cli.total > 0 ? <span className={css.count}>{format(t('listCount'), { n: cli.total })}</span> : null}
          </div>
          <input
            className={css.inputGrow}
            placeholder={t('phSearchCli')}
            value={cli.query}
            onChange={(e) => { cli.setQuery(e.target.value) }}
          />
          <Button onClick={cli.reload} disabled={cli.refreshing}>{t('refresh')}</Button>
        </div>
        {cli.message ? <ErrorText>{cli.message}</ErrorText> : null}
        {cli.error ? <ErrorText>{cli.error}</ErrorText> : null}
        {cli.loading
          ? <Loading t={t} />
          : cli.entries.length === 0
            ? <EmptyState title={cli.total === 0 ? t('emptyCli') : t('emptyCliMatch')} />
            : <div className={css.card}>
              {cli.entries.map((entry) => {
                const isOpen = cli.detail !== null && cli.detail.name === entry.name
                const isRegistry = entry.source === 'registry'
                const isVirtual = entry.virtual === true
                return (
                  <div key={entry.name} className={css.rowGroup}>
                    <div className={css.row}>
                      <div className={css.main} style={{ cursor: 'pointer' }} onClick={() => { cli.view(entry.name) }}>
                        <div className={css.name}>
                          {/* No "（已隐藏）" suffix: the switch beside the row
                              already shows that, and the suffix repeated it in
                              the one place a reader looks first. */}
                          <span className={css.nameText}>{isVirtual ? t('cliVirtualTitle') : entry.name}</span>
                          {isVirtual ? null : <span className={css.status}>{entry.exists ? t('stInstalled') : t('stNotFound')}</span>}
                        </div>
                        <div className={css.desc}>
                          {isVirtual ? t('cliVirtualHint') : t(entry.source === 'skill' ? 'cliSkillSource' : 'sourceSystem') + ' · ' + (entry.path || entry.command)}
                        </div>
                      </div>
                      {/* Every row gets the switch: for a skill-provided CLI it is
                          written as a same-named registry entry on first flip. The
                          virtual hint row hides both switch and probe — neither
                          means anything for a row without an executable. */}
                      {isVirtual ? null : (
                        <div className={css.actions}>
                          {/* The caption stays here and only here: 公告 / 隐藏 is
                              the one switch on the page whose track alone cannot
                              say what it decides (it does not start or stop the
                              tool), so the word is the label rather than a
                              repetition. */}
                          <Switch
                            checked={entry.enabled}
                            onChange={() => { cli.toggle(entry) }}
                            label={t(cliAnnounceLabel(entry.enabled))}
                          />
                          <Button onClick={() => { cli.view(entry.name) }}>{isOpen ? t('collapse') : t('probe')}</Button>
                          {/* "Remove from the list", not "delete": the executable
                              stays on the system, and calling it delete made a
                              bookkeeping action read as if it would uninstall the
                              tool. */}
                          {isRegistry
                            ? (
                              <ConfirmButton
                                variant="danger"
                                label={t('btnUntrackCli')}
                                confirmLabel={t('confirmUntrackCli')}
                                onConfirm={() => { cli.remove(entry) }}
                              />
                            )
                            : null}
                        </div>
                      )}
                    </div>
                    {isOpen && cli.detail ? <CliDetailPane detail={cli.detail} t={t} /> : null}
                  </div>
                )
              })}
            </div>}
      </div>

      <div className={css.section}>
        <div className={css.h}>{t('registerCli')}</div>
        <div className={css.card}>
          <div className={css.row}>
            <input
              className={css.inputGrow}
              placeholder={t('phCliName')}
              value={cli.form.name}
              onChange={(e) => { cli.setForm((prev) => ({ ...prev, name: e.target.value })) }}
            />
            <input
              className={css.inputGrow}
              placeholder={t('phCliCall')}
              value={cli.form.command}
              onChange={(e) => { cli.setForm((prev) => ({ ...prev, command: e.target.value })) }}
            />
            <div className={css.actions}>
              <Button variant="primary" onClick={cli.addEntry}>{t('add')}</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

interface CliDetailPaneProps {
  detail: CliDetailState
  t: Translate
}

/** Expanded probe result for one CLI row, with the folded /help section. */
function CliDetailPane({ detail, t }: CliDetailPaneProps) {
  // The help text ships pre-defined in the probe payload (cli-state / --help);
  // it stays folded by default so one row cannot eat the whole panel.
  const [helpOpen, setHelpOpen] = useState(false)
  if (detail.busy) return <div className={css.detail}><div>{t('probing')}</div></div>
  if (detail.error) return <div className={css.detail}><div>{detail.error}</div></div>
  const { state, subcommands } = detail
  const help = subcommands?.help ?? ''
  return (
    <div className={css.detail}>
      <div>
        <StateRow label={t('rowExists')} value={state?.exists === false ? t('stNotFound') : t('stInstalled')} />
        <StateRow label={t('rowPath')} value={state?.path} />
        <StateRow label={t('rowVersion')} value={state?.version} />
        <StateRow
          label={t('rowNeedUpdate')}
          value={state?.needUpdate === true ? t('yesUpdateRecommended') : state?.needUpdate === false ? t('no') : undefined}
        />
        <StateRow
          label={t('rowApiKey')}
          value={state?.apiKey?.status
            ? (state.apiKey.status === 'configured' ? t('configured') : state.apiKey.status)
            : undefined}
        />
        {state?.apiKey?.error ? <StateRow label={t('rowKeyError')} value={state.apiKey.error} /> : null}
        {subcommands && subcommands.subcommands.length > 0
          ? (
            <div className={css.inline} style={{ flexWrap: 'wrap', gap: 6 }}>
              {subcommands.subcommands.map((c) => <Badge key={c}>{c}</Badge>)}
            </div>
          )
          : null}
        {help !== ''
          ? (
            <div>
              <Button onClick={() => { setHelpOpen((v) => !v) }}>
                {helpOpen ? t('collapse') : t('helpToggle')}
              </Button>
              {helpOpen ? <pre className={css.pre}>{help}</pre> : null}
            </div>
          )
          : null}
      </div>
    </div>
  )
}
