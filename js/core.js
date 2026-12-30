import { decodeSnapshot } from './snapshot.js'
import { icons } from './icons.js'
export const $ = (s, el = document) => el.querySelector(s)
export const esc = (s = '') =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const icon = (name, size = 18, stroke = 1.85) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" class="ic i-${name}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" fill="none">${icons[name] || ''}</svg>`
export const kinds = { supply: '产品供应', demand: '采购需求', freight: '物流询价', post: '外贸社区' }
export const createLabels = { supply: '发布产品', demand: '发布采购', freight: '发布询价', post: '发布话题' }
export const signs = {
  home: 'Compass',
  supply: 'Package',
  demand: 'ClipboardList',
  freight: 'Ship',
  post: 'MessagesSquare',
}
export const deskTabs = {
  mine: ['我的发布', 'LayoutDashboard'],
  offers: ['采购报价', 'ReceiptText'],
  quotes: ['物流报价', 'Ship'],
  saved: ['我的收藏', 'Bookmark'],
  verify: ['企业认证', 'Building2'],
  reports: ['我的举报', 'FileSearch'],
  tickets: ['客服工单', 'Headset'],
  security: ['演示身份', 'Users'],
}
export function deskMenu(activeTab = '') {
  return Object.entries(deskTabs)
    .map(
      ([key, [label, sign]]) =>
        `<a class="pop-item${activeTab === key ? ' chosen' : ''}" href="#desk/${key}" ${activeTab === key ? 'aria-current="page"' : ''}>${icon(sign, 17)}${label}</a>`,
    )
    .join('')
}
export const adminLink = (cls) => `<a href="./admin/" class="${cls}">${icon('Settings', 16)}管理后台</a>`
export const categories = ['新能源', '家居日用', '数码电子', '纺织服饰', '机械设备', '户外运动', '其他']
export const topics = ['经验分享', '外贸问答', '市场观察', '避坑指南', '物流通关']
export const modes = ['海运整柜', '海运拼箱', '空运', '铁路', '国际快递', '陆运']
export const roles = ['外贸人', '供应商', '采购商', '货代']
export const currencies = ['USD', 'CNY', 'EUR']
export const s = {}
export const ui = {
  filter: '全部',
  sort: '最新发布',
  query: '',
  page: 'home',
  pageSize: 12,
  batch: 0,
  sub: '',
  scope: 'all',
}
export const user = (id) => s.users.find((u) => u.id === +id)
export const item = (id) => s.listings.find((l) => l.id === +id)
export const quote = (id) => s.quotes.find((q) => q.id === +id)
export const own = (l) => l?.authorId === s.me?.id
export const currentDemo = () => s.demoUsers.some((u) => u.id === s.me?.id)
export const unread = () => s.messages.filter((m) => m.recipientId === s.me?.id && !m.readAt).length
export const comments = (l) => s.comments.filter((c) => c.listingId === l.id)
export const publicListing = (l) =>
  l?.moderation === 'approved' && user(l.authorId)?.accountState === 'active'
export const deadlinePassed = (l) => Boolean(l?.kind === 'demand' && l.deadline && l.deadline < s.today)
export const active = (kind) =>
  s.listings.filter(
    (l) => publicListing(l) && l.status === 'open' && !deadlinePassed(l) && (!kind || l.kind === kind),
  )
export const verified = (u, compact = false) =>
  u?.verified && u.accountState === 'active'
    ? `<span class="enterprise-badge${compact ? ' compact' : ''}" title="企业已通过平台人工认证" aria-label="企业已认证">${icon('ShieldCheck', compact ? 16 : 15)}${compact ? '' : '企业已认证'}</span>`
    : ''
export const options = (opts, val) =>
  opts.map((x) => `<option ${val === x ? 'selected' : ''} value="${esc(x)}">${esc(x)}</option>`).join('')
export function ago(time) {
  const m = Math.floor((Date.now() - Date.parse(time)) / 60000)
  return m < 1
    ? '刚刚'
    : m < 60
      ? `${m} 分钟前`
      : m < 1440
        ? `${Math.floor(m / 60)} 小时前`
        : m < 10080
          ? `${Math.floor(m / 1440)} 天前`
          : datefmt(time)
}
export const datefmt = (time) => new Date(time).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })
export function avatar(u, size = 34) {
  if (!u) return ''
  return `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${size * 0.42}px">${u.avatar ? `<img src="${esc(demoImage(u.avatar))}" alt="">` : esc(Array.from(u.name)[0])}</span>`
}
export const money = (amount, currency, iso = false) =>
  amount
    ? `${iso ? currency + ' ' : { USD: '$', CNY: '¥', EUR: '€' }[currency] || ''}${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`
    : '面议'
