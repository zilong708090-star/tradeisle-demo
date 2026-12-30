import {
  s,
  ui,
  esc,
  icon,
  kinds,
  signs,
  createLabels,
  user,
  item,
  ago,
  avatar,
  active,
  empty,
  sectionHead,
  iconBtn,
  button,
  money,
  favorite,
  route,
  comments,
  own,
  cta,
  clickable,
  options,
  topics,
  categories,
  modes,
  publicListing,
  deadlinePassed,
  verified,
  deskTabs,
  deskMenu,
} from './core.js'
import { searchBar, product, photo, freightRow } from './home.js'
import { deskOffers, offersFor, validOffer } from './offers.js'
import { deskTickets, ticketTools } from './tickets.js'
import { deskQuotes } from './freight.js'

import { memberViews, mineFilters, reviewTag } from './member.js'
const subtitles = {
  supply: '浏览供应商的产品，与厂家直接洽谈价格和交期。',
  demand: '查看买家的采购计划，联系对方确认规格和预算。',
  freight: '发布货运需求，或为合适的航线提供报价。',
  post: '和外贸同行分享经验、讨论市场、解答问题。',
}
export function likeButton(l) {
  const liked = s.likes.includes(l.id)
  return button(
    'like',
    `${l.likeCount}`,
    'ThumbsUp',
    l.id,
    'mutebtn like' + (liked ? ' on' : ''),
    `aria-label="${liked ? '取消点赞' : '点赞'}" aria-pressed="${liked}"`,
  )
}
export function post(l) {
  const u = user(l.authorId)
  return `<article class="panel post-card" ${clickable(l)}>
 <div class="author"><button data-act="user" data-id="${u.id}" class="inline">${avatar(u, 32)}<b>${esc(u.name)}${verified(u, true)}</b></button><time>${ago(l.createdAt)}</time><span class="pill post">${esc(l.category)}</span></div>
 <h3>${esc(l.title)}</h3><p class="clamp">${esc(l.description)}</p>${l.image ? photo(l, 'post-thumb') : ''}
 <div class="actions">${likeButton(l)}<span class="inline">${icon('MessageCircle', 17)} ${comments(l).length}</span>${favorite(l)}</div></article>`
}
function demand(l) {
  const expired = deadlinePassed(l)
  const action = expired
    ? '已截止'
    : own(l)
      ? '查看报价'
      : offersFor(l).some((o) => own(o) && validOffer(o, l))
        ? '我的报价'
        : '我要报价'
  return `<article class="demand-card panel" ${clickable(l)}>
 <div class="inline"><span class="pill demand">${esc(l.category)}</span><span class="ellipsis">${icon('MapPin', 14)} ${esc(l.location || '目的地待定')}</span>${favorite(l)}</div>
 <h3 class="ellipsis">${esc(l.title)}</h3><p class="clamp">${esc(l.description)}</p>
 <div class="demand-data"><span class="ellipsis">需求量 <b>${esc(l.quantity)}</b></span><span class="ellipsis">目标单价 <b>${money(l.price, l.currency, true)}</b></span></div>
 <div class="offer-info"><span>${expired ? '已截止' : l.deadline ? l.deadline + ' 截止' : '持续采购'} · ${l.offerCount || 0} 份报价</span><span class="text-link">${action}${icon('ChevronRight', 15)}</span></div>
 <div class="author">${avatar(user(l.authorId), 26)}<span class="ellipsis">${esc(user(l.authorId).name)}${verified(user(l.authorId), true)}</span><time>${ago(l.createdAt)}</time></div></article>`
}
export function shortRow(l) {
  const u = user(l.authorId)
  return `<article class="short-row" ${clickable(l)}>
 ${photo(l, 'thumb')}<div class="short-title"><span class="pill ${l.kind}">${kinds[l.kind]}</span>${ui.page === 'desk' && ui.sub !== 'saved' ? reviewTag(l) : ''}${l.status === 'closed' ? '<span class="closed">已关闭</span>' : deadlinePassed(l) ? '<span class="closed">已截止</span>' : ''}
 <h3 class="ellipsis">${l.kind === 'freight' ? esc(l.origin) + ' → ' + esc(l.destination) + ' · ' : ''}${esc(l.title)}</h3>
 <p class="muted ellipsis">${esc(u.company)}　${ago(l.createdAt)}${l.kind === 'freight' ? `　${l.quoteCount} 份报价` : l.kind === 'demand' ? `　${l.offerCount || 0} 份报价` : ''}</p>
 ${own(l) && !publicListing(l) && l.moderationReason ? `<p class="member-feedback ellipsis">${esc(l.moderationReason)}</p>` : ''}</div>
 <div class="actions">${publicListing(l) ? favorite(l) : l.moderation === 'rejected' ? button('edit', '修改重提', 'Pencil', l.id, 'btn light small') : ''}<span>${icon('ChevronRight', 18)}</span></div></article>`
}
export function match(l, q) {
  const u = user(l.authorId)
  const haystack = [
    l.title,
    l.description,
    l.category,
    l.location,
    l.origin,
    l.destination,
    l.mode,
    l.cargo,
    u.name,
    u.company,
  ]
    .join(' ')
    .toLowerCase()
  return q
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((k) => {
      if (haystack.includes(k)) return true
      if (!/^[\u4e00-\u9fff]{3,12}$/.test(k)) return false
      return new RegExp([...k].join('.{0,3}'), 'u').test(haystack)
    })
}
export function catalog() {
  const page = ui.page,
    search = page === 'search',
    kind = search ? ui.scope : page
  const head = search
    ? `<div class="search-top"><h1>搜索结果</h1>${searchBar(ui.query, ui.scope)}</div>`
    : `<div class="page-head"><div><h1>${kinds[kind]}</h1><p>${subtitles[kind]}</p></div><div class="actions">${kind === 'freight' && s.me ? '<a class="btn" href="#desk/quotes">我的报价</a>' : kind === 'demand' && s.me ? '<a class="btn" href="#desk/offers">采购报价</a>' : ''}${cta(kind)}</div></div>`
  const available =
    !search && kind === 'demand' && ui.sort === '已截止需求'
      ? s.listings.filter((l) => publicListing(l) && l.status === 'open' && deadlinePassed(l))
      : active(search ? null : kind)
  const data = available.filter((l) => match(l, ui.query))
  const filters = search
    ? { all: '全部', ...kinds }
    : Object.fromEntries(
        ['全部', ...(kind === 'post' ? topics : kind === 'freight' ? modes : categories)].map((c) => [c, c]),
      )
  const sorts =
    kind === 'freight'
      ? ['最新发布', '最早备货', '报价最少']
      : kind === 'demand'
        ? ['最新发布', '最早截止', '报价最少', '已截止需求']
        : kind === 'post'
          ? ['最新发布', '最多点赞', '最多评论']
          : ['最新发布', '最早发布']
  const filtered = data.filter((l) =>
    search
      ? kind === 'all' || kind === l.kind
      : ui.filter === '全部' || l.category === ui.filter || l.mode === ui.filter,
  )
  if (ui.sort === '最早发布') filtered.reverse()
  if (ui.sort === '最早备货') filtered.sort((a, b) => a.readyDate.localeCompare(b.readyDate))
  if (ui.sort === '最早截止')
    filtered.sort((a, b) => (a.deadline || '9999-12-31').localeCompare(b.deadline || '9999-12-31'))
  if (ui.sort === '报价最少')
    filtered.sort((a, b) => (kind === 'demand' ? a.offerCount - b.offerCount : a.quoteCount - b.quoteCount))
  if (ui.sort === '最多点赞') filtered.sort((a, b) => b.likeCount - a.likeCount)
  if (ui.sort === '最多评论') filtered.sort((a, b) => comments(b).length - comments(a).length)
  const rows = filtered.slice(0, ui.pageSize)
  const nav = `<div class="panel filters"><div class="filter-group">${Object.entries(filters)
    .map(([k, v]) =>
      button(
        'filter',
        v + (search ? ` (${data.filter((l) => k === 'all' || l.kind === k).length})` : ''),
        '',
        k,
        'chip ' + ((search ? kind : ui.filter) === k ? 'chosen' : ''),
      ),
    )
    .join('')}</div>
 ${search ? '' : `<form data-form="local-search" class="local-search">${icon('Search', 17)}<input name="q" type="search" maxlength="100" aria-label="在本栏目搜索" placeholder="${kind === 'freight' ? '搜索起运地、目的地或货物' : '搜索关键词'}" value="${esc(ui.query)}"></form>`}</div>
 <div class="sort-line"><span>共 <b>${filtered.length}</b> 条${ui.query ? `与「${esc(ui.query)}」相关的` : ''}结果 ${ui.query || ui.filter !== '全部' ? button('reset', '清空筛选', '', '', 'text-link') : ''}</span>
 <label>${icon('SlidersHorizontal', 15)}<select id="sort" aria-label="排序">${options(sorts, ui.sort)}</select></label></div>`
  const list = rows.length
    ? `<div class="${{ all: 'panel block', supply: 'product-grid full', post: 'post-grid', demand: 'demand-grid', freight: 'panel block' }[kind]}">${rows.map({ all: shortRow, supply: product, post, demand, freight: freightRow }[kind]).join('')}</div>`
    : empty(
        '没有符合条件的内容',
        '尝试其他关键词，或发布你的信息。',
        button('reset', '查看全部', 'RotateCcw', '', 'btn'),
      )
  return `${head}${nav}${list}${filtered.length > rows.length ? button('more', '加载更多', 'ChevronDown', '', 'btn center-btn') : ''}`
}
export const statusName = (q) =>
  ({
    accepted: '已采纳',
    declined: '未被采纳',
    withdrawn: '已撤回',
    pending: q.expired ? '已过期' : item(q.listingId)?.status === 'closed' ? '询价已关闭' : '待确认',
  })[q.status]
