import { s, ui, esc, icon, kinds, item, ago, button, iconBtn, empty, options, avatar } from './core.js'
import { dialog, input, textarea, submit } from './forms.js'

const categories = ['账号与认证', '发布与审核', '采购报价', '物流询价', '消息与交流', '其他']
const byKind = { supply: '发布与审核', demand: '采购报价', freight: '物流询价', post: '消息与交流' }
const states = {
  open: '待接单',
  processing: '处理中',
  waiting: '待你回复',
  resolved: '待你确认',
  closed: '已关闭',
}
const waiting = (t) => ['waiting', 'resolved'].includes(t.status)
const tags = (t) => `<span class="ticket-badge ${t.status}">${states[t.status]}</span>`
const privacy = '仅你和平台客服可见。请勿填写密码、验证码、银行账号或未脱敏的证件信息。'
const timeFormat = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const time = (date) =>
  `<time datetime="${esc(date)}" title="北京时间">${timeFormat.format(new Date(date))}</time>`

// Never store support text in URLs, localStorage or on a shared device.
const drafts = new Map()
let owner = 0
export function syncTicketOwner() {
  const account = s.me?.id || 0
  if (owner !== account) {
    drafts.clear()
    owner = account
  }
}
export function forgetDraft(key) {
  drafts.delete(key)
}
function saveDraft(event) {
  const form = event.target.closest('form[data-draft]')
  if (form && owner && owner === s.me?.id)
    drafts.set(form.dataset.draft, Object.fromEntries(new FormData(form)))
}
if (typeof document !== 'undefined') {
  document.addEventListener('input', saveDraft)
  document.addEventListener('change', saveDraft)
}

export const findTicket = (id) => s.myTickets?.find((t) => t.id === +id)
export const ticketPage = () => ui.page === 'desk' && ui.sub === 'tickets'
export const ticketTools = () =>
  ui.link
    ? `<a href="#desk/tickets" class="mutebtn">${icon('ChevronLeft', 16)}全部工单</a>`
    : button('ticket-new', '提交工单', 'Plus', '', 'btn primary small')

