import {
  s,
  user,
  item,
  own,
  esc,
  ago,
  icon,
  button,
  iconBtn,
  empty,
  options,
  currencies,
  publicListing,
  deadlinePassed,
  money,
  clickable,
  cta,
} from './core.js'
import { dialog, input, textarea, submit } from './forms.js'

export const offersFor = (l) => (s.offers || []).filter((o) => o.listingId === l.id)
export const getOffer = (id) => (s.offers || []).find((o) => o.id === +id)
const opening = (l) => publicListing(l) && l.status === 'open' && !deadlinePassed(l)
export const validOffer = (o, l) =>
  o.status === 'pending' && o.validUntil >= s.today && o.listingRevision === l.revision
const canChoose = (o, l) => opening(l) && validOffer(o, l)
const rate = (o) => money(o.price, o.currency, true) + ' / ' + esc(o.unit)
const contact = (u, l, label) =>
  `<a class="btn small" href="#messages/${u.id}/${l.id}">${icon('MessageCircle', 16)}${label}</a>`

function offerStatus(o, l) {
  if (o.status === 'accepted') return '已选定意向'
  if (o.status === 'declined') return '未被选定'
  if (o.status === 'withdrawn') return '已撤回'
  if (o.listingRevision !== l.revision) return '原需求已更新'
  if (o.validUntil < s.today) return '报价已过期'
  if (l.status === 'closed') return '需求已关闭'
  if (deadlinePassed(l)) return '需求已截止'
  return '待选定'
}

function statusTag(o, l) {
  const cls = o.status === 'accepted' ? 'accepted' : canChoose(o, l) ? 'pending' : 'withdrawn'
  return `<span class="pill ${cls}">${offerStatus(o, l)}</span>`
}

export function offerCTA(l) {
  if (own(l) || !opening(l)) return ''
  const personal = offersFor(l).filter(own)
  if (personal.some((o) => validOffer(o, l))) return ''
  return personal.length
    ? button('reoffer', '重新报价', 'RotateCcw', personal[0].id, 'btn primary small')
    : button('offer', '提交报价', 'FileText', l.id, 'btn primary small')
}

export function offerForm(l, previous = {}) {
  if (!opening(l)) throw Error('采购需求已关闭或截止，请刷新后查看。')
  const valid = previous.validUntil >= s.today ? previous.validUntil : ''
  return dialog(
    previous.id ? '重新报价' : '提交采购报价',
    `
    <div class="summary offer-brief"><b>${esc(l.title)}</b><p>采购 ${esc(l.quantity)} · ${esc(l.location || '目的地待确认')}${l.deadline ? ' · ' + l.deadline + ' 截止' : ''}</p>
      ${previous.listingRevision && previous.listingRevision !== l.revision ? '<p>采购方已更新需求，请按最新要求核实所有报价条件。</p>' : ''}</div>
    <form class="form-grid" data-form="offer" data-id="${l.id}">
      <input type="hidden" name="listingRevision" value="${l.revision}">
      ${input('price', '供应单价', previous.price, '请输入单价', 'type="number" min="0.0001" step="0.0001" max="99999999999.9999"')}
      <label class="field"><span>币种<i> *</i></span><select required name="currency">${options(currencies, previous.currency || l.currency)}</select></label>
      ${input('unit', '计价单位', previous.unit || l.unit, '例如 件、箱、套', 'maxlength="32"')}
      ${input('quantity', '供货量 / 最小起订量', previous.quantity || l.quantity, '例如 500 台', 'maxlength="100"')}
      ${input('leadDays', '交期（天）', previous.leadDays, '例如 15', 'type="number" step="1" min="1" max="999"')}
      ${input('validUntil', '报价有效至', valid, '', `type="date" min="${s.today}" max="9999-12-31"`)}
      ${input('incoterm', '贸易条款与地点', previous.incoterm, '例如 FOB 深圳盐田港', 'maxlength="64"', true, 'wide')}
      ${textarea('note', '补充说明', previous.note, '可填写型号、包装、付款方式、交期起算条件和不含费用。', 1200, 3, false)}
      <div class="form-tail wide"><small>仅采购方和你能查看报价明细。日期按北京时间计算，含截止日。</small>${submit('提交报价', 'Send')}</div>
    </form>`,
    '',
    iconBtn('detail', '返回', 'ChevronLeft', l.id),
  )
}

