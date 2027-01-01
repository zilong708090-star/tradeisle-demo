import { demoImage } from '../js/core.js'
import { shippingFilters, fulfillment, shipmentTag } from './fulfillment.js'
import { icon as i, esc as e, avatar, kinds, ago } from '../js/core.js'
import { releaseList } from './launch.js'
import { ticketNames, ticketCards } from './tickets.js'
import { trendChart } from './trend.js'
export const roles = { owner: '平台负责人', operator: '运营专员', reviewer: '内容审核员', auditor: '审计员' }
export const nav = {
  dashboard: ['运营概览', 'LayoutDashboard', 0],
  members: ['会员管理', 'UsersRound', 1],
  verifications: ['企业核验', 'BadgeCheck', 1],
  listings: ['内容审核', 'FileCheck', 2],
  comments: ['评论管理', 'MessagesSquare', 2],
  reports: ['举报处理', 'Flag', 2],
  appeals: ['申诉复核', 'Scale', 2],
  purchases: ['采购跟进', 'ClipboardList', 2],
  freight: ['物流询价', 'Ship', 2],
  tickets: ['客服工单', 'Headset', 2],
  settings: ['运营设置', 'Settings2', 3],
  staff: ['团队与权限', 'UserCog', 3],
  audit: ['操作日志', 'History', 3],
}
export const access = {
  owner: Object.keys(nav),
  operator: [
    'dashboard',
    'members',
    'verifications',
    'listings',
    'comments',
    'reports',
    'appeals',
    'purchases',
    'freight',
    'tickets',
  ],
  reviewer: ['dashboard', 'listings', 'comments', 'reports', 'appeals'],
  auditor: ['dashboard', 'audit'],
}
const sections = ['', '会员与企业', '业务管理', '系统管理']
const names = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
  hidden: '已下架',
  visible: '正常',
  active: '正常',
  suspended: '已停用',
  revoked: '已撤销',
  open: '待处理',
  resolved: '已处理',
  dismissed: '未采纳',
  closed: '已关闭',
  due: '到期跟进',
  mine: '我的跟进',
  selected: '已选定',
  unanswered: '暂无有效报价',
  responded: '有报价',
  stalled: '超 24 小时无报价',
  expiring: '今日到期',
  ...roles,
}
export const filters = {
  listings: ['pending', 'approved', 'rejected', 'hidden'],
  members: ['active', 'suspended'],
  verifications: ['pending', 'approved', 'rejected', 'revoked'],
  reports: ['open', 'resolved', 'dismissed'],
  comments: ['visible', 'hidden'],
  appeals: ['open', 'resolved', 'dismissed'],
  purchases: ['open', 'due', 'mine', 'unanswered', 'responded', 'expiring', 'selected', 'closed', 'stalled'],
  freight: [
    ...Object.keys(shippingFilters),
    'open',
    'due',
    'mine',
    'unanswered',
    'responded',
    'expiring',
    'selected',
    'closed',
    'stalled',
  ],
  tickets: Object.keys(ticketNames),
  staff: Object.keys(roles),
  audit: [
    'admin',
    'listing',
    'member',
    'report',
    'appeal',
    'ticket',
    'followup',
    'reminder',
    'verification',
    'comment',
    'settings',
    'staff',
  ],
}
const resources = {
  admin: '切换岗位',
  listing: '发布',
  member: '会员',
  report: '举报',
  appeal: '申诉',
  ticket: '客服工单',
  followup: '业务跟进',
  reminder: '站内提醒',
  verification: '核验',
  comment: '评论',
  settings: '运营设置',
  staff: '团队',
}
const labels = {
  tickets: ticketNames,
  comments: { hidden: '已隐藏' },
  freight: { ...shippingFilters, open: '询价中', selected: '已采纳', closed: '已关闭' },
  purchases: { open: '采购中', closed: '已结束' },
  appeals: { open: '待复核', resolved: '已恢复', dismissed: '维持下架' },
  audit: resources,
  verifications: { pending: '待核验' },
}
export const textFor = (page, name) => labels[page]?.[name] || names[name] || name
export const brand = `<a href="#dashboard" class="brand"><img src="../assets/mark.svg" alt=""><b>贸屿</b><span>运营后台</span></a>`
export const btn = (op, text, ico = '', cls = 'btn', id = '') =>
  `<button type="button" class="${cls}" data-op="${op}" data-id="${e(id)}">${ico ? i(ico, 16) : ''}${e(text)}</button>`