export function newTicket(l) {
  const key = 'new-' + (l?.id || 0)
  const draft = drafts.get(key) || {}
  const id = +(draft.listingId ?? l?.id ?? 0)
  const selected = item(id)
  const category = draft.category || byKind[selected?.kind] || ''
  const links = Object.entries(kinds)
    .map(([kind, title]) => {
      const rows = s.listings.filter((row) => row.kind === kind)
      return rows.length
        ? `<optgroup label="${title}">${rows
            .map(
              (row) =>
                `<option value="${row.id}" ${row.id === id ? 'selected' : ''}>#${row.id}　${esc(row.title)}</option>`,
            )
            .join('')}</optgroup>`
        : ''
    })
    .join('')
  return dialog(
    '提交客服工单',
    `<form data-form="ticket" class="form-grid ticket-form" data-draft="${key}" autocomplete="off">
    <p class="wide ticket-warning">${icon('ShieldCheck', 18)}${privacy}</p>
    <label class="field"><span>问题类型<i> *</i></span><select name="category" required><option value="">请选择问题类型</option>${options(categories, category)}</select></label>
    <label class="field"><span>关联业务（可选）</span><select name="listingId"><option value="">不关联业务</option>${links}</select></label>
    ${input('title', '问题标题', draft.title, '概述遇到的问题', 'minlength="2" maxlength="100"', true, 'wide')}
    ${textarea('body', '问题描述', draft.body, '请说明操作步骤、遇到的情况和希望得到的帮助（至少 5 个字）。', 2000, 5)}
    <div class="wide form-tail"><small>草稿仅保留至本页刷新、切换账号或退出。</small>${submit('提交工单', 'Send')}</div>
  </form>`,
    '',
    l ? iconBtn('detail', '返回', 'ChevronLeft', l.id) : '',
  )
}

export function closePrompt(ticket) {
  if (ticket?.status !== 'resolved') throw Error('工单状态已变化，请查看最新回复。')
  const unsent = drafts.get('reply-' + ticket.id)?.body?.trim()
  return dialog(
    '确认问题已解决？',
    `
    <div class="summary"><strong>#${ticket.id}　${esc(ticket.title)}</strong></div>
    <p class="prose">${unsent ? '还有未发送的追问，关闭后会丢弃草稿。' : ''}关闭后仍可查阅记录，如有其他问题请提交新工单。</p>
    <div class="actions end">${button('close', '返回工单')}${button('do-ticket-close', '确认关闭', 'Check', ticket.id, 'btn primary', `data-revision="${ticket.revision}"`)}</div>
  `,
    'narrow',
  )
}

function list() {
  const all = s.myTickets || []
  const pending = all.filter((t) => t.status !== 'closed')
  const todo = all.filter(waiting)
  const filters = [
    ['全部', all],
    ['待我处理', todo],
    ['处理中', pending.filter((t) => !waiting(t))],
    ['已关闭', all.filter((t) => t.status === 'closed')],
  ]
  const rows = filters.find(([label]) => ui.filter === label)?.[1] || all
  const intro = `<div class="ticket-intro"><span>${icon('Headset', 24)}</span>
    <div><strong>${todo.length ? '有 ' + todo.length + ' 条工单等你处理' : '平台客服'}</strong>
    <p>遇到账号、发布、报价或运输问题，可在这里联系平台。回复会同步到业务提醒。</p></div></div>`
  if (!all.length)
    return (
      intro +
      empty(
        '还没有工单',
        '也可以先查阅常用操作说明。',
        button('help', '使用指南', 'BookOpen', '', 'btn light small'),
      )
    )
  const chips = filters
    .map(([label, group]) =>
      button(
        'filter',
        label + ' ' + group.length,
        '',
        label,
        'chip' + (label === ui.filter ? ' chosen' : ''),
        `aria-pressed="${label === ui.filter}"`,
      ),
    )
    .join('')
  const unread = new Set(s.alerts.filter((a) => a.tab === 'tickets' && !a.readAt).map((a) => a.ticketId))
  const markup = rows
    .slice(0, ui.pageSize)
    .map((t) => {
      const last = t.entries.at(-1)
      const prefix = ['reply', 'resolved'].includes(last?.kind) ? '客服　' : ''
      return `<a href="#desk/tickets/${t.id}" class="ticket-row">
      <div class="ticket-topic">
      <small>#${t.id} · ${esc(t.category)}<time>${ago(t.updatedAt)}</time></small>
      <strong class="ellipsis">${unread.has(t.id) ? '<i aria-label="未读"></i>' : ''}${esc(t.title)}</strong>
      <p class="ellipsis">${prefix}${esc(last?.body || '工单已关闭')}</p></div>
      ${tags(t)}${icon('ChevronRight', 16)}</a>`
    })
    .join('')
  return (
    intro +
    `<div class="ticket-filters filter-group">${chips}</div>
    ${markup || empty('暂无此类工单', '', button('filter', '查看全部', '', '全部', 'btn light small'))}
    ${rows.length > ui.pageSize ? button('more', '加载更多', 'ChevronDown', '', 'btn center-btn') : ''}`
  )
}

function message(entry) {
  if (entry.kind === 'closed')
    return `<div class="ticket-event">${icon('CircleCheck', 16)}已确认关闭　${time(entry.createdAt)}</div>`
  const mine = entry.kind === 'member'
  const name = mine ? '我' : entry.kind === 'resolved' ? '平台客服 · 解决方案' : '平台客服'
  return `<article class="ticket-entry ${mine ? 'member' : 'agent'}" data-entry="${entry.id}">
    ${mine ? avatar(s.me, 32) : '<span class="ticket-agent">' + icon('Headset', 18) + '</span>'}
    <div><header><b>${name}</b>${time(entry.createdAt)}</header><p>${esc(entry.body)}</p></div></article>`
}

function thread(t) {
  if (!t)
    return empty(
      '无法查看此工单',
      '请确认当前登录账号。',
      '<a class="btn light" href="#desk/tickets">查看我的工单</a>',
    )
  const link = item(t.listingId)
  const association = link
    ? button('detail', '#' + link.id + ' · ' + link.title, 'Link2', link.id, 'ticket-link')
    : t.listingTitle
      ? '<span class="muted">原关联业务已不可见</span>'
      : ''
  const key = 'reply-' + t.id
  const resolved = t.status === 'resolved'
  const closed = t.status === 'closed'
  const full = t.entries.filter((row) => row.kind === 'member').length >= 50
  const hint = {
    open: '已提交，等待客服接单。',
    processing: '客服正在处理，可继续补充问题。',
    waiting: '客服已回复，请查看并补充所需信息。',
    resolved: '客服已提供解决方案。问题仍未解决？发送追问即可重新打开。',
    closed: '工单已关闭，可以随时查阅记录。',
  }[t.status]
  return `<section class="ticket-detail" data-ticket="${t.id}">
    <div class="ticket-title"><div><small>工单 #${t.id} · ${esc(t.category)}</small><h3>${esc(t.title)}</h3></div>${tags(t)}</div>
    ${association}
    <div role="log" aria-label="工单记录" class="ticket-history">${t.entries.map(message).join('')}</div>
    <div class="ticket-next"><p>${hint}</p>${resolved ? button('ticket-close', '确认解决', 'CircleCheck', t.id, 'btn primary small') : closed ? button('ticket-new', '提交新工单', 'Plus', '', 'btn light small') : ''}</div>
    ${
      closed
        ? ''
        : full
          ? '<p class="ticket-limit">已达到本单 50 条发言上限，需要继续咨询请提交新工单。</p>'
          : `<form data-form="ticket-reply" data-draft="${key}" data-id="${t.id}" autocomplete="off">
      <input type="hidden" name="revision" value="${t.revision}">
      <textarea aria-label="补充说明" name="body" rows="3" maxlength="2000" required placeholder="${resolved ? '请说明还需要协助的地方…' : '补充情况或回复客服…'}">${esc(drafts.get(key)?.body || '').replace(/^\n/, '\n\n')}</textarea>
      <div><small>${privacy}</small>${submit(resolved ? '发送追问' : '发送补充', 'Send')}</div>
    </form>`
    }
  </section>`
}

export function deskTickets() {
  return ui.link ? thread(findTicket(ui.link)) : list()
}
