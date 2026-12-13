/**
 * Client locale dictionaries for the dsh-s-m-c-center settings card.
 *
 * The whole management surface is translated — nothing in components/ or
 * hooks/ carries inline copy, so an English shell never shows Chinese.
 *
 * Copy that embeds a value (a count, a path, another term) uses `{name}`
 * placeholders rendered through `format()` in utils/format.ts, so each language
 * keeps its own word order.
 */

/** Locale keys this plugin's surface uses. */
export type SkillsMcpKey =
  // card chrome
  | 'title'
  | 'description'
  | 'expand'
  | 'collapse'
  | 'notExposed'
  | 'readOnly'
  | 'unsaved'
  | 'discard'
  | 'save'
  | 'saving'
  | 'saveFailed'
  | 'inherit'
  | 'overridden'
  | 'reset'
  | 'invalid'
  | 'enabled'
  | 'enabledHint'
  | 'announce'
  | 'announceHint'
  | 'on'
  | 'off'
  // tabs + panel headings
  | 'tabSkills'
  | 'tabMcp'
  | 'tabCli'
  | 'tabGuide'
  | 'panelMcp'
  | 'panelCli'
  | 'panelUninstall'
  | 'panelGuide'
  | 'guideIntro'
  | 'guideSkillsH'
  | 'guideStoreH'
  | 'guideStoreP'
  | 'guideEnableH'
  | 'guideEnableP'
  | 'guideSessionH'
  | 'guideSessionP'
  | 'guideMcpH'
  | 'guideConnectH'
  | 'guideConnectP'
  | 'guideArchiveH'
  | 'guideArchiveP'
  | 'guideCliH'
  | 'guideDiscoverH'
  | 'guideDiscoverP'
  | 'guideAnnounceH'
  | 'guideAnnounceP'
  | 'guideDataH'
  | 'guideDataP'
  | 'sourceSystem'
  | 'cliVirtualTitle'
  | 'cliVirtualHint'
  | 'skillList'
  | 'groupNative'
  | 'groupStored'
  | 'groupRegistered'
  | 'groupProvided'
  | 'providedHint'
  | 'providedNotModel'
  | 'registerSkill'
  | 'registerHint'
  | 'contextHint'
  | 'refreshRegistry'
  | 'registerSelected'
  | 'newServer'
  | 'registerCli'
  | 'modeForm'
  | 'modeJson'
  // common actions
  | 'refresh'
  | 'edit'
  | 'delete'
  | 'confirmDelete'
  | 'add'
  | 'testConnect'
  | 'testing'
  | 'loading'
  | 'chooseFolder'
  | 'scanDir'
  | 'scanning'
  | 'rollback'
  | 'rollingBack'
  | 'probe'
  | 'probing'
  | 'details'
  // announce switch
  | 'announceTitle'
  | 'announceReading'
  | 'announceOnState'
  | 'announceOffState'
  | 'announceOnNote'
  | 'announceOffNote'
  | 'persistA'
  | 'persistB'
  | 'persistC'
  // banners
  | 'pluginDisabled'
  // statuses / badges / suffixes
  | 'stConnecting'
  | 'stRunning'
  | 'stFailed'
  | 'stStopped'
  | 'stInstalled'
  | 'stNotFound'
  | 'stNotConnected'
  | 'suffixArchived'
  | 'suffixHidden'
  | 'suffixUntracked'
  | 'suffixMissing'
  | 'suffixIllegal'
  | 'noteIllegal'
  | 'suffixOversize'
  | 'suffixDir'
  | 'suffixFile'
  | 'badgeArchive'
  | 'badgeActive'
  | 'badgeSkill'
  // the two-state controls
  | 'cliAdvertised'
  | 'cliHidden'
  | 'cliSkillSource'
  | 'mcpTabManage'
  | 'mcpTabCreate'
  | 'activate'
  | 'archive'
  | 'btnLink'
  | 'btnUnlink'
  | 'tipLink'
  | 'tipUnlink'
  | 'btnMigrate'
  | 'btnUnregister'
  | 'btnVerify'
  | 'btnUntrackCli'
  | 'confirmUntrackCli'
  | 'btnDeleteLink'
  // grouping
  | 'levelProject'
  | 'levelUser'
  | 'levelStore'
  // empty states
  | 'emptySkills'
  | 'emptySkillMatch'
  | 'emptyMcp'
  | 'emptyMcpMatch'
  | 'emptyCli'
  | 'emptyCliMatch'
  // placeholders
  | 'phSearchSkill'
  | 'phSearchServer'
  | 'phSearchCli'
  | 'phRegisterDir'
  | 'phCliName'
  | 'phCliCall'
  | 'phServerName'
  // MCP form fields
  | 'fieldName'
  | 'fieldTransport'
  | 'fieldCommand'
  | 'fieldArgs'
  | 'fieldEnv'
  | 'fieldCwd'
  | 'fieldUrl'
  | 'fieldHeaders'
  // explanatory copy
  // CLI probe pane
  | 'rowExists'
  | 'rowPath'
  | 'rowVersion'
  | 'rowNeedUpdate'
  | 'rowApiKey'
  | 'rowKeyError'
  | 'yesUpdateRecommended'
  | 'no'
  | 'configured'
  // hook messages
  | 'msgEnterCliName'
  | 'msgJsonFailed'
  | 'msgSaved'
  | 'msgConnectOk'
  | 'msgConnectFailed'
  | 'msgActivated'
  | 'msgArchived'
  | 'msgRollbackOk'
  | 'msgRollbackPartial'
  | 'msgEnterDir'
  | 'msgPickerUnavailable'
  | 'msgNoImportable'
  | 'msgSelectFirst'
  | 'msgRegistered'
  | 'msgVerifyTracked'
  | 'msgVerifyUntracked'
  | 'msgRefreshOk'
  | 'msgRefreshMissing'
  | 'msgRefreshPruned'
  // conversation contexts (phase two)
  | 'listCount'
  | 'contextTitle'
  | 'contextNote'
  | 'contextDefaultItem'
  | 'contextCount'
  | 'contextNoCandidates'
  | 'injectOn'
  | 'injectOff'
  | 'contextTableNote'
  | 'msgContextApplied'
  | 'msgContextLive'
  | 'msgContextSaved'

  // uninstall preparation page
  | 'uninstallIntro'
  | 'uninstallSkillsTitle'
  | 'uninstallSkillsNote'
  | 'uninstallMcpTitle'
  | 'uninstallMcpNote'
  | 'uninstallFilesTitle'
  | 'uninstallFilesNote'
  | 'uninstallFilesList'
  | 'uninstallSettingsPath'
  | 'starNoteA'
  | 'starNoteB'
  | 'uninstallNothing'
  | 'migrateSkills'
  | 'migratingSkills'
  | 'restoreAllMcp'
  | 'restoringMcp'
  | 'msgMigrateDone'
  | 'msgRestoreDone'
  // skill detail / CLI source prefixes (avoid inline English in zh runs)
  | 'detailWhenToUse'
  | 'helpToggle'
  | 'cliSkillPrefix'
  // conversation-skills window (the sidebar foot entry + its floating panel)
  | 'panelTitle'
  | 'panelClose'
  | 'panelPin'
  | 'panelUnpin'
  | 'panelNewConversation'
  | 'panelCurrentConversation'
  | 'panelConfigured'
  | 'panelInherited'
  | 'panelTable'
  | 'panelTableUnresolved'
  | 'panelReset'
  | 'panelResetTitle'
  | 'panelEmpty'
  | 'panelEmptyHint'
  | 'panelNoSession'
  | 'panelOnCount'
  | 'panelAllOff'
  | 'panelDetail'