export function confirmOffer(o, accept) {
  const l = item(o.listingId)
  const company = user(accept ? o.authorId : l.authorId).company
  if (accept && !canChoose(o, l)) throw Error('报价已失效，请刷新后重新比价。')
  const warning = accept
    ? '选定后将关闭需求，其他待选报价将不再接受。此操作无法撤销。请另行确认合同、付款与交货。'
    : '撤回后采购方无法选择这份报价。需求开放且未截止时可以重新报价。'
  return dialog(
    accept ? '选定意向供应商？' : '撤回采购报价？',
    `<div class="summary offer-brief">
      <h3>${esc(l.title)}</h3><p>${accept ? '供应商' : '采购方'}　${esc(company)}</p><strong>${rate(o)} · ${esc(o.incoterm)}</strong>
      <p>供货量 ${esc(o.quantity)} · 交期 ${o.leadDays} 天</p><p>报价有效至 ${o.validUntil}</p>
    </div><p class="prose">${warning}</p><div class="actions end">${button('detail', '取消', '', l.id)}
    ${accept ? button('do-accept-offer', '确认选定', 'Check', o.id, 'btn primary') : button('do-withdraw-offer', '确认撤回', '', o.id, 'btn danger')}</div>`,
    'narrow',
  )
}

// Never rank prices with different units, volumes, currencies or delivery terms.
function compareOffers(l, rows) {
  const normalize = (text) => text.trim().replace(/\s+/g, ' ').toLowerCase()
  const key = (o) =>
    JSON.stringify([o.currency, normalize(o.unit), normalize(o.quantity), normalize(o.incoterm)])
  const groups = new Map()
  let fastest = Infinity,
    count = 0
  for (const o of rows) {
    if (!canChoose(o, l)) continue
    count++
    const g = groups.get(key(o)) || { n: 0, min: Infinity }
    g.n++
    g.min = Math.min(g.min, o.price)
    groups.set(key(o), g)
    fastest = Math.min(fastest, o.leadDays)
  }
  const result = rows.map((o) => {
    const g = groups.get(key(o)),
      eligible = canChoose(o, l)
    return {
      ...o,
      eligible,
      lowest: eligible && g.n > 1 && g.min === o.price,
      fastest: eligible && count > 1 && o.leadDays === fastest,
    }
  })
  return result.sort(
    (a, b) =>
      Number(b.status === 'accepted') - Number(a.status === 'accepted') ||
      Number(b.eligible) - Number(a.eligible),
  )
}

function comparison(rows) {
  if (rows.length < 2) return ''
  return `<div class="offer-summary">
    <div><span>供应商 / 条款</span><span>单价 / 供货量</span><span>交期</span></div>
    ${rows
      .map(
        (o) => `<button type="button" data-act="locate-offer" data-id="${o.id}">
      <span class="ellipsis">${esc(user(o.authorId).company)}<small>${esc(o.incoterm)}</small></span>
      <span class="ellipsis ${o.lowest ? 'best' : ''}">${rate(o)}<small>${esc(o.quantity)}</small></span>
      <span class="${o.fastest ? 'best' : ''}">${o.leadDays} 天</span>${icon('ChevronRight', 15)}</button>`,
      )
      .join('')}
  </div>`
}

