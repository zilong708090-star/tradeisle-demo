import { shippingProgress, shippingStatus } from './shipping.js'
import {
  s,
  esc,
  icon,
  user,
  item,
  ago,
  avatar,
  empty,
  button,
  route,
  money,
  own,
  publicListing,
  verified,
  cta,
  clickable,
} from './core.js'
import { getQuoteRows } from './compare.js'

const missing = (value) => esc(value || '未注明')
export function freightTerms(l) {
  return `<p class="freight-term">期望费用范围 <b>${missing(l.scope)}</b></p>`
}
export function quoteSummary(q) {
  const mismatch = item(q.listingId)?.scope && item(q.listingId).scope !== q.scope
  return `<div class="fee-details">
  <div><span>费用范围</span><b>${missing(q.scope)}</b>${mismatch ? '<small class="fee-warning">与询价要求不同</small>' : ''}</div>
  <div><span>预计起运</span>${missing(q.etd)}</div>
  <div><span>已含费用</span>${missing(q.included)}</div>
  <div><span>不含费用</span>${missing(q.excluded)}</div></div>`
}
function liveQuote(q) {
  return item(q.listingId)?.status === 'open' && q.selectable
}
function expiry(q) {
  if (!liveQuote(q)) return ''
  const days = (Date.parse(q.validUntil) - Date.parse(s.today)) / 86400000
  return days === 0 ? '今日截止' : days === 1 ? '明日截止' : ''
}
function status(q) {
  return (
    { accepted: '已采纳', declined: '未采纳', withdrawn: '已撤回' }[q.status] ||
    (q.expired ? '已过期' : liveQuote(q) ? '待确认' : '询价已关闭')
  )
}
function bidCard(q, l, mine, canRebid) {
  const u = user(q.authorId),
    live = liveQuote(q)
  if (!u) return ''
  const actions = mine
    ? `<a class="btn small" href="#messages/${u.id}/${l.id}">${icon('MessageCircle', 16)}联系货代</a>` +
      (live ? button('accept', '采纳报价', 'Check', q.id, 'btn small primary') : '')
    : q.selectable
      ? button('withdraw', '撤回报价', 'RotateCcw', q.id, 'btn small')
      : canRebid && (q.expired || q.status === 'withdrawn')
        ? button('rebid', '复制并重新报价', 'RotateCcw', q.id, 'btn small primary')
        : ''
  return `<article class="bid ${q.status === 'accepted' ? 'accepted' : ''}" data-quote-id="${q.id}">
    <div class="bid-title"><button class="user-line" data-act="user" data-id="${u.id}">${avatar(u, 36)}
    <span><b>${esc(u.name)}${verified(u, true)}</b><small>${esc(u.company)} · ${ago(q.createdAt)}</small></span></button>
    <span class="pill ${live || q.status === 'accepted' ? q.status : 'withdrawn'}">${status(q)}</span></div>
    <div class="bid-data">
      <div><b>${money(q.amount, q.currency, true)}</b>${live && q.lowest ? '<small>同口径最低</small>' : ''}</div>
      <div>运输 <b>${q.transitDays} 天</b>${live && q.fastest ? '<small>同范围最快</small>' : ''}</div>
      <div>有效至 ${esc(q.validUntil)}${expiry(q) ? `<small class="fee-warning">${expiry(q)}</small>` : ''}</div>
    </div>
    ${quoteSummary(q)}
    ${q.note ? `<p class="prose">${esc(q.note)}</p>` : ''}
    ${actions ? `<div class="actions end">${actions}</div>` : ''}
  </article>`
}
function comparison(rows) {
  if (rows.length < 2) return ''
  return `<div class="compare-panel">
  <table aria-label="有效物流报价对照"><thead><tr><th>货代 / 范围</th><th>运输总价</th><th>起运 / 时效</th></tr></thead>
  <tbody>${rows
    .map(
      (q) => `<tr>
  <td><b class="ellipsis" title="${esc(user(q.authorId)?.company)}">${esc(user(q.authorId)?.company)}</b><small>${missing(q.scope)}</small></td>
  <td>${money(q.amount, q.currency, true)}${q.lowest ? '<small class="freight-best">同口径最低</small>' : ''}</td>
  <td>${missing(q.etd)}<small class="${q.fastest ? 'freight-best' : ''}">${q.transitDays} 天${q.fastest ? ' · 最快' : ''}</small></td></tr>`,
    )
    .join('')}</tbody></table>
  <p>同币种、同范围且费用项目一致才比较总价。时效只比较同范围的运输天数，具体条件见下方明细。</p></div>`
}