function deskList(key) {
  if (key === 'tickets') return deskTickets()
  if (key === 'offers') return deskOffers()
  if (key === 'quotes') return deskQuotes()
  if (Object.hasOwn(memberViews, key)) return memberViews[key]()
  if (key === 'saved')
    return (
      s.favorites.map(item).filter(publicListing).map(shortRow).join('') ||
      empty('暂无收藏', '点击书签图标，方便下次查找。')
    )
  const list = s.listings.filter(own)
  if (!list.length) return empty('暂无发布', '发布产品或需求，让更多人看到。')
  const rows = list.filter((l) => ui.filter === '全部' || ui.filter === l.moderation)
  return (
    mineFilters(list) +
    (rows.map(shortRow).join('') ||
      empty('当前状态下没有发布', '', button('filter', '查看全部', '', '全部', 'btn light')))
  )
}
export function desk() {
  const u = s.me,
    key = Object.hasOwn(deskTabs, ui.sub) ? ui.sub : 'mine'
  return `<div class="workspace"><aside class="panel desk-side">
 ${avatar(u, 64)}<h2>${esc(u.name)}${verified(u, true)}</h2><p>${esc(u.company)}</p><p>${esc(u.role)} ${esc(u.location)}</p>${button('switch', '切换身份', 'Users', '', 'btn small')}
 <hr>${deskMenu(key)}</aside>
 <section class="panel block"><div class="sec-head"><h2>${deskTabs[key][0]}</h2>${key === 'mine' ? button('new', '发布信息', 'Plus', '', 'btn primary small') : key === 'tickets' ? ticketTools() : ''}</div>
 ${deskList(key)}</section></div>`
}