/** Translator bound to this plugin's namespace (what `PropsLocale` hands out). */
export type Translate = (key: SkillsMcpKey) => string

/** Simplified Chinese dictionary (the key-set source of truth). */
export const zh: Record<SkillsMcpKey, string> = {
  title: '工具管理',
  description: '决定 AI 能用哪些技能和工具。',
  expand: '展开',
  collapse: '收起',
  notExposed: '当前部署未向此客户端提供该插件的设置命名空间。',
  readOnly: '设置文档为只读，无法保存更改。',
  unsaved: '未保存',
  discard: '放弃更改',
  save: '保存',
  saving: '保存中…',
  saveFailed: '保存未成功，请重试。',
  inherit: '继承',
  overridden: '已覆盖',
  reset: '重置',
  invalid: '输入无效',
  enabled: '启用插件',
  enabledHint: '关闭后，路由与 MCP 连接会全部停止。',
  announce: '向 Agent 公告',
  announceHint: '在系统提示中向每个 Agent 说明本插件的存在与能力。',
  on: '开',
  off: '关',

  tabSkills: '技能',
  tabMcp: 'MCP 服务',
  tabCli: 'CLI 工具',
  tabGuide: '使用说明',
  panelMcp: 'MCP 服务器',
  panelCli: '本地 CLI 工具',
  panelUninstall: '卸载准备',
  panelGuide: '使用说明',
  guideIntro: '本插件把 agent 的三类工具（技能 / MCP / CLI）收在一个设置页里，技能还带一层按会话注入的开关。下面按类别说明各自是怎么工作的；最下方是卸载前的准备。',
  guideSkillsH: '技能（Skills）',
  guideStoreH: '储存库与目录联接',
  guideStoreP: '用户级技能的正本统一放在储存库的 skills/ 目录；各个 skills 目录里看到的是指向正本的目录联接。你不用管联接——界面上只有「启用 / 不启用」。',
  guideEnableH: '启用 / 不启用',
  guideEnableP: '启用 = 在对应 skills 目录注入联接，AI 立刻能用；不启用 = 移除联接，AI 完全看不到。两种情况都不改写 SKILL.md。项目级技能就地管理，仍按前言里的开关。',
  guideSessionH: '会话技能注入',
  guideSessionP: '「启用」之上还有一层"注入"：设置页的「会话默认」决定每个新对话带哪些技能；侧边栏小窗和对话里的 skill_select / skill_query 管理单个对话的增减。注入由本插件的影子目录接管——AI 看到的技能目录由这里生成（含 smc-skill-index 索引行），未注入的技能不能加载，/技能名 手势不受影响。容器目录（只有 DESCRIPTION.md）同样可注入，正文即该组说明。',
  guideMcpH: 'MCP 服务器',
  guideConnectH: '真实连接',
  guideConnectP: '激活的服务器经 @deepseek-ai/dsh-mcp-client 真正连接，工具注册为 mcp__<server>__<tool>——不是只写了一份配置。连接失败会在那一行显示原因。',
  guideArchiveH: '激活 / 归档',
  guideArchiveP: '归档 = 把定义移到 mcp-archive.json：不连接、不公告，但完整保留；点「激活」随时移回 mcp.json 并重新连接。编辑一条已归档的服务器再保存，等同于激活它。',
  guideCliH: '本地 CLI 工具',
  guideDiscoverH: '发现与体检',
  guideDiscoverP: '自动发现 skill 内嵌的 CLI（scripts/run-cli）与登记的系统 CLI（gh / git 等），探测是否安装、版本、是否需更新、API-Key 状态，并列出子命令。',
  guideAnnounceH: '公告 / 隐藏',
  guideAnnounceP: '开关只决定「是否把这个 CLI 写进给 AI 的公告」——CLI 由系统安装，插件无法启停它。随 skills 安装的 CLI（标「技能 CLI」）建议保持隐藏：它们主要供所属 skill 自己调用，公告出去只会撑大系统提示。',
  guideDataH: '数据放在哪里',
  guideDataP: '插件的全部数据都在统一储存库（默认 ~/.dsh/S-M-C，可用 DSH_STORE_ROOT 改位）：skills/ 放技能正本、mcp.json 放激活的服务器、mcp-archive.json 放归档的、cli.json 放 CLI 登记表。密码与环境变量为明文，文件权限 0600 需自行保证。',
  sourceSystem: '系统 CLI',
  cliVirtualTitle: '关于本列表',
  cliVirtualHint: '这里自动发现技能自带的 CLI（scripts/run-cli），也可在下方登记系统命令；每一行都可删除或设为「隐藏」。本行只是说明，可随时删除。',
  skillList: '技能列表',
  groupNative: '原生',
  groupStored: '储存库',
  groupRegistered: '已登记',
  groupProvided: '原生技能（dsh 自带）',
  providedHint: '由 dsh 自身提供，正文在安装包里，不归本插件管理：不能联接、迁移或删除，始终可供模型加载。另有少数技能按 Agent 预设挂载，不在全局清单里，因此这里列不全，但它们同样可以加载。',
  providedNotModel: '不对模型开放',
  registerSkill: '从文件夹添加技能',
  registerHint: '只记录位置，不复制文件。',
  contextHint: '新对话默认带上哪些技能。',
  refreshRegistry: '溯源刷新',
  registerSelected: '登记选中 ({n})',
  newServer: '新建 / 编辑服务器',
  registerCli: '登记系统 CLI',
  modeForm: '表单',
  modeJson: 'JSON',

  refresh: '刷新',
  edit: '编辑',
  delete: '删除',
  confirmDelete: '再次点击确认删除',
  add: '添加',
  testConnect: '测试连接',
  testing: '测试中…',
  loading: '加载中…',
  chooseFolder: '选择文件夹',
  scanDir: '扫描目录',
  scanning: '扫描中…',
  rollback: '撤销迁移',
  rollingBack: '撤销中…',
  probe: '探测',
  probing: '探测中…',
  details: '详情',

  announceTitle: '向 AI 公告',
  announceReading: '读取中…',
  announceOnState: '已开启',
  announceOffState: '已关闭',
  announceOnNote: '开启后，插件会在每个智能体的系统提示中声明自身能力（技能 / MCP / CLI 管理）。',
  announceOffNote: '关闭后，则完全不向 AI 暴露本插件的存在与能力。',
  persistA: '设置持久化在',
  persistB: '文件里，位于',
  persistC: '；切换即时生效，无需重启。',

  pluginDisabled: '插件已禁用：路由与 MCP 连接、CLI 探测均已停止，重新启用后刷新即可恢复。',

  stConnecting: '连接中',
  stRunning: '运行中',
  stFailed: '失败',
  stStopped: '已停止',
  stInstalled: '已安装',
  stNotFound: '未找到',
  stNotConnected: '未连接',
  suffixArchived: ' （已归档）',
  suffixHidden: ' （已隐藏）',
  suffixUntracked: ' （⚠ 无记录联接）',
  suffixMissing: ' （⚠ 正本已失效）',
  suffixIllegal: ' （非法技能）',
  noteIllegal: '这个目录不符合常规技能格式：里面既没有 SKILL.md 也没有 DESCRIPTION.md，所以不是技能、无法加载。dsh 同样不会看到它里面的任何技能——它只是被列出来，让你知道技能根目录里有这么一项。要让它变成技能，补一个合格的 SKILL.md 即可；不然就把它移出技能根目录。',
  suffixOversize: ' （超过 10G 上限）',
  suffixDir: ' (目录)',
  suffixFile: ' (文件)',
  badgeArchive: '归档库',
  badgeActive: '已启用',
  badgeSkill: 'Skill',

  cliAdvertised: '公告',
  cliHidden: '隐藏',
  cliSkillSource: '技能 CLI',
  mcpTabManage: '管理',
  mcpTabCreate: '新建',
  activate: '启用中',
  archive: '已归档',
  btnLink: '联接',
  btnUnlink: '断开',
  tipLink: '在技能目录里建立联接，AI 立刻能看到它',
  tipUnlink: '移除联接；技能正本仍留在储存库，随时可重新联接',
  btnMigrate: '迁移入库',
  btnUnregister: '取消登记',
  btnVerify: '验证',
  btnUntrackCli: '移除登记',
  confirmUntrackCli: '确认移除',
  btnDeleteLink: '删除联接',

  levelProject: '项目级',
  levelUser: '用户级',
  levelStore: '储存库级',

  emptySkills: '没有发现技能',
  emptySkillMatch: '没有匹配的技能',
  emptyMcp: '尚未配置任何 MCP 服务器',
  emptyMcpMatch: '没有匹配的服务器',
  emptyCli: '未发现 CLI 工具',
  emptyCliMatch: '没有匹配的 CLI',

  phSearchSkill: '搜索技能名称…',
  phSearchServer: '搜索服务器名称…',
  phSearchCli: '搜索 CLI 名称…',
  phRegisterDir: '目录路径（向下两层扫描 SKILL.md / DESCRIPTION.md，单技能上限 10G）',
  phCliName: 'CLI 命令名，例如 gh',
  phCliCall: '调用名（可留空，默认同命令名）',
  phServerName: '例如 github',

  fieldName: '名称 name',
  fieldTransport: '传输 transport',
  fieldCommand: '命令 command',
  fieldArgs: '参数 args（每行一个）',
  fieldEnv: '环境变量 env（KEY=VALUE 每行一个）',
  fieldCwd: '工作目录 cwd',
  fieldUrl: 'URL',
  fieldHeaders: '请求头 headers（KEY=VALUE 每行一个）',


  rowExists: '存在',
  rowPath: '路径',
  rowVersion: '版本',
  rowNeedUpdate: '需要更新',
  rowApiKey: 'API Key',
  rowKeyError: 'Key 错误',
  yesUpdateRecommended: '是（建议 update）',
  no: '否',
  configured: '已配置',

  msgEnterCliName: '请输入 CLI 命令名',
  msgJsonFailed: 'JSON 解析失败：{error}',
  msgSaved: '已保存 {name}',
  msgConnectOk: '连接成功',
  msgConnectFailed: '连接失败：{error}',
  msgActivated: '已激活 {name}',
  msgArchived: '已归档 {name}',
  msgRollbackOk: '已撤销迁移，恢复 {moved} 个技能到原位置',
  msgRollbackPartial: '恢复 {moved} 个技能，{failed} 个失败',
  msgEnterDir: '请输入目录路径',
  msgPickerUnavailable: '当前环境没有系统文件夹选择框（远端 / Linux 服务端）—— 请直接把目录路径粘贴到左侧输入框',
  msgNoImportable: '未发现可登记的技能',
  msgSelectFirst: '请先勾选要登记的技能',
  msgRegistered: '已登记 {n} 个技能',
  msgVerifyTracked: '联接有效（有账本记录）→ ',
  msgVerifyUntracked: '联接有效（无账本记录）→ ',
  msgRefreshOk: '溯源刷新完成：{n} 条记录均存在',
  msgRefreshMissing: '溯源刷新：{n} 条记录的正本已失效 → ',
  msgRefreshPruned: '已清理 {n} 条无对应行的孤条记录。',

  listCount: '共 {n} 个',
  contextTitle: '会话默认',
  contextNote: '新对话默认带上哪些技能。单个对话可在左栏「会话技能」里另行增删。',
  contextDefaultItem: '新对话默认技能',
  contextCount: '默认 {n} 项',
  contextNoCandidates: '还没有已联接的技能',
  injectOn: '带上',
  injectOff: '不带',
  contextTableNote: '存于 {path}',
  msgContextApplied: '已保存，本会话共注入 {n} 个技能（{state}）',
  msgContextLive: '已即时生效',
  msgContextSaved: '会话未运行，下次启动生效',

  detailWhenToUse: '何时使用',
  helpToggle: '/help 帮助文本',
  cliSkillPrefix: '技能',

  uninstallIntro: '准备卸载本插件时，先在这里把托管的数据归还回系统默认位置，再手动删除储存库目录。',
  uninstallSkillsTitle: '技能迁移',
  uninstallSkillsNote: '储存库里有技能时，「撤销迁移」把它们移回原始位置、联接一并移除，agent 看到的技能与迁移前完全一致；储存库空着而 skills 目录里还有技能时，按钮变为「迁移」，可随时把技能重新收进储存库。',
  uninstallMcpTitle: 'MCP 注入',
  uninstallMcpNote: '「MCP 全部注入」把归档的服务器一次性移回 mcp.json 并重新连接。此操作无需撤回：不需要的服务器随时可以在「MCP 服务」页单独停用或删除。',
  uninstallFilesTitle: '需要手动删除的文件',
  uninstallFilesNote: '插件卸载不会清理数据。移除插件后，请手动删除整个储存库目录；删除目录即包含以下全部内容：',
  uninstallFilesList: 'skills/（技能正本）、settings.json（插件设置）、contexts.json（会话技能表）、mcp.json（激活的 MCP 服务器）、mcp-archive.json（归档的 MCP 服务器）、cli.json（CLI 登记表）',
  uninstallSettingsPath: '插件的全部配置（settings.json）也在 ~/.dsh/S-M-C/ 内，随储存库一并删除；~/.dsh/settings.yaml 里遗留的 dsh-s-m-c-center 旧配置块可以顺手删掉（0.1.7 起 dsh 还会把它归档为 settings.yaml.imported）。',
  starNoteA: '如果这个插件帮到了你，欢迎去 GitHub 给它',
  starNoteB: '——这是对独立开发最好的支持。',
  uninstallNothing: '储存库中没有技能、skills 目录也没有待迁移的技能，归档里也没有 MCP 服务器——无需任何操作。',
  migrateSkills: '迁移',
  migratingSkills: '迁移中…',
  restoreAllMcp: 'MCP 全部注入',
  restoringMcp: '注入中…',
  msgMigrateDone: '已迁移 {moved} 个技能。',
  msgRestoreDone: '已注入 {restored} 个 MCP 服务器。',
  panelTitle: '会话技能',
  panelClose: '关闭',
  panelPin: '钉住：钉住后点击窗口外部不再自动关闭',
  panelUnpin: '取消钉住',
  panelNewConversation: '新会话（尚未开始对话）',
  panelCurrentConversation: '当前会话',
  panelConfigured: '已在用你自己的选择',
  panelInherited: '跟随全局默认',
  panelTable: '{path}',
  panelTableUnresolved: '',
  panelReset: '恢复默认',
  panelResetTitle: '放弃本会话的选择，改回跟随全局默认',
  panelEmpty: '还没有可选的技能',
  panelEmptyHint: '到「设置 → 工具管理」里添加',
  panelNoSession: '发一条消息后，这里会显示这个对话的技能',
  panelOnCount: '{n} / {total} 已启用',
  panelAllOff: '全部关闭',
  panelDetail: '说明',
}

