import { demoImage } from './core.js'
import {
  s,
  ui,
  esc,
  icon,
  kinds,
  signs,
  createLabels,
  user,
  ago,
  unread,
  avatar,
  active,
  empty,
  sectionHead,
  iconBtn,
  logo,
  currentDemo,
  verified,
  deskMenu,
  adminLink,
  clickable,
  cta,
  button,
  money,
  favorite,
  route,
  comments,
  own,
} from './core.js'

import { announcement } from './member.js'

const navigation = { home: '首页', ...kinds }
const actionCopy = {
  supply: '展示产品，寻找买家',
  demand: '发布需求，匹配供应',
  freight: '一键询价，多家比价',
  post: '交流经验，结识同行',
}
export function header() {
  const n = unread(),
    hasNews = [...(s.notifications || []), ...(s.alerts || [])].some((a) => !a.readAt)
  const links = Object.entries(navigation)
    .map(([key, name]) => `<a href="#${key}" ${ui.page === key ? 'aria-current="page"' : ''}>${name}</a>`)
    .join('')
  return `<div class="wrap bar">${logo}<nav>${links}</nav><div class="head-actions">
 ${ui.page !== 'home' ? iconBtn('search', '全站搜索', 'Search', '', 'iconbtn desk-only', '', 21) : ''}
 ${s.me ? `<button type="button" class="alerts-trigger ${hasNews ? 'fresh' : ''}" aria-label="业务提醒" title="业务提醒" data-act="activity">${icon('Bell', 21)}</button>` : ''}
 <a class="inbox-link"  href="#messages" title="站内消息" aria-label="站内消息${n ? '，' + n + ' 条未读' : ''}">${icon('MessageCircleMore', 23)}${n ? `<i>${n > 99 ? '99+' : n}</i>` : ''}</a>
 <div class="pop-host"><button type="button" data-act="menu" data-id="publish" aria-label="发布信息" class="btn primary publish" aria-haspopup="true" aria-expanded="false">${icon('Plus', 19, 2.25)}<span>发布信息</span></button>
 <div class="pop" id="publish" hidden>${Object.keys(kinds)
   .map((k) => button('compose', createLabels[k], signs[k], k, 'pop-item'))
   .join('')}</div></div>
 ${
   s.me
     ? `<div class="pop-host"><button class="profile" data-act="menu" data-id="account" aria-haspopup="true" aria-label="个人菜单" aria-expanded="false">${avatar(s.me, 36)}${icon('ChevronDown', 15)}</button>
 <div class="pop account" id="account" hidden><div class="profile-label"><strong>${esc(s.me.name)}${verified(s.me, true)}</strong>${currentDemo() ? '<span class="pill">体验账号</span>' : ''}<span>${esc(s.me.company)}</span></div>
 ${deskMenu()}
 ${button('switch', '切换体验账号', 'ArrowLeftRight', '', 'pop-item')}<hr>${adminLink('pop-item')}</div></div>`
     : button('switch', '选择身份', '', '', 'login-link')
 }
 </div></div>`
}
export function mobile() {
  return Object.entries(navigation)
    .map(
      ([key, name]) =>
        `<a href="#${key}" ${ui.page === key ? 'aria-current="page"' : ''}>${icon(signs[key], 21)}${name}</a>`,
    )
    .join('')
}
export function footer() {
  return `<div>${logo}<span>外贸协作平台</span></div><div>${s.demo ? button('switch', '切换体验账号', 'Info', '', 'mutebtn') : ''}${s.settings.announcement ? button('announcement', '平台公告', 'Megaphone', '', 'mutebtn') : ''}${button('help', '使用指南', 'CircleHelp', '', 'mutebtn')}${adminLink('mutebtn')}</div>`
}
export function searchBar(query = '', scope = 'all') {
  return `<form data-form="search" class="searchbar">
 <div class="scope"><select name="scope" aria-label="搜索类型">${Object.entries({
   all: '全部',
   supply: '产品',
   demand: '采购',
   freight: '物流',
   post: '社区',
 })
   .map(([k, v]) => `<option value="${k}" ${scope === k ? 'selected' : ''}>${v}</option>`)
   .join('')}</select>${icon('ChevronDown', 15)}</div>
 <input type="search" name="q" aria-label="搜索关键词" value="${esc(query)}" placeholder="${innerWidth < 620 ? '搜索产品、采购、物流' : '搜索产品、需求、航线或话题'}" maxlength="100" autocomplete="off">
 <button class="btn primary" aria-label="搜索">${icon('Search', 19, 2.3)}<span>搜索</span></button></form>`
}
function hero() {
  return `<section class="hero">
 <div class="hero-txt">
 <h1>连接全球<span>，</span><span>发现外贸商机</span></h1>
 ${searchBar()}
 <div class="popular"><span>热门搜索</span>${['储能电源', '帆布', '海运整柜', '光伏组件'].map((x) => `<a href="#search/all/${encodeURIComponent(x)}">${x}</a>`).join('')}</div>
 </div></section>`
}
function ribbon() {
  return `<section class="ribbon panel">${Object.keys(kinds)
    .map(
      (k) =>
        `<button data-act="compose" data-id="${k}"><img src="./assets/${k}.svg" alt="" width="52" height="52"><span><strong>${k === 'freight' ? '找货代' : createLabels[k]}</strong><small>${actionCopy[k]}</small></span>${icon('ChevronRight', 17)}</button>`,
    )
    .join('')}</section>`
}
export const photo = (l, cls = '') =>
  l.image
    ? `<img class="${cls}" src="${esc(demoImage(l.image))}" loading="lazy" alt="${esc(l.title)}">`
    : `<div class="no-img ${cls}">${icon(signs[l.kind], 38)}${esc(l.category || l.mode)}</div>`
