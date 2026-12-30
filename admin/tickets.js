import { esc as e, icon as i } from '../js/core.js'
import { fmt, btn, tag, opts } from './views.js'

export const ticketNames = {
  todo: '待客服处理',
  open: '待认领',
  processing: '处理中',
  waiting: '待会员回复',
  resolved: '待确认解决',
  closed: '已关闭',
  late: '超 24 小时',
}
export function ticketCards(r, kind, status) {
  const links = [
    ['todo', '待客服处理', r.todo],
    ['unassigned', '待认领', r.unassigned],
    ['mine', '我的待办', r.mine],
    ['late', '等待超 24 小时', r.late],
    ['waiting', '待会员回复', r.waiting],
    ['resolved', '待确认解决', r.resolved],
  ]
  return `<div class="pipeline case-stats">${links
    .map(([code, label, n]) => {
      const filter = ['mine', 'unassigned'].includes(code) ? code : ''
      const state = filter ? 'todo' : code
      return `<a class="panel flow-item ${kind === filter && status === state ? 'current' : ''}" href="#tickets/${state}${filter ? '/' + filter : ''}"><span>${label}</span><b>${n}</b></a>`
    })
    .join('')}</div>`
}
const messageLabel = {
  member: '会员',
  claim: '接单记录',
  reply: '客服回复',
  resolved: '解决说明',
  note: '内部备注',
  closed: '已确认关闭',
}
const visibility = {
  reply: '会员会收到回复和站内提醒。请勿包含其他人的联系方式或报价。',
  note: '只保存在后台。不会给会员发提醒，也不会改变当前工单状态。',
  resolve: '会员将看到解决说明，可以确认关闭或继续追问。',
}
const actionNames = { reply: '回复会员', note: '保存内部备注', resolve: '提交解决说明' }
export function adjustTicket(form) {
  const key = form.elements.to.value
  form.querySelector('[type=submit]').textContent = actionNames[key]
  form.querySelector('.case-hint').textContent = visibility[key]
  form.dataset.mode = key
  const area = form.elements.body
  area.placeholder = key === 'note' ? '仅团队可见，写明核对情况和下一步' : '写明给会员的答复和后续操作'
}
export function ticketBody(r, actor) {
  const mine = r.assigneeId === actor.id,
    closed = r.status === 'closed',
    resolved = r.status === 'resolved'
  const messages = r.entries
    .map(
      (m) => `<article class="case-message ${e(m.kind)}"><div><b>${e(messageLabel[m.kind] || '处理记录')}</b>
  <span>${e(m.kind === 'member' ? r.name : m.staffName || '')}</span><time>${fmt(m.createdAt)}</time></div>
  ${m.body ? `<p>${e(m.body)}</p>` : ''}</article>`,
    )
    .join('')
  const mode = resolved ? 'note' : 'reply'
  let tools = ''
  if (!closed) {
    if (!mine)
      tools = `<div class="case-claim"><p>${r.assigneeId ? '接手后，原处理人保留历史记录，新的回复由你负责。' : '认领后可以回复会员、写内部备注或提交解决说明。'}</p>${btn('claim', r.assigneeId ? '接手工单' : '认领工单', 'Headset', 'btn primary')}</div>`
    else
      tools = `<form data-submit="ticket" class="stack case-edit" data-mode="${mode}">
 <div class="case-label"><label for="case-type">处理方式</label><select name="to" id="case-type">${opts(resolved ? { note: '内部备注' } : { reply: '回复会员', note: '内部备注', resolve: '标记解决' }, mode)}</select></div>
 <p class="case-hint" aria-live="polite">${visibility[mode]}</p>
 <label class="field"><textarea aria-label="处理内容" name="body" required maxlength="2000" rows="4" placeholder="${resolved ? '仅团队可见，写明核对情况和下一步' : '写明给会员的答复和后续操作'}"></textarea></label>
 <div class="tail">${btn('close', '取消')}<button class="btn primary" type="submit">${actionNames[mode]}</button></div></form>`
  }
  return `<div class="line">${tag(r.status, 'tickets')}<small>${e(r.category)} · ${r.entries.length} 条记录</small></div>
 <h2 class="subject">${e(r.title)}</h2>
 <div class="case-facts"><p>${e(r.company)} · ${e(r.name)} ${r.accountState === 'suspended' ? '（会员已停用）' : ''}</p>
 <p>处理人　${e(r.assigneeName || '待认领')}</p>${r.listingId ? `<p>关联业务　#${r.listingId} ${e(r.listingTitle || '')}</p>` : ''}</div>
 <div class="case-thread">${messages}</div>${tools}`
}