export function offerList(l, person) {
  const buyer = own(l)
  const rows = compareOffers(l, offersFor(l))
  const active = rows.filter((o) => o.eligible)
  const explanation =
    buyer && active.length > 1
      ? '仅在币种、计价单位、供货量和贸易条款相同的有效报价中标出最低单价。交期按天数比较，请核实起算条件。'
      : '报价明细仅采购方和对应报价人可见。选定意向后，双方需另行签约。'
  if (!buyer && !rows.length) return `<p class="callout">${explanation}</p>`
  const heading = buyer ? '供应商报价' : '我的报价'
  const content = rows
    .map((o) => {
      const d = user(buyer ? o.authorId : l.authorId)
      const select =
        buyer && o.eligible ? button('accept-offer', '选定意向', 'Handshake', o.id, 'btn primary small') : ''
      const withdraw =
        !buyer && o.status === 'pending'
          ? button('withdraw-offer', '撤回报价', 'RotateCcw', o.id, 'btn small')
          : ''
      return `<article class="bid offer-card ${o.status}" data-offer="${o.id}" tabindex="-1">
      <div class="bid-title">${person(user(o.authorId), o.createdAt)}${statusTag(o, l)}</div>
      <div class="offer-values">
        <div><small>供应单价</small><b>${rate(o)}</b>${o.lowest ? '<em>同条件最低</em>' : ''}</div>
        <div><small>交期</small><b>${o.leadDays} 天</b>${o.fastest ? '<em>最短</em>' : ''}</div>
        <div><small>报价有效至</small><b>${o.validUntil}</b>${o.eligible && o.validUntil === s.today ? '<em>今日到期</em>' : ''}</div>
      </div>
      <div class="offer-terms"><span>供货量 / 起订量　<b>${esc(o.quantity)}</b></span><span>贸易条款　<b>${esc(o.incoterm)}</b></span></div>
      ${o.note ? `<p class="prose">${esc(o.note)}</p>` : ''}
      <div class="actions end">${contact(d, l, buyer ? '联系供应商' : '联系采购方')}${select}${withdraw}</div>
    </article>`
    })
    .join('')
  return `<section class="quotes offer-section">
      <div class="sec-head"><h3>${heading} · ${rows.length}</h3>${button('refresh', '刷新', 'RefreshCw', l.id, 'mutebtn')}</div>
      <p class="callout">${explanation}</p>
      ${buyer ? comparison(active) : ''}
      ${content || (buyer && !l.partnerPaused ? empty('暂未收到报价', '供应商提交后可在这里比价。') : '')}
    </section>`
}

export function deskOffers() {
  const rows = (s.offers || []).filter((o) => publicListing(item(o.listingId)))
  const incoming = s.listings.filter((l) => l.kind === 'demand' && own(l) && publicListing(l))
  const mine = rows.filter(own)
  const buyerRows = incoming
    .map((l) => {
      const offers = rows.filter((o) => o.listingId === l.id)
      const selected = offers.find((o) => o.status === 'accepted')
      const status = l.partnerPaused
        ? '已选定 · 跟进暂停'
        : selected
          ? '已选定意向'
          : l.status === 'closed'
            ? '已关闭'
            : deadlinePassed(l)
              ? '已截止'
              : offers.filter((o) => canChoose(o, l)).length + ' 份待选'
      return `<article ${clickable(l)} class="quote-index offer-index">
      <div><h3 class="ellipsis">${esc(l.title)}</h3><p class="ellipsis">${selected ? esc(user(selected.authorId).company) : esc(l.quantity) + (l.deadline ? ' · ' + l.deadline + ' 截止' : '')}</p></div>
      <div><b>${status}</b><p>${l.partnerPaused ? '部分记录暂不可见' : '共 ' + offers.length + ' 份报价'}</p></div>
      <button class="btn light small">${l.partnerPaused ? '查看详情' : selected ? '查看意向' : '查看报价'}</button></article>`
    })
    .join('')
  const sellerRows = mine
    .map((o) => {
      const l = item(o.listingId)
      return `<article ${clickable(l)} class="quote-index offer-index">
      <div><h3 class="ellipsis">${esc(l.title)}</h3><p class="ellipsis">${esc(user(l.authorId).company)} · ${ago(o.createdAt)}</p></div>
      <div><b>${rate(o)}</b><p>${o.validUntil} 到期</p></div>${statusTag(o, l)}</article>`
    })
    .join('')
  return `<h3 class="desk-sub">我发布的采购需求 · ${incoming.length}</h3>${buyerRows || empty('暂无公开采购需求', '', cta('demand'))}
    <h3 class="desk-sub">我提交的供应报价 · ${mine.length}</h3>${sellerRows || empty('还没有提交报价', '', '<a class="btn light" href="#demand">浏览采购需求</a>')}`
}