export const route = (l) =>
  `<span class="route"><span class="ellipsis">${esc(l.origin)}</span>${icon('MoveRight', 20)}<span class="ellipsis">${esc(l.destination)}</span></span>`
export const empty = (title = '没有找到匹配的内容', desc = '', cta = '') =>
  `<div class="empty">${icon('Inbox', 36)}<strong>${esc(title)}</strong>${desc ? `<p>${esc(desc)}</p>` : ''}${cta}</div>`
export const button = (act, label, ico = '', id = '', cls = 'btn', extra = '') =>
  `<button type="button" class="${cls}" data-act="${act}" data-id="${esc(id)}" ${extra}>${ico ? icon(ico, 17) : ''}${esc(label)}</button>`
export const iconBtn = (act, label, ico, id = '', cls = 'iconbtn', extra = '', size = 18) =>
  `<button type="button" class="${cls}" data-act="${act}" data-id="${esc(id)}" title="${label}" aria-label="${label}" ${extra}>${icon(ico, size)}</button>`
export const favorite = (l, cls = '') => {
  const on = s.favorites.includes(l.id)
  return iconBtn(
    'favorite',
    on ? '取消收藏' : '收藏',
    'Bookmark',
    l.id,
    'iconbtn bookmark ' + cls + (on ? ' on' : ''),
    `aria-pressed="${on}"`,
  )
}
export const clickable = (l) => `tabindex="0" role="link" data-act="detail" data-id="${l.id}"`
export const sectionHead = (label, page, extra = '') =>
  `<div class="sec-head"><h2>${label}</h2><div class="tools">${extra}<a href="#${page}" class="more">查看全部 ${icon('ChevronRight', 15)}</a></div></div>`
export const cta = (kind, cls = 'btn primary') => button('compose', createLabels[kind], 'Plus', kind, cls)
export const logo = `<a href="#home" class="brand"><img src="./assets/mark.svg" alt="" width="40" height="40"><span>贸屿</span><b>TradeIsle</b></a>`
export async function api(
  path,
  data,
  method = data === undefined ? 'GET' : 'POST',
  stateVersion = '',
  signal,
) {
  const base = path === 'state' ? s.publicBase : null
  const res = await fetch('/api/' + path, {
    method,
    signal,
    headers:
      data === undefined
        ? {
            ...(path === 'state' ? { 'X-TradeIsle-Catalog': base?.token || 'init' } : {}),
            ...(stateVersion ? { 'X-TradeIsle-Version': stateVersion } : {}),
          }
        : { 'Content-Type': 'application/json', 'X-TradeIsle-Account': String(s.me?.id || 0) },
    body: data === undefined ? undefined : JSON.stringify(data),
  })
  let payload
  try {
    payload = await res.json()
  } catch {
    throw Error('服务连接异常，请检查本地服务')
  }
  if (!res.ok) throw Object.assign(Error(payload.error || '操作失败'), { status: res.status })
  // Keep a version with its snapshot. Ignored or stale polls must not advance the active version.
  if (path === 'state' && !payload.unchanged) {
    payload = decodeSnapshot(payload, base, res.headers.get('X-TradeIsle-Catalog'))
    payload.stateVersion = res.headers.get('X-TradeIsle-Version') || ''
  }
  return payload
}

export function serviceLinks() {
  const { supportEmail, termsUrl, privacyUrl } = s.settings
  const parts = []
  if (supportEmail) parts.push('<span>客服邮箱　' + esc(supportEmail) + '</span>')
  for (const [url, title] of [
    [termsUrl, '服务条款'],
    [privacyUrl, '隐私说明'],
  ]) {
    if (url?.startsWith('https://'))
      parts.push('<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + title + '</a>')
  }
  return parts.length ? '<div class="wide site-help">' + parts.join('') + '</div>' : ''
}

export function demoImage(value) {
  const url = String(window.tradeIsleImage?.(value) || value || '')
  if (/^(?:data:image\/(?:jpeg|png|webp);base64,|blob:)/i.test(url)) return url
  const key = url.replace(/^(?:\.\.\/|\.\/|\/)/, '')
  if (!/^(?:assets|uploads)\/[\w.-]+$/.test(key)) return ''
  return (document.documentElement.hasAttribute('data-operations') ? '../' : './') + key
}