export const sym = (op, label, ico) =>
  `<button class="sym" type="button" data-op="${op}" title="${label}" aria-label="${label}">${i(ico, 19)}</button>`
export const tag = (v, p = '') => `<span class="tag ${v}">${e(textFor(p, v))}</span>`
export const fmt = (t) =>
  t
    ? new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Shanghai',
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(t))
    : '—'
export const field = (label, key, placeholder = '', type = 'text', extra = '') =>
  `<label class="field"><span>${label}</span><input type="${type}" name="${key}" placeholder="${placeholder}" ${extra} required></label>`
export const submit = (label, cls = 'primary') => `<button type="submit" class="btn ${cls}">${label}</button>`
export const opts = (obj, selected = '') =>
  Object.entries(obj)
    .map(([k, v]) => `<option value="${e(k)}" ${selected === k ? 'selected' : ''}>${e(v)}</option>`)
    .join('')
export function login() {
  const icons = ['ShieldCheck', 'BriefcaseBusiness', 'ClipboardCheck', 'History']
  const choices = Object.entries(roles).map(([key, name], index) =>
    btn('demo', name, icons[index], 'btn' + (!index ? ' primary' : ''), key)).join('')
  return `<div class="login"><section class="login-art"><a class="brand" href="../"><img src="../assets/mark.svg" alt="">贸屿 TradeIsle</a><div><b>连接全球，发现外贸商机</b><p>供应 · 采购 · 物流 · 社区</p></div></section>
  <section class="access"><div><a class="to-site quiet" href="../">${i('ArrowLeft', 16)} 返回前台</a>
  ${brand}<h1>选择运营岗位</h1><p class="hint">请用同一浏览器打开前台和后台。切换岗位会结束其他后台页面的原岗位会话，不影响前台会员身份。</p>
  <div class="demo-grid">${choices}</div><div class="demo-ribbon"><div class="demo-ribbon-inner"><span><strong>演示版</strong> · 数据只存在此浏览器，请勿填写真实资料</span><div><button type="button" data-pages-reset>重置演示</button></div></div></div></div></section></div>`
}
export function shell(s) {
  const {
    session: { me, demo },
    page,
    result,
  } = s
  const groups = sections
    .map((t, idx) => {
      const navs = access[me.role].filter((k) => nav[k][2] === idx)
      return navs.length
        ? `<div class="group">${t ? `<small>${t}</small>` : ''}${navs.map((k) => `<a href="#${k}" ${page === k ? 'aria-current="page"' : ''} title="${nav[k][0]}">${i(nav[k][1], 19)}<span>${nav[k][0]}</span>${result.pending[k] ? `<em>${result.pending[k]}</em>` : ''}</a>`).join('')}</div>`
        : ''
    })
    .join('')
  return `<aside>${brand}<nav>${groups}</nav><div class="side-end">
 <div class="profile"><b>${e(Array.from(me.name)[0])}</b><div><strong>${e(me.name)}</strong><small>${roles[me.role]}</small></div>${sym('logout', '切换岗位', 'ArrowLeftRight')}</div></div></aside>
 <div class="veil" data-op="side"></div><div class="canvas"><header><div>${sym('side', '切换侧栏', 'PanelLeft')}<span class="crumb">管理后台 ${i('ChevronRight', 14)}</span><b>${nav[page][0]}</b></div>
 <div><span id="sync" class="sync-badge" role="status" title="后台每 8 秒自动检查更新">已同步</span><span class="env ${demo ? 'test' : ''}">${demo ? '浏览器演示' : '独立数据'}</span>
 <a href="../" target="_blank" rel="noopener" class="visit" aria-label="访问前台">${i('ArrowUpRight', 17)}<span>访问前台</span></a>
 ${btn('help', '操作指南', 'CircleHelp', 'quiet guide-link')}${demo ? btn('logout', '切换岗位', 'ArrowLeftRight', 'btn small') : btn('logout', '退出', 'LogOut', 'btn small')}</div></header><div class="demo-ribbon"><div class="demo-ribbon-inner"><span><strong>演示版</strong> · 数据只存在此浏览器，请勿填写真实资料</span><div><button type="button" data-pages-reset>重置演示</button></div></div></div>
 <main><div class="title"><div><h1>${nav[page][0]}</h1><span>${page === 'dashboard' ? `数据更新于 ${fmt(Date.now())} · 北京时间` : { tickets: '按会员最近留言时间跟进，内部备注仅团队可见', members: '查看公开资料，管理账号与登录状态', listings: '统一审核产品、采购、物流询价和社区话题', reports: '核对举报内容并反馈处理结果', comments: '查看社区讨论，处置不当评论', purchases: '关注缺少供应商响应的采购需求，跟进意向选定进度', appeals: '对照原下架依据与申诉材料，记录复核决定', freight: '跟进询价进度、有效报价与到期情况', staff: '查看四个演示岗位与权限', audit: '追溯管理操作及其处理依据', settings: '管理前台公告与内容审核规则', verifications: '查看示例申请，体验企业核验与反馈' }[page]}</span></div>
 <div>${page === 'dashboard' && ['owner', 'operator', 'auditor'].includes(me.role) ? btn('brief', '运营简报', 'ChartColumn', 'btn primary') : ''}${btn('refresh', '刷新', 'RefreshCw', 'btn')}</div></div>
 ${page === 'dashboard' ? dashboard(s) : page === 'settings' ? settings(result) : tablePage(s)}
 </main></div>`
}
function dashboard({ session: { me }, result: r }) {
  const { stats: t, trend, distribution, latest, pending } = r
  const cards = [
    ['注册会员', t.members, 'Users', 'blue', '已认证企业', t.verified, 'members'],
    ['在架内容', t.listings, 'FileText', 'teal', '今日提交', trend.at(-1).listings, 'listings'],
    [
      '进行中采购',
      r.overview?.purchases.active ?? (distribution.find((x) => x.kind === 'demand')?.n || 0),
      'ClipboardList',
      'violet',
      r.overview ? '待报价' : '在架帖子',
      r.overview?.purchases.unanswered ?? (distribution.find((x) => x.kind === 'post')?.n || 0),
      'purchases',
    ],
    [
      '进行中询价',
      t.freight,
      'Ship',
      'orange',
      r.overview ? '待报价' : '累计报价',
      r.overview?.freight.unanswered ?? t.quotes,
      'freight',
    ],
  ]
  const link = (page, label = '查看全部') =>
    `<a class="quiet" href="#${page}">${label}${i('ChevronRight', 15)}</a>`
  const metrics = cards
    .map(([label, value, ic, color, more, n, key], idx) => {
      const allowed = access[me.role].includes(key)
      return `<${allowed ? `a href="#${key}"` : 'section'} class="panel metric">${iSpot(ic, color)}<h3>${label}</h3><b>${value.toLocaleString()}</b><small>${more} <strong>${n}</strong></small></${allowed ? 'a' : 'section'}>`
    })
    .join('')
  const chart = `<section class="panel chart"><div class="panel-head"><h2>业务趋势</h2><select id="range" aria-label="趋势时间范围">${opts({ 14: '近 14 天', 7: '近 7 天' }, '14')}</select></div>
 <div class="legend"><span>新增发布</span><span>新增会员</span></div><div id="graph">${trendChart(trend)}</div></section>`
  const tasks = [
    ['listings', '内容待审核', 'FileClock', 'blue', 'pending'],
    ['verifications', '企业待核验', 'BadgeCheck', 'teal', 'pending'],
    ['reports', '举报待处理', 'Flag', 'orange', 'open'],
    ['appeals', '申诉待复核', 'Scale', 'violet', 'open'],
    ['tickets', '工单待处理', 'Headset', 'blue', 'todo'],
  ].filter(([key]) => access[me.role].includes(key))
  const task = `<section class="panel tasks"><div class="panel-head"><h2>待办事项</h2><span class="count">${tasks.reduce((n, [key]) => n + pending[key], 0)} 项</span></div><div class="task-list">${tasks.map(([key, name, ico, color, param]) => `<a href="#${key}/${param}">${iSpot(ico, color)}<span>${name}</span><strong>${pending[key]}</strong>${i('ChevronRight', 16)}</a>`).join('')}</div></section>`
  const queue = `<section class="panel queue"><div class="panel-head"><h2>待审内容${r.queue.late ? ` <small class="late">${r.queue.late} 条超 24 小时</small>` : ''}</h2>${link('listings/pending')}</div>
 ${
   latest.length
     ? `<div class="queue-list">${latest
         .map(
           (l) => `<button data-op="row" data-id="${l.id}" type="button">
 ${l.image ? `<img src="${e(demoImage(l.image))}" alt="">` : iSpot(l.kind === 'post' ? 'MessagesSquare' : 'Ship', l.kind === 'post' ? 'violet' : 'teal')}
 <div><strong class="cut">${e(l.title)}</strong><small class="cut">${e(l.company)}</small></div><span class="category ${l.kind}">${kinds[l.kind]}</span><time>${ago(l.submittedAt)}</time><span class="link">去审核 ${i('ChevronRight', 14)}</span></button>`,
         )
         .join('')}</div>`
     : empty('所有待审内容已处理')
 }</section>`
  let start = 0
  const theme = ['#2563eb', '#14b7a6', '#ffab46', '#8b73f1']
  const parts = Object.entries(kinds).map(([key, name], idx) => {
    const n = distribution.find((it) => it.kind === key)?.n || 0
    const ratio = t.listings ? (n / t.listings) * 100 : 0
    const segment = theme[idx] + ' ' + start + '% ' + (start + ratio) + '%'
    start += ratio
    return { name, segment, n, color: theme[idx], ratio }
  })
  const pie = `<section class="panel pie"><div class="panel-head"><h2>在架内容分布</h2></div><div class="ring" style="background:${t.listings ? 'conic-gradient(' + parts.map((p) => p.segment).join(',') + ')' : '#eef2f8'}"><div><b>${t.listings}</b><span>内容总数</span></div></div>
 ${parts.map((p) => `<div class="pie-key"><i style="background:${p.color}"></i><span>${p.name}</span><b>${p.n}</b><small>${p.ratio.toFixed(1)}%</small></div>`).join('')}</section>`
  const audit = `<section class="panel audit-mini"><div class="panel-head"><h2>最近操作</h2>${link('audit')}</div>${r.log.map((l) => `<div><strong>${e(l.action)}</strong><span class="cut">${e(l.actor)}</span><time>${fmt(l.createdAt)}</time></div>`).join('')}</section>`
  return `<div class="metrics">${metrics}</div>${r.overview && me.role !== 'auditor' && r.overview.purchases.due + r.overview.freight.due ? `<p class="callout due-alert">已到跟进日期　<a href="#purchases/due">采购 ${r.overview.purchases.due} 条</a>　<a href="#freight/due">物流 ${r.overview.freight.due} 条</a></p>` : ''}<div class="dash">${chart}${tasks.length ? task : pie}${tasks.length ? queue : audit}${tasks.length ? pie : ''}</div>${r.overview ? pipelinePanel(r.overview, me.role) : ''}`
}
export function iSpot(ic, color) {
  return `<span class="spot ${color}">${i(ic, 21)}</span>`
}
export const empty = (label) => `<div class="empty">${i('Inbox', 32)}${e(label || '暂无匹配的记录')}</div>`
const columns = {
  tickets: ['工单主题', '类型', '提交企业', '处理人', '进度', '更新于'],
  members: ['会员', '公司', '业务身份', '认证', '账号状态', '注册时间'],
  listings: ['标题', '类型', '发布企业', '审核状态', '业务状态', '提交时间'],
  reports: ['举报内容', '原因', '举报人', '处理进度', '举报时间'],
  verifications: ['企业名称', '申请人', '会员身份', '核验状态', '申请时间'],
  comments: ['评论内容', '所属话题', '作者', '展示状态', '评论时间'],
  appeals: ['下架内容', '申诉企业', '依据', '复核状态', '申诉时间'],
  purchases: ['采购需求', '需求量', '目的地', '有效 / 总数', '跟进状态', '采购截止'],
  freight: ['运输路线', '运输方式', '货物', '有效 / 总数', '跟进状态', '备货日期'],
  staff: ['员工', '邮箱', '岗位', '状态', '最近登录'],
  audit: ['操作时间', '账号', '操作', '对象', '处理依据', '来源地址'],
}
function stageTag(r, page) {
  return (
    tag(r.stage, page) +
    (r.followDate ? `<small class="follow-date">${e(r.staffName)} · ${r.followDate.slice(5)}</small>` : '')
  )
}
function row(page, r, batch, demo) {
  const cells = {
    tickets: () => [
      '#' + r.id + '　' + e(r.title),
      e(r.category),
      e(r.company),
      e(r.assigneeName || '—'),
      tag(r.status, 'tickets') + (r.late ? '<small class="case-late">超 24 小时</small>' : ''),
      fmt(r.updatedAt),
    ],
    members: () => [
      `<div class="person">${avatar(r, 32)} ${e(r.name)}</div>`,
      e(r.company),
      e(r.role),
      r.verified ? tag('approved') : '未认证',
      tag(r.accountState),
      fmt(r.createdAt),
    ],
    listings: () => [
      e(r.title),
      kinds[r.kind],
      e(r.company),
      r.accountState === 'suspended' ? '发布人已停用' : tag(r.moderation),
      r.status === 'open' ? '开放' : '已关闭',
      fmt(r.submittedAt),
    ],
    comments: () => [
      e(r.body),
      e(r.title),
      e(r.name),
      tag(r.hidden ? 'hidden' : 'visible', page),
      fmt(r.createdAt),
    ],
    reports: () => [e(r.title), e(r.category), e(r.name), tag(r.status), fmt(r.createdAt)],
    verifications: () => [e(r.company), e(r.name), e(r.role), tag(r.status, page), fmt(r.createdAt)],
    appeals: () => [e(r.title), e(r.company), e(r.body), tag(r.status, page), fmt(r.createdAt)],
    purchases: () => [
      e(r.title),
      e(r.quantity),
      e(r.location),
      r.valid + ' / ' + r.quoteCount,
      stageTag(r, page),
      r.deadline || '长期',
    ],
    freight: () => [
      e(r.origin) + ' → ' + e(r.destination),
      e(r.mode),
      e(r.title),
      r.valid + ' / ' + r.quoteCount,
      stageTag(r, page) + shipmentTag(r, fmt),
      e(r.readyDate),
    ],
    staff: () => [
      e(r.name),
      e(r.email),
      roles[r.role],
      '演示岗位',
      fmt(r.lastLogin),
    ],
    audit: () => [
      fmt(r.createdAt),
      e(r.actor),
      e(r.action),
      e(resources[r.resource] || r.resource) + ' #' + e(r.target),
      e(r.summary || '—'),
      e(r.ip),
    ],
  }[page]()
  const op =
    {
      listings: r.moderation === 'pending' ? '审核' : '查看',
      appeals: r.status === 'open' ? '复核' : '查看',
      reports: r.status === 'open' ? '处理' : '查看',
      verifications: r.status === 'pending' ? '核验' : '查看',
      tickets: r.status === 'closed' ? '查看' : '处理',
      members: '管理',
      staff: '查看',
    }[page] || '查看'
  return `<tr data-op="row" data-id="${r.id}">${cells.map((c, i) => `<td data-title="${columns[page][i]}"><div class="cut">${i === 0 && batch ? `<input class="mark-batch" type="checkbox" value="${r.id}" aria-label="选中 ${e(r.title)}">` : ''}${c}</div></td>`).join('')}<td><button type="button" class="link">${op}${i('ChevronRight', 14)}</button></td></tr>`
}
function tablePage({ page, status, kind, q, result: r, extra, session }) {
  const batch = page === 'listings' && status === 'pending' && r.rows.length > 0
  const extraQuery = page === 'audit' && Object.values(extra).some(Boolean)
  const tools =
    page === 'audit'
      ? `<div class="audit-query">
 <label>操作人<input form="filters" type="text" name="actor" placeholder="完整账号" maxlength="160" value="${e(extra.actor)}"></label>
 <label>动作<select form="filters" name="action">${opts(Object.fromEntries([['', '全部动作'], ...r.actions.map((a) => [a, a])]), extra.action)}</select></label>
 <label>对象编号<input form="filters" type="text" name="target" maxlength="160" placeholder="精确匹配" value="${e(extra.target)}"></label>
 <label>开始日期<input form="filters" type="date" name="since" value="${e(extra.since)}"></label>
 <label>结束日期<input form="filters" type="date" name="until" value="${e(extra.until)}"></label>
 </div>`
      : ''
  const toolbar = batch
    ? `<div class="batchbar"><label><input type="checkbox" id="select-all"> 全选本页</label><span id="selected">已选 0 条</span><div>${btn('batch', '批量驳回', '', 'btn small warn', 'rejected')}${btn('batch', '批量通过', 'CheckCheck', 'btn small primary', 'approved')}</div></div>`
    : ''
  const summary =
    page === 'tickets'
      ? ticketCards(r.summary, kind, status)
      : r.summary
        ? `<div class="pipeline">${summaryLinks(r.summary, page, status)}</div>`
        : ''

  const pages = Math.ceil(r.total / r.size)
  return `${summary}${page === 'freight' ? fulfillment(r.summary, status) : ''}<section class="panel listing"><div class="table-top"><div class="tabs">${[
    '',
    ...filters[page],
  ]
    .filter((key) => page !== 'freight' || !Object.hasOwn(shippingFilters, key))
    .map((key) =>
      btn(
        'tab',
        key ? textFor(page, key) + (key === 'due' ? ' ' + r.summary.due : '') : '全部',
        '',
        'tab ' + (status === key ? 'selected' : ''),
        key,
      ),
    )
    .join('')}</div>
 <form id="filters" class="search" data-submit="search">${page === 'tickets' ? `<select id="kind" aria-label="工单归属">${opts({ '': '全部归属', mine: '我的待办', unassigned: '待认领' }, kind)}</select>` : ''}${page === 'members' ? `<select id="kind" aria-label="会员身份">${opts({ '': '所有身份', 采购商: '采购商', 供应商: '供应商', 货代: '货代', 外贸人: '外贸人' }, kind)}</select>` : ''}${page === 'listings' ? `<select id="kind" aria-label="信息类型">${opts({ '': '所有类型', ...kinds }, kind)}</select>` : ''}<div>${i('Search', 16)}<input type="search" name="q" value="${e(q)}" placeholder="搜索关键词或编号" maxlength="100" aria-label="搜索关键词或编号"></div>${submit('搜索', '')}</form></div>
 ${tools}${toolbar}<div class="table-box"><table><thead><tr>${columns[page].map((c) => `<th>${c}</th>`).join('')}<th>操作</th></tr></thead><tbody>${r.rows.map((x) => row(page, x, batch, session.demo)).join('')}</tbody></table></div>
 ${r.total ? '' : empty('暂无记录')}<div class="pager"><span>共 ${r.total} 条记录</span>${q || status || kind || extraQuery ? btn('reset', '清除筛选', '', 'link') : ''}<div>${r.number > 1 ? btn('prev', '上一页', '', 'btn small') : ''}<span>${r.number} / ${pages || 1}</span>${r.number < pages ? btn('next', '下一页', '', 'btn small') : ''}</div></div></section>`
}
function settings(result) {
  const { settings: v, env, history, checks } = result
  const sw = (key, title, info) =>
    `<label class="switch"><span><b>${title}</b><small>${info}</small></span><input type="checkbox" name="${key}" ${v[key] === '1' ? 'checked' : ''}></label>`
  return `<div class="dash launch-grid"><form class="panel form-panel" data-submit="settings"><h2>平台规则　<span class="count">已发布 V${history[0].id}</span></h2>
 ${v.registration === '1' ? '<input type="hidden" name="registration" value="1">' : ''}
 ${['supportEmail','termsUrl','privacyUrl'].map(key => `<input type="hidden" name="${key}" value="${e(v[key])}">`).join('')}
 ${sw('preReview', '发布前审核', '开启后，新增和编辑的内容审核通过才会公开。已排队内容继续等待审核。')}
 <label class="field"><span>首页公告</span><textarea name="announcement" rows="5" maxlength="300" placeholder="输入公告，留空可撤下公告">${e(v.announcement)}</textarea></label> <div class="tail">${submit('预览变更')}</div></form>
 ${releaseList(history)} </div>`
}
function summaryLinks(r, page, status) {
  const links = [
    ['open', '进行中', r.active],
    ['stalled', '超 24 小时无报价', r.stalled],
    ['responded', '已有有效报价', r.responded],
    ['expiring', '报价今日到期', r.expiring],
    ['selected', page === 'freight' ? '已采纳' : '已选定', r.selected],
  ]
  return links
    .map(
      ([key, title, n]) =>
        `<a class="panel flow-item ${status === key ? 'current' : ''}" href="#${page}/${key}"><span>${title}</span><b>${n}</b></a>`,
    )
    .join('')
}
function pipelinePanel(overview, role) {
  return `<section class="panel conversion"><div class="panel-head"><h2>采购与物流跟进</h2><span class="hint">统计已通过审核且会员正常的业务单</span></div>
 ${Object.entries(overview)
   .map(
     ([key, r]) =>
       `<div class="pipeline-line"><div><span class="spot ${key === 'freight' ? 'teal' : 'violet'}">${i(key === 'freight' ? 'Ship' : 'ClipboardList', 20)}</span><b>${nav[key][0]}</b></div>${role === 'auditor' ? `<span>进行中 ${r.active} · 待报价 ${r.unanswered} · 已选定 ${r.selected}</span>` : summaryLinks(r, key, '')}</div>`,
   )
   .join('')}</section>`
}