export function quoteList(l, rows) {
  const mine = own(l)
  const current = rows.filter((q) => liveQuote(q) || q.status === 'accepted')
  const history = rows.filter((q) => !current.includes(q))
  const canRebid = l.status === 'open' && current.length === 0 && !mine
  const near = current.filter(expiry)
  return `<section class="quotes freight-bids">
    <div class="sec-head"><h3>${mine ? '收到的报价' : '我的报价'} · ${rows.length}</h3>
      <div class="tools">${mine && rows.length ? button('download', '导出', 'Download', l.id, 'mutebtn') : ''}${button('refresh', '刷新', 'RefreshCw', l.id, 'mutebtn')}</div>
    </div>
    ${near.length ? `<div class="freight-expiry">${near.length} 份报价将在今天或明天截止，请及时确认。截止日按北京时间计算。</div>` : ''}
    ${shippingProgress(
      l,
      current.find((q) => q.status === 'accepted'),
    )}
    ${comparison(current)}
    ${current.map((q) => bidCard(q, l, mine, false)).join('')}
    ${
      history.length
        ? `<details class="freight-history" ${!current.length ? 'open' : ''}>
      <summary>历史报价 · ${history.length}</summary>
      ${history.map((q) => bidCard(q, l, mine, canRebid)).join('')}</details>`
        : ''
    }
    ${!rows.length && !l.partnerPaused ? empty(l.status === 'open' ? '暂未收到报价' : '该询价没有报价记录', l.status === 'open' ? '货代提交的报价将在这里显示。' : '') : ''}
  </section>`
}

export function deskQuotes() {
  const incoming = s.listings.filter((l) => l.kind === 'freight' && own(l) && publicListing(l))
  const rows = getQuoteRows(
    s.quotes.filter((q) => publicListing(item(q.listingId))),
    s.today,
  )
  const mine = rows.filter(own),
    near = rows.filter(expiry)
  const incomingCard = (l) => {
    const group = rows.filter((q) => q.listingId === l.id)
    const count = group.filter(liveQuote).length
    const warnings = group.filter(expiry).length
    const accepted = group.find((q) => q.status === 'accepted')
    const state = l.partnerPaused
      ? '已采纳 · 跟进暂停'
      : accepted
        ? '已采纳 · ' + shippingStatus(accepted)
        : l.status === 'closed'
          ? '已关闭'
          : count + ' 份有效'
    return `<article ${clickable(l)} class="quote-index freight-entry"><div>${route(l)}<p class="ellipsis">${esc(l.title)} · ${missing(l.scope)} · ${esc(l.cargo)}</p></div>
      <div><b>${state}</b><p class="${warnings ? 'fee-warning' : ''}">${l.partnerPaused ? '部分记录暂不可见' : warnings ? warnings + ' 份即将截止' : '共 ' + group.length + ' 份报价'}</p></div>
      <button class="btn light small">${accepted ? '运输跟进' : l.status === 'closed' ? '查看记录' : '查看比价'}</button></article>`
  }
  const sentCard = (q) => {
    const l = item(q.listingId)
    const stage = shippingStatus(q)
    return `<article ${clickable(l)} class="quote-index freight-entry">
      <div>${route(l)}<p class="ellipsis">${esc(l.title)} · ${missing(q.scope)}</p></div>
      <div><b>${money(q.amount, q.currency, true)}</b><p>${q.transitDays} 天 · ${liveQuote(q) ? esc(q.validUntil) + ' 截止' : q.etd ? esc(q.etd) + ' 起运' : '未注明起运日'}</p></div>
      <span class="pill ${expiry(q) ? 'fee-warning' : q.status}">${expiry(q) || status(q)}${stage ? `<span class="shipment-status">${stage}</span>` : ''}</span></article>`
  }
  const history = mine.filter((q) => !liveQuote(q) && q.status !== 'accepted')
  const current = mine.filter((q) => !history.includes(q))
  return `${near.length ? `<div class="freight-expiry">今天或明天截止的报价 · ${near.length} 份（北京时间）</div>` : ''}
    <h3 class="desk-sub">我发起的询价 · ${incoming.length}</h3>
    ${incoming.map(incomingCard).join('') || empty('还未发起询价', '', cta('freight'))}
    <h3 class="desk-sub">我提交的报价 · ${mine.length}</h3>
    ${current.map(sentCard).join('')}
    ${history.length ? `<details class="freight-history" ${!current.length ? 'open' : ''}><summary>历史报价 · ${history.length}</summary>${history.map(sentCard).join('')}</details>` : ''}
    ${!mine.length ? empty('还没有提交报价', '', '<a class="btn light" href="#freight">浏览物流询价</a>') : ''}`
}
