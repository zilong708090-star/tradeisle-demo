import { s, esc, icon, user, item, ago, button, empty, avatar, own } from './core.js'
import { dialog } from './forms.js'
import { statusName } from './catalog.js'
import { getQuoteRows } from './compare.js'

const activityLabels = {
  quote: '提交了物流报价',
  withdrawn: '撤回了物流报价',
  accepted: '采纳了你的报价',
  declined: '选择了其他报价',
  comment: '评论了你的话题',
}
export function activities() {
  const all = [...(s.alerts || []), ...(s.notifications || [])].sort(
    (a, b) =>
      Number(!!a.readAt) - Number(!!b.readAt) || b.createdAt.localeCompare(a.createdAt) || b.id - a.id,
  )
  const total = all.filter((a) => !a.readAt).length
  return dialog(
    '业务提醒',
    `<div class="notifications">
 ${all.length ? `<div class="sec-head"><span class="muted">${total ? `${total} 条未读` : '全部已读'}</span>${total ? button('readAll', '全部标为已读', 'CheckCheck', '', 'text-link') : ''}</div>` : ''}
 ${
   all
     .map((a) => {
       if (a.tab)
         return `<button class="notice ${a.readAt ? '' : 'fresh'}" data-act="workflow" data-id="${a.id}"><span class="workflow-icon">${icon({ mine: 'FileCheck', offers: 'ClipboardList', quotes: 'Ship', verify: 'ShieldCheck', reports: 'Flag', tickets: 'Headset' }[a.tab] || 'Bell', 19)}</span><span><b>${esc(a.label)}</b><small class="ellipsis">${esc(a.context)}</small></span><time>${ago(a.createdAt)}</time></button>`
       const u = user(a.senderId),
         l = item(a.listingId)
       if (!u || !l) return ''
       const title = l.kind === 'freight' ? l.origin + ' → ' + l.destination + ' · ' + l.title : l.title
       return `<button class="notice ${a.readAt ? '' : 'fresh'}" data-act="notice" data-id="${a.id}">${avatar(u, 38)}<span><b>${esc(u.name)}</b> ${esc(activityLabels[a.kind])}<small class="ellipsis">${esc(title)}</small></span><time>${ago(a.createdAt)}</time></button>`
     })
     .join('') || empty('还没有业务提醒', '审核结果、报价、举报、申诉和客服回复会出现在这里。')
 }</div>`,
  )
}

// CSV cells are always quoted. Neutralize leading spreadsheet formula characters in user-supplied text.
function cell(value) {
  let text = String(value ?? '')
  if (/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}
export function downloadQuotes(l) {
  if (!l || !own(l)) throw Error('只有询价发布者可导出完整明细')
  const rows = getQuoteRows(
    s.quotes.filter((q) => q.listingId === l.id),
    s.today,
  )
  const output = [
    [
      '询价编号',
      '货物',
      '起运地',
      '目的地',
      '运输方式',
      '货量',
      '备货日期',
      '公司',
      '报价人',
      '币种',
      '总价',
      '时效（天）',
      '有效期至（北京时间）',
      '状态',
      '价格比较',
      '时效比较',
      '费用范围',
      '包含费用',
      '不含费用',
      '预计起运日',
      '费用与船期说明',
      '报价时间（北京时间）',
    ],
  ]
  for (const q of rows) {
    const u = user(q.authorId)
    const live = l.status === 'open' && q.selectable
    output.push([
      l.id,
      l.title,
      l.origin,
      l.destination,
      l.mode,
      l.cargo,
      l.readyDate,
      u.company,
      u.name,
      q.currency,
      q.amount.toFixed(2),
      q.transitDays,
      q.validUntil,
      statusName(q),
      live && q.lowest ? '同币种同费用口径最低' : '',
      live && q.fastest ? '最快' : '',
      q.scope || '未注明',
      q.included,
      q.excluded,
      q.etd,
      q.note,
      new Date(q.createdAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }),
    ])
  }
  const file = new Blob(['\ufeff', output.map((r) => r.map(cell).join(',')).join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = '贸屿-物流报价-' + l.id + '-' + s.today + '.csv'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