export function product(l) {
  return `<article class="product panel" ${clickable(l)}><div class="cover">${photo(l)}${favorite(l, 'float-fav')}</div>
 <div class="product-text"><h3 class="ellipsis">${esc(l.title)}</h3><div class="price-line"><span class="price">${money(l.price, l.currency)}${l.price && l.unit ? `<small> / ${esc(l.unit)}</small>` : ''}</span><span class="muted ellipsis">${esc(l.quantity)}起订</span></div>
 <div class="vendor"><span class="ellipsis">${verified(user(l.authorId), true) || icon('Store', 14)} ${esc(user(l.authorId).company)}</span><span class="ellipsis">${esc(l.location)}</span></div></div></article>`
}
const flag = {
  阿联酋: '🇦🇪',
  德国: '🇩🇪',
  加拿大: '🇨🇦',
  马来西亚: '🇲🇾',
  尼日利亚: '🇳🇬',
  西班牙: '🇪🇸',
  新加坡: '🇸🇬',
  澳大利亚: '🇦🇺',
  美国: '🇺🇸',
  英国: '🇬🇧',
  中国: '🇨🇳',
  日本: '🇯🇵',
}
export function demandRow(l) {
  return `<article ${clickable(l)} class="d-row"><div><span class="pill demand">${esc(l.category)}</span><time>${l.deadline && l.deadline <= s.today ? (l.deadline === s.today ? '今天截止' : '已截止') : l.offerCount ? l.offerCount + ' 份报价' : ago(l.createdAt)}</time></div>
 <h3 class="ellipsis">${esc(l.title)}</h3><div class="d-foot"><span>${flag[l.location] || icon('MapPin', 14)} ${esc(l.location || '目的地待定')}</span><span class="ellipsis">需求量 <b>${esc(l.quantity)}</b></span></div></article>`
}
export const modeIcon = (mode) =>
  ({ 铁路: 'TrainFront', 空运: 'Plane', 国际快递: 'Package', 陆运: 'Truck' })[mode] || 'Ship'
export function freightRow(l) {
  const mine = own(l)
  return `<article class="freight-row" ${clickable(l)}><div class="mode">${icon(modeIcon(l.mode), 22)}</div>
 <div>${route(l)}<p class="muted ellipsis">${esc(l.title)} · ${esc(l.cargo)}</p></div>
 <div><b>${esc(l.mode)}</b><p class="muted">${esc(l.readyDate)} 备货</p></div>
 <div class="muted">${l.quoteCount} 份报价</div><button class="btn light small" data-act="detail" data-id="${l.id}">${mine ? '查看报价' : s.quotes.some((q) => q.listingId === l.id && q.status === 'pending' && q.validUntil >= s.today) ? '我的报价' : '我要报价'}</button></article>`
}
function postRow(l) {
  const u = user(l.authorId)
  return `<article ${clickable(l)} class="post-row"><h3>${esc(l.title)}</h3><div>${avatar(u, 21)}<span class="ellipsis">${esc(u.name)}</span><span>${icon('MessageCircle', 14)} ${comments(l).length}</span></div></article>`
}
export function home() {
  const supply = active('supply'),
    visible = innerWidth <= 1010 ? 4 : 6
  const start = (ui.batch * visible) % Math.max(1, supply.length)
  const group = (kind, title, rows, view, cls = '') =>
    `<section class="panel block ${cls}">${sectionHead(title, kind)}${rows.map(view).join('') || empty('暂无' + kinds[kind], '', cta(kind, 'btn light small'))}</section>`
  return `${hero()}${announcement()}${ribbon()}<div class="home-grid">
 <section class="showcase">
 ${sectionHead('精选产品', 'supply', supply.length > visible ? button('batch', '换一批', 'RefreshCw', '', 'mutebtn refresh') : '')}
 <div class="product-grid">${[...supply.slice(start), ...supply.slice(0, start)].slice(0, 6).map(product).join('') || empty('暂无产品供应', '', cta('supply'))}</div>
 </section>
 ${group('demand', '最新采购<span class="pulse"></span>', active('demand').slice(0, 5), demandRow, 'needs')}
 ${group('freight', '物流询价', active('freight').slice(0, 5), freightRow, 'home-freight')}
 ${group(
   'post',
   '社区热议',
   active('post')
     .sort((a, b) => b.likeCount - a.likeCount)
     .slice(0, 4),
   postRow,
   'home-post',
 )}
 </div>`
}
