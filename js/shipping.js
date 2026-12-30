import { s, esc, icon, own, user, publicListing } from './core.js'

const labels = {
  requested: '已发起跟进',
  confirmed: '已确认接单',
  picked_up: '已接货',
  in_transit: '运输中',
  delivered: '已送达',
  received: '已确认收货',
}
const actions = {
  requested: '发起运输跟进',
  confirmed: '确认接单',
  picked_up: '记录已接货',
  in_transit: '记录运输中',
  delivered: '记录已送达',
  received: '确认收货',
}
const progress = (q) =>
  (s.shipments || []).filter((row) => row.quoteId === q.id && row.listingId === q.listingId)
const timeFormat = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
export function shippingStatus(q) {
  if (q?.status !== 'accepted') return ''
  return labels[progress(q).at(-1)?.stage] || '待接单'
}

export function shippingProgress(l, q) {
  if (
    !q ||
    q.status !== 'accepted' ||
    l.status !== 'closed' ||
    !publicListing(l) ||
    user(q.authorId)?.accountState !== 'active' ||
    !s.me ||
    (!own(l) && !own(q))
  )
    return ''
  const rows = progress(q)
  const current = rows.at(-1)?.stage || ''
  const next = own(l)
    ? { '': 'requested', delivered: 'received' }[current]
    : {
        '': 'confirmed',
        requested: 'confirmed',
        confirmed: 'picked_up',
        picked_up: 'in_transit',
        in_transit: 'delivered',
      }[current]
  const waiting =
    current === 'received'
      ? '双方已完成本次运输跟进。'
      : current === 'delivered'
        ? '等待货主确认收货。'
        : '等待货代更新运输进度。'
  return `<section class="manual-shipping">
 <header>${icon('Ship', 18)}<h3>运输跟进</h3><span class="pill freight">${shippingStatus(q)}</span></header>
 <p>运输备注仅双方可见。运营可查看履约状态和最近节点时间，用于跟进提醒。双方手工记录，时间为北京时间，不代替船司跟踪或签收凭证。</p>
 <ol class="shipping-timeline">${rows
   .map(
     (event) => `<li data-stage="${esc(event.stage)}">
   <div><b>${labels[event.stage]}</b><time>${timeFormat.format(new Date(event.createdAt))}</time></div>
   <span>${event.actorId === l.authorId ? '货主' : '货代'} · ${esc(user(event.actorId)?.name)}</span>
   ${event.note ? `<p>${esc(event.note)}</p>` : ''}
 </li>`,
   )
   .join('')}</ol>
 ${
   next
     ? `<form data-form="shipping">
 <input type="hidden" name="listingId" value="${l.id}"><input type="hidden" name="quoteId" value="${q.id}"><input type="hidden" name="stage" value="${next}">
 <label>运输备注（选填）<textarea maxlength="500" rows="2" name="note" placeholder="可补充单号、所在地点或交接情况"></textarea></label>
 <div><small>请按实际情况填写，提交后会通知对方。</small>
 <button type="submit" data-stage="${next}" class="btn small primary">${actions[next]}</button></div>
 </form>`
     : `<p class="shipping-hint">${waiting}</p>`
 }
 </section>`
}
