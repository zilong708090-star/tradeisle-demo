import {
  s,
  ui,
  esc,
  icon,
  kinds,
  signs,
  user,
  item,
  quote,
  ago,
  avatar,
  empty,
  button,
  iconBtn,
  route,
  money,
  favorite,
  comments,
  own,
  active,
  verified,
  publicListing,
  deadlinePassed,
} from './core.js'
import { photo, modeIcon } from './home.js'
import { shortRow, statusName, likeButton } from './catalog.js'
import { getQuoteRows } from './compare.js'
import { dialog } from './forms.js'
import { quoteList, freightTerms, quoteSummary } from './freight.js'
import { offersFor, validOffer, offerList, offerCTA } from './offers.js'
import { reviewHint, reportLink } from './member.js'

function person(u, time = '') {
  return `<button class="user-line" data-act="user" data-id="${u.id}">${avatar(u, 40)}<span><b>${esc(u.name)}${verified(u, true)}</b><small>${esc(u.company)}${time ? ' · ' + ago(time) : ''}</small></span>${icon('ChevronRight', 15)}</button>`
}
function chat(u, l, label = '联系对方', cls = 'btn primary') {
  return `<a class="${cls}" href="#messages/${u.id}${l ? '/' + l.id : ''}">${icon('MessageCircle', 17)}${esc(label)}</a>`
}
export function profileCard(u) {
  if (!u || u.accountState === 'suspended')
    return dialog('商务名片', empty('该用户已停用', '暂时无法查看名片或发送私信。'), 'narrow')
  const entries = active().filter((l) => l.authorId === u.id)
  return dialog(
    '商务名片',
    `<div class="business" data-profile-id="${u.id}">${avatar(u, 62)}<div><h2>${esc(u.name)}${verified(u)}</h2><p>${esc(u.company)} · ${esc(u.role)} ${esc(u.location)}</p></div>
 ${s.me?.id === u.id ? button('switch', '切换身份', 'Users') : chat(u, null, '发私信')}</div>
 ${u.bio ? `<p class="prose">${esc(u.bio)}</p>` : ''}<hr><h3>公开发布 · ${entries.length}</h3>${entries.map(shortRow).join('') || empty('该用户暂无公开发布')}`,
  )
}
export function confirmation(act, id) {
  const q = quote(id),
    l = act === 'delete' ? item(id) : item(q.listingId),
    isAccept = act === 'accept'
  const label = act === 'delete' ? '删除发布' : isAccept ? '采纳报价' : '撤回报价'
  const note =
    act === 'delete'
      ? '删除后无法恢复，相关评论和收藏也会被移除。'
      : isAccept
        ? '采纳后会关闭这条询价，其他待处理报价会自动变为未采纳。此操作无法撤销，也不会自动订舱或付款。'
        : '撤回后，询价方将无法采纳这份报价。询价期间可以重新提交。'
  return dialog(
    '确认' + label + '？',
    `<div class="summary">${act === 'delete' ? `<h3>${esc(l.title)}</h3>` : `${route(l)}<p>${esc(user(q.authorId).company)}</p><strong>${money(q.amount, q.currency, true)} · ${q.transitDays} 天</strong><p>有效至 ${q.validUntil}</p>`}</div>${isAccept ? quoteSummary(q) : ''}<p class="prose">${note}</p><div class="actions end">${button('detail', '取消', '', l.id)}${button('do-' + act, '确认' + label, '', id, isAccept ? 'btn primary' : 'btn danger')}</div>`,
    'narrow',
  )
}
function discussion(l) {
  const replies = comments(l)
  return `<section class="discussion"><div class="sec-head"><h3>讨论 · ${replies.length}</h3>${likeButton(l)}</div>
 ${l.status === 'open' ? `<form data-form="comment" data-id="${l.id}"><textarea maxlength="2000" name="body" required placeholder="分享你的看法…" aria-label="评论内容" rows="2"></textarea><button class="btn primary small" type="submit">发表评论</button></form>` : ''}
 <div id="replies">${
   replies
     .slice()
     .reverse()
     .map(
       (r) =>
         `<article>${person(user(r.authorId), r.createdAt)}<p class="prose">${esc(r.body)}</p></article>`,
     )
     .join('') || '<p class="muted">还没有评论，来参与讨论吧。</p>'
 }</div></section>`
}
export function detail(l) {
  const u = user(l.authorId),
    mine = own(l),
    freight = l.kind === 'freight',
    demand = l.kind === 'demand',
    post = l.kind === 'post',
    supply = l.kind === 'supply',
    open = l.status === 'open'
  const rows = getQuoteRows(
    s.quotes.filter((q) => q.listingId === l.id),
    s.today,
  )
  const offers = demand ? offersFor(l) : []
  const locked = l.partnerPaused || [...rows, ...offers].some((q) => q.status === 'accepted')
  const live = rows.some((q) => q.selectable) || (!deadlinePassed(l) && offers.some((o) => validOffer(o, l)))
  const approved = publicListing(l)
  const myActions =
    l.moderation === 'hidden'
      ? ''
      : `<div class="actions owner-actions">
 ${!locked && !live ? button('edit', l.moderation === 'rejected' ? '修改并重提' : '编辑', 'Pencil', l.id, 'btn small') : ''}
 ${!locked && approved ? button('status', open ? '关闭发布' : '重新开放', open ? 'EyeOff' : 'Eye', l.id, 'btn small') : ''}
 ${!locked && !rows.length && !offers.length ? iconBtn('delete', '删除发布', 'Trash2', l.id) : ''}
 </div>`
  const tools = !approved
    ? ''
    : `<div class="detail-tools">${favorite(l)}${iconBtn('share', '复制链接', 'Link2', l.id)}</div>`
  const headline = `<div class="tags"><span class="pill ${l.kind}">${esc(l.category || l.mode)}</span>${!open ? `<span class="closed">${locked ? (demand ? '已选定意向' : '已采纳报价') : '已关闭'}</span>` : ''}${tools}</div>`
  let body
  if (freight)
    body = `${headline}<h1>${route(l)}</h1><div class="facts"><div>货物名称<b>${esc(l.title)}</b></div><div>货量<b>${esc(l.cargo)}</b></div><div>备货日期<b>${l.readyDate}</b></div></div>`
  else if (post) body = `${headline}<h1>${esc(l.title)}</h1>`
  else
    body = `<div class="item-top">${l.image ? `<button class="img-zoom" data-act="zoom" data-id="${l.id}" aria-label="查看大图">${photo(l, 'detail-img')}</button>` : ''}<div>${headline}<h1>${esc(l.title)}</h1><div class="big-price">${supply ? '' : '目标单价 '}${money(l.price, l.currency, true)}${l.unit && l.price ? `<small> / ${esc(l.unit)}</small>` : ''}</div>
 <p>${supply ? '最小起订量' : '采购数量'}　<b>${esc(l.quantity)}</b></p>${l.location ? `<p>${supply ? '发货地' : '目的地'}　<b>${esc(l.location)}</b></p>` : ''}</div></div>`
  if (freight) body += freightTerms(l)
  if (demand)
    body += `<div class="offer-deadline">${icon('CalendarDays', 16)} ${deadlinePassed(l) ? '需求已截止' : l.deadline ? '报价截止 ' + l.deadline + '（北京时间）' : '未设置报价截止日'} · ${locked ? '报价已选定' : open ? (l.offerCount || 0) + ' 份有效报价' : '已关闭'}</div>`
  if (mine && l.partnerPaused) {
    body += `<p class="callout partner-paused" role="status">${
      freight
        ? '已采纳货代的账号暂不可用，运输跟进暂停。采纳结果保留，报价与运输记录将在账号恢复后重新显示。请通过承运方核实实际进度。'
        : '已选定供应商的账号暂不可用，采购跟进暂停。选定结果保留，该供应商报价将在账号恢复后重新显示。'
    } 如需协助，请联系平台客服。</p>`
  }
  if (mine && demand && locked && approved && !l.partnerPaused) {
    const freightIds = (s.freightLinks || []).filter((x) => x.purchaseId === l.id).map((x) => x.freightId)
    body += `<div class="callout handoff"><b>已选定供货意向</b><p>核对交货时间和包装，再向货代询价。</p><div class="actions">${freightIds.map((id) => button('detail', '询价 #' + id, 'Ship', id, 'btn small')).join('')}${button('to-freight', freightIds.length ? '另发分批询价' : '发起物流询价', 'Truck', l.id, 'btn small primary')}</div></div>`
  }
  if (mine && freight) {
    const link = (s.freightLinks || []).find((x) => x.freightId === l.id)
    if (link)
      body += `<p class="freight-term">仅自己可见　${button('detail', '关联采购 #' + link.purchaseId, 'ClipboardList', link.purchaseId, 'text-link')}</p>`
  }
  const contact = mine
    ? myActions
    : `<div class="actions">${chat(u, l, post ? '私信' : freight ? '联系货主' : supply ? '联系供应商' : '联系采购商', freight || post || demand ? 'btn small' : 'btn primary')}${demand && approved ? offerCTA(l) : ''}${freight && open && !live ? button('bid', '提交报价', 'FileText', l.id, 'btn primary small') : ''}</div>`
  return dialog(
    kinds[l.kind],
    `<section class="detail">${reviewHint(l)}${body}
 <div class="contact">${person(u, l.createdAt)}${contact}</div>
 ${post ? '' : '<h3>详细说明</h3>'}<p class="prose">${esc(l.description)}</p>
 ${post && l.image ? photo(l, 'post-pic') : ''}
 ${reportLink(l)}
 ${!approved ? '' : demand ? offerList(l, person) : freight ? (mine || rows.length ? quoteList(l, rows) : `<p class="callout">${l.quoteCount} 份有效报价 · 报价内容仅询价方与各自报价方可见。</p>`) : post ? discussion(l) : ''}
 </section>`,
    freight || demand ? 'large' : '',
  )
}