/** English dictionary, checked complete against the zh key set. */
export const en: Record<SkillsMcpKey, string> = {
  title: 'Tool Manager',
  description: 'Choose which skills and tools the AI can use.',
  expand: 'Show',
  collapse: 'Hide',
  notExposed: 'This deployment does not expose the plugin settings namespace to this client.',
  readOnly: 'The settings document is read-only; changes cannot be saved.',
  unsaved: 'Unsaved',
  discard: 'Discard',
  save: 'Save',
  saving: 'Saving…',
  saveFailed: 'The save did not land; please retry.',
  inherit: 'Inherit',
  overridden: 'Overridden',
  reset: 'Reset',
  invalid: 'Invalid',
  enabled: 'Enable plugin',
  enabledHint: 'When off, routes and MCP connections all stop.',
  announce: 'Announce to agent',
  announceHint: 'Describe this plugin and its capabilities in every agent system prompt.',
  on: 'On',
  off: 'Off',

  tabSkills: 'Skills',
  tabMcp: 'MCP servers',
  tabCli: 'CLI tools',
  tabGuide: 'Guide',
  panelMcp: 'MCP servers',
  panelCli: 'Local CLI tools',
  panelUninstall: 'Uninstall preparation',
  panelGuide: 'Guide',
  guideIntro: 'The plugin gathers the agent’s three tool families (skills, MCP servers, local CLI tools) into one settings page, and skills gain a per-conversation injection layer. Below is how each of them works; the last section covers uninstalling.',
  guideSkillsH: 'Skills',
  guideStoreH: 'The store and its links',
  guideStoreP: 'The canonical copy of every user-level skill lives under skills/ in the store; what each skills directory shows is a junction pointing at it. You never manage the links — the UI only offers enable / disable.',
  guideEnableH: 'Enable / disable',
  guideEnableP: 'Enabling injects a junction into the matching skills directory and the AI can use the skill right away; disabling removes it and the AI sees nothing. Neither rewrites SKILL.md. Project-level skills stay in place and still switch through their frontmatter.',
  guideSessionH: 'Per-conversation skill injection',
  guideSessionP: 'On top of "enable" sits a second layer — injection: the "session default" decides what every new conversation starts with, while the sidebar panel and the in-conversation skill_select / skill_query tools adjust a single conversation. Injection is served by this plugin\'s shadow catalog: the skill catalog the AI sees is generated here (including the smc-skill-index line), non-injected skills cannot be loaded, and the /skill-name gesture is unaffected. Container directories (DESCRIPTION.md only) inject too — their body is the group description.',
  guideMcpH: 'MCP servers',
  guideConnectH: 'Real connections',
  guideConnectP: 'Enabled servers are really connected through @deepseek-ai/dsh-mcp-client and register their tools as mcp__<server>__<tool> — not merely a config entry. A failed connection shows its reason on the row.',
  guideArchiveH: 'Enable / archive',
  guideArchiveP: 'Archiving moves a definition to mcp-archive.json: not connected, not announced, but kept whole; “enable” moves it back to mcp.json and reconnects it. Editing an archived server and saving has the same effect as enabling it.',
  guideCliH: 'Local CLI tools',
  guideDiscoverH: 'Discovery and health check',
  guideDiscoverP: 'Finds the CLIs a skill embeds (scripts/run-cli) plus registered system CLIs (gh, git …), probing whether each is installed, its version, whether an update is due, its API-key state, and its subcommands.',
  guideAnnounceH: 'Announce / hide',
  guideAnnounceP: 'The switch only decides whether the CLI is written into the agent announcement — the plugin cannot start or stop a CLI the system installs. Skill-provided CLIs (labelled “Skill CLI”) are best left hidden: their own skill calls them, and announcing them only pads the system prompt.',
  guideDataH: 'Where the data lives',
  guideDataP: 'Everything this plugin stores lives in one place — by default ~/.dsh/S-M-C (relocate with DSH_STORE_ROOT): skills/ holds the canonical skill copies, mcp.json the enabled servers, mcp-archive.json the archived ones, cli.json the CLI registry. Secrets and env vars are plain text; file permissions (0600) are up to you.',
  sourceSystem: 'System CLI',
  cliVirtualTitle: 'About this list',
  cliVirtualHint: 'Skill-wrapped CLIs (scripts/run-cli) are discovered automatically; register system commands below. Every row can be deleted or set to hidden — this row is just the note, delete it whenever you like.',
  skillList: 'Skills',
  groupNative: 'Native',
  groupStored: 'Stored',
  groupRegistered: 'Registered',
  groupProvided: 'Native skills (shipped with dsh)',
  providedHint: 'Provided by dsh itself, bodies inside its packages. Not managed here: no linking, migration or deletion, and always available to the model. A few skills mount per Agent preset instead of globally, so this list is not exhaustive — they load all the same.',
  providedNotModel: 'not offered to the model',
  registerSkill: 'Add a skill from a folder',
  registerHint: 'Records the location only; no copy is made.',
  contextHint: 'Which skills a new conversation starts with.',
  refreshRegistry: 'Refresh traceability',
  registerSelected: 'Register selected ({n})',
  newServer: 'New / edit server',
  registerCli: 'Register a system CLI',
  modeForm: 'Form',
  modeJson: 'JSON',

  refresh: 'Refresh',
  edit: 'Edit',
  delete: 'Delete',
  confirmDelete: 'Click again to confirm',
  add: 'Add',
  testConnect: 'Test connection',
  testing: 'Testing…',
  loading: 'Loading…',
  chooseFolder: 'Choose folder',
  scanDir: 'Scan directory',
  scanning: 'Scanning…',
  rollback: 'Undo migration',
  rollingBack: 'Undoing…',
  probe: 'Probe',
  probing: 'Probing…',
  details: 'Details',

  announceTitle: 'Announce to AI',
  announceReading: 'Loading…',
  announceOnState: 'On',
  announceOffState: 'Off',
  announceOnNote: 'When on, the plugin declares what it can do (skills / MCP / CLI) in every agent system prompt.',
  announceOffNote: 'When off, the plugin is completely invisible to the AI — neither its presence nor its capabilities.',
  persistA: 'Settings persist in',
  persistB: ', located at',
  persistC: '; switching takes effect immediately, no restart needed.',

  pluginDisabled: 'Plugin disabled: routes, MCP connections and CLI probing have all stopped. Re-enable it and refresh to recover.',

  stConnecting: 'Connecting',
  stRunning: 'Running',
  stFailed: 'Failed',
  stStopped: 'Stopped',
  stInstalled: 'Installed',
  stNotFound: 'Not found',
  stNotConnected: 'Not connected',
  suffixArchived: ' (archived)',
  suffixHidden: ' (hidden)',
  suffixUntracked: ' (⚠ untracked link)',
  suffixMissing: ' (⚠ source gone)',
  suffixIllegal: ' (not a valid skill)',
  noteIllegal: 'This directory does not match the usual skill layout: it holds neither SKILL.md nor DESCRIPTION.md, so it is not a skill and cannot be loaded. dsh will not see any skill inside it either — the row is listed only so you know something non-skill sits in the skill root. Add a proper SKILL.md to turn it into a skill, or move it out of the root.',
  suffixOversize: ' (over the 10 GB cap)',
  suffixDir: ' (dir)',
  suffixFile: ' (file)',
  badgeArchive: 'Archive',
  badgeActive: 'Enabled',
  badgeSkill: 'Skill',

  cliAdvertised: 'Advertised',
  cliHidden: 'Hidden',
  cliSkillSource: 'Skill CLI',
  mcpTabManage: 'Manage',
  mcpTabCreate: 'Create',
  activate: 'On',
  archive: 'Archived',
  btnLink: 'Link',
  btnUnlink: 'Disconnect',
  tipLink: 'Create the link in the skills directory so the agent sees it at once',
  tipUnlink: 'Remove the link; the canonical copy stays in the store and can be linked again',
  btnMigrate: 'Move to store',
  btnUnregister: 'Unregister',
  btnVerify: 'Verify',
  btnUntrackCli: 'Remove from list',
  confirmUntrackCli: 'Confirm removal',
  btnDeleteLink: 'Delete link',

  levelProject: 'Project',
  levelUser: 'User',
  levelStore: 'Store',

  emptySkills: 'No skills found',
  emptySkillMatch: 'No matching skills',
  emptyMcp: 'No MCP servers configured yet',
  emptyMcpMatch: 'No matching servers',
  emptyCli: 'No CLI tools found',
  emptyCliMatch: 'No matching CLIs',

  phSearchSkill: 'Search skill names…',
  phSearchServer: 'Search server names…',
  phSearchCli: 'Search CLI names…',
  phRegisterDir: 'Directory path (scans two levels down for SKILL.md / DESCRIPTION.md, 10 GB cap per skill)',
  phCliName: 'CLI command name, e.g. gh',
  phCliCall: 'Invoked name (optional; defaults to the command name)',
  phServerName: 'e.g. github',

  fieldName: 'Name (name)',
  fieldTransport: 'Transport (transport)',
  fieldCommand: 'Command (command)',
  fieldArgs: 'Args (one per line)',
  fieldEnv: 'Env (KEY=VALUE, one per line)',
  fieldCwd: 'Working directory (cwd)',
  fieldUrl: 'URL',
  fieldHeaders: 'Headers (KEY=VALUE, one per line)',


  rowExists: 'Exists',
  rowPath: 'Path',
  rowVersion: 'Version',
  rowNeedUpdate: 'Update needed',
  rowApiKey: 'API key',
  rowKeyError: 'Key error',
  yesUpdateRecommended: 'Yes (update recommended)',
  no: 'No',
  configured: 'Configured',

  msgEnterCliName: 'Enter the CLI command name',
  msgJsonFailed: 'JSON parse failed: {error}',
  msgSaved: 'Saved {name}',
  msgConnectOk: 'Connected',
  msgConnectFailed: 'Connection failed: {error}',
  msgActivated: 'Enabled {name}',
  msgArchived: 'Archived {name}',
  msgRollbackOk: 'Migration undone: {moved} skills restored to their original locations',
  msgRollbackPartial: 'Restored {moved} skills, {failed} failed',
  msgEnterDir: 'Enter a directory path',
  msgPickerUnavailable: 'This environment has no native folder chooser (remote or Linux host) — paste the directory path into the field instead',
  msgNoImportable: 'No registrable skills found',
  msgSelectFirst: 'Select the skills to register first',
  msgRegistered: 'Registered {n} skills',
  msgVerifyTracked: 'Link is valid (tracked in the ledger) → ',
  msgVerifyUntracked: 'Link is valid (no ledger record) → ',
  msgRefreshOk: 'Traceability refresh done: all {n} records exist',
  msgRefreshMissing: 'Traceability refresh: {n} record(s) missing → ',
  msgRefreshPruned: 'Dropped {n} orphan record(s) with no matching row.',

  listCount: '{n} total',
  contextTitle: 'Session default',
  contextNote: 'Which skills a new conversation starts with. Add or remove for one conversation in the sidebar\'s Conversation skills.',
  contextDefaultItem: 'Default skills for new conversations',
  contextCount: '{n} by default',
  contextNoCandidates: 'No linked skills (enable one in the skill list below to create the link)',
  injectOn: 'Injected',
  injectOff: 'Hidden',
  contextTableNote: 'All of the above lives in one relay table, read by both this page and the sidebar: {path}',
  msgContextApplied: 'Saved; {n} skill(s) injected for this conversation ({state})',
  msgContextLive: 'applied live',
  msgContextSaved: 'session idle; takes effect on next start',

  detailWhenToUse: 'When to use',
  helpToggle: '/help text',
  cliSkillPrefix: 'Skill',

  uninstallIntro: 'Before uninstalling this plugin, give its managed data back to the system default locations here, then delete the store directory by hand.',
  uninstallSkillsTitle: 'Skills migration',
  uninstallSkillsNote: 'When the store holds skills, "Undo migration" moves them back to their original locations and removes the links — what the agent sees is exactly what it saw before the migration. When the store is empty but skills still sit in the skills directories, the button turns into "Migrate" to bring them back into the store.',
  uninstallMcpTitle: 'MCP injection',
  uninstallMcpNote: '"Inject all MCP" moves every archived server back into mcp.json in one pass and reconnects it. No undo is provided: a server you no longer need can be archived or deleted individually on the MCP tab at any time.',
  uninstallFilesTitle: 'Files to remove by hand',
  uninstallFilesNote: 'Uninstalling the plugin does not clean up its data. After removal, delete the whole store directory; deleting it covers everything listed below:',
  uninstallFilesList: 'skills/ (canonical skill copies), settings.json (plugin settings), contexts.json (session-skill table), mcp.json (active MCP servers), mcp-archive.json (archived MCP servers), cli.json (CLI registry)',
  uninstallSettingsPath: 'Everything the plugin persists (settings.json included) lives in ~/.dsh/S-M-C/ and goes with the store; feel free to also delete the leftover dsh-s-m-c-center block in ~/.dsh/settings.yaml (which dsh 0.1.7+ archives as settings.yaml.imported).',
  starNoteA: 'If this plugin earns its keep, give it a',
  starNoteB: 'on GitHub — the best thank-you for a solo developer.',
  uninstallNothing: 'The store holds no skills, no skills await migration, and no MCP servers are archived — nothing to do.',
  migrateSkills: 'Migrate',
  migratingSkills: 'Migrating…',
  restoreAllMcp: 'Inject all MCP',
  restoringMcp: 'Injecting…',
  msgMigrateDone: 'Migrated {moved} skills.',
  msgRestoreDone: 'Injected {restored} MCP servers.',
  panelTitle: 'Conversation skills',
  panelClose: 'Close',
  panelPin: 'Pin: keep this window open when you click outside',
  panelUnpin: 'Unpin',
  panelNewConversation: 'New conversation (not started yet)',
  panelCurrentConversation: 'Current conversation',
  panelConfigured: 'Using your own selection',
  panelInherited: 'Following the global default',
  panelTable: '{path}',
  panelTableUnresolved: '',
  panelReset: 'Reset to default',
  panelResetTitle: 'Drop this conversation’s selection and follow the global default again',
  panelEmpty: 'No skills to choose from yet',
  panelEmptyHint: 'Add some under Settings → Tool management',
  panelNoSession: 'Send a message and this panel will show that conversation’s skills',
  panelOnCount: '{n} of {total} on',
  panelAllOff: 'Turn all off',
  panelDetail: 'Details',
}
