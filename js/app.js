import { demoImage } from './core.js'
import {
  $,
  esc,
  icon,
  s,
  ui,
  kinds,
  createLabels,
  user,
  item,
  quote,
  ago,
  avatar,
  unread,
  api,
  button,
  empty,
} from './core.js'
import { header, mobile, footer, home, searchBar } from './home.js'
import { catalog, desk } from './catalog.js'
import { renderMessages, clearMessageDrafts } from './messages.js'
import {
  dialog,
  compose,
  choices,
  quoteForm,
  switcher,
  readPicture,
  help,
} from './forms.js'
import { profileCard, confirmation, detail } from './detail.js'

import { offerForm, confirmOffer, getOffer } from './offers.js'
import { reportForm, verificationForm, appealForm } from './member.js'
import { syncTicketOwner, findTicket, ticketPage, newTicket, closePrompt, forgetDraft } from './tickets.js'
import { startPolling } from './polling.js'
import { activities, downloadQuotes } from './activity.js'

const main = $('#main'),
  modal = $('#modal'),
  toastBox = $('#toast')
let toastTimer,
  busy = false,
  version = 0,
  currentDetail = 0,
  returnFocus,
  polling,
  refreshing = 0,
  readVersion = 0
const pendingReads = new Set()
function toast(message, error = false) {
  const box = modal.open ? $('#dialog-toast') : toastBox
  clearTimeout(toastTimer)
  toastBox.className = ''
  toastBox.replaceChildren()
  box.innerHTML = icon(error ? 'Info' : 'CircleCheck', 18) + esc(message)
  box.className = 'toast visible' + (error ? ' error' : '')
  toastTimer = setTimeout(() => {
    box.className = ''
    box.replaceChildren()
  }, 3000)
}
function notify(err) {
  if (err.status === 401 && s.me) {
    Object.assign(s, {
      me: null,
      stateVersion: '',
      favorites: [],
      likes: [],
      notifications: [],
      alerts: [],
      offers: [],
      freightLinks: [],
      shipments: [],
      myAppeals: [],
      myTickets: [],
      messages: [],
      quotes: [],
      myReports: [],
      myVerifications: [],
      listings: s.listings
        .filter((l) => l.moderation === 'approved')
        .map(({ moderationReason, partnerPaused, ...l }) => l),
    })
    render()
    show(switcher())
  }
  if (err.status === 412) {
    close()
    refresh()
      .then(() => render(true))
      .catch(() => {})
  }
  toast(
    err.message === 'Failed to fetch'
      ? '暂时连不上平台，请检查网络后重试'
      : err.message || '操作失败，请重试',
    true,
  )
}
async function refresh() {
  polling?.interrupt()
  const rev = ++version
  refreshing++
  try {
    const data = await api('state')
    if (rev === version) Object.assign(s, data)
  } finally {
    refreshing--
  }
}
function menus(target) {
  const visible = target && !target.hidden
  document.querySelectorAll('.pop').forEach((el) => {
    el.hidden = true
    el.previousElementSibling.setAttribute('aria-expanded', 'false')
  })
  if (target && !visible) {
    target.hidden = false
    target.previousElementSibling.setAttribute('aria-expanded', 'true')
  }
}
function close() {
  currentDetail = 0
  if (modal.open) {
    modal.close()
    modal.innerHTML = ''
    returnFocus?.focus({ preventScroll: true })
  }
  if (location.hash.startsWith('#listing/')) history.replaceState(null, '', '#home')
}
function show(content, id = 0, keep = false) {
  const top = keep ? $('.dialog-content', modal)?.scrollTop || 0 : 0
  currentDetail = id
  toastBox.className = ''
  toastBox.replaceChildren()
  if (!modal.open) returnFocus = document.activeElement
  modal.innerHTML = content + '<div id="dialog-toast" role="status"></div>'
  if (!modal.open) modal.showModal()
  $('.dialog-content', modal).scrollTop = top
}
function view(id, keep = false) {
  const l = item(id)
  if (!l) {
    close()
    toast('这条发布已删除或暂不可见', true)
    return
  }
  show(detail(l), +id, keep)
}
function needLogin() {
  if (s.me) return false
  show(switcher())
  return true
}
function go(hash) {
  if (location.hash === '#' + hash) {
    close()
    navigate()
  } else location.hash = hash
}
function numeric(x) {
  return /^\d+$/.test(x) ? Number(x) : 0
}
function navigate() {
  if (modal.open) {
    modal.close()
    modal.innerHTML = ''
    currentDetail = 0
  }
  const [key, sub, part] = location.hash.slice(1).split('/')
  const page = ['home', 'desk', 'messages', 'search', ...Object.keys(kinds)].includes(key) ? key : 'home'
  let query = ''
  if (page === 'search')
    try {
      query = decodeURIComponent(part || '').slice(0, 100)
    } catch {}
  Object.assign(ui, {
    page,
    sub: sub || '',
    link: numeric(part),
    scope: Object.hasOwn(kinds, sub) ? sub : 'all',
    filter: '全部',
    sort: '最新发布',
    query,
    pageSize: 12,
  })
  render(true)
  window.scrollTo(0, 0)
  if (key === 'listing' && numeric(sub)) view(sub)
}
function drawHead() {
  $('#head').innerHTML = header()
  $('#mobnav').innerHTML = mobile()
}
async function markRead() {
  const peer = numeric($('#chat-log')?.dataset.peer)
  const owner = s.me?.id
  const key = owner + '/' + peer
  if (!peer || !owner || document.hidden || pendingReads.has(key) || modal.open) return
  const pending = s.messages.filter((m) => m.senderId === peer && m.recipientId === s.me.id && !m.readAt)
  if (!pending.length) return
  pendingReads.add(key)
  try {
    await api('read', { senderId: peer })
    if (owner !== s.me?.id) return
    readVersion++
    pending.forEach((m) => (m.readAt = new Date().toISOString()))
    if (peer !== numeric($('#chat-log')?.dataset.peer) || document.querySelector('.pop:not([hidden])')) return
    drawHead()
    const count = $('.msg-sidebar-head > span')
    if (!unread()) count?.remove()
    else if (count) count.textContent = unread() + ' 条未读'
    $('.msg-link[aria-current="page"] .msg-badge')?.remove()
  } catch {
  } finally {
    pendingReads.delete(key)
  }
}
let readingTicket = false
async function readTicketAlerts() {
  if (!ticketPage() || !ui.link || !s.me || modal.open || document.hidden || readingTicket) return
  const owner = s.me.id,
    id = ui.link
  if (!findTicket(id)) return
  const updates = s.alerts.filter((a) => a.tab === 'tickets' && a.ticketId === id && !a.readAt)
  if (!updates.length) return
  readingTicket = true
  try {
    for (const a of updates) {
      if (!ticketPage() || ui.link !== id || owner !== s.me?.id || document.hidden) break
      await api('notifications/read', { alertId: a.id })
      if (owner !== s.me?.id) return
      readVersion++
      a.readAt = new Date().toISOString()
    }
    if (owner === s.me?.id && !document.querySelector('.pop:not([hidden])')) drawHead()
  } catch {
    // An interrupted read is retried on the next poll.
  } finally {
    readingTicket = false
  }
}

function render(reset = false, passive = false) {
  syncTicketOwner()
  clearMessageDrafts(s.me?.id)
  const p = ui.page,
    privatePage = ['desk', 'messages'].includes(p)
  document.title =
    { home: '首页', desk: '个人中心', search: '全站搜索', messages: '站内消息', ...kinds }[p] +
    ' · 贸屿 TradeIsle'
  drawHead()
  $('#foot').innerHTML = p === 'messages' ? '' : footer()
  document.body.dataset.page = p
  if (privatePage && !s.me) {
    main.innerHTML = empty(
      '请选择体验身份',
      '选择身份后即可管理发布、报价和私信。',
      button('switch', '切换体验账号', 'LogIn', '', 'btn primary'),
    )
    return
  }
  if (p === 'messages') {
    const old = $('#chat-log'),
      peer = numeric(ui.sub) || (!reset && numeric(old?.dataset.peer)) || 0
    const distance = old ? old.scrollHeight - old.scrollTop - old.clientHeight : 0
    const draft = passive && $('.msg-compose textarea')
    const field = document.activeElement
    const restore =
      !reset && field.matches('.msg-compose textarea,#msg-search')
        ? [
            field.id ? '#msg-search' : '.msg-compose textarea',
            field.selectionStart,
            field.selectionEnd,
            field.selectionDirection,
          ]
        : null
    main.innerHTML = renderMessages(s, peer, ui.link, { esc, icon, avatar, ago })
    // A reply sent in a different tab must not discard this tab's draft.
    const editor = draft && $('.msg-compose textarea')
    if (editor && draft.dataset.draft === editor.dataset.draft && draft.value !== editor.value) {
      editor.value = draft.value
      editor.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const log = $('#chat-log')
    if (log) log.scrollTop = !reset && distance > 100 ? old.scrollTop : log.scrollHeight
    if (restore && $(restore[0])) {
      $(restore[0]).focus({ preventScroll: true })
      $(restore[0]).setSelectionRange(restore[1], restore[2], restore[3])
    }
    markRead()
  } else if (ticketPage()) {
    const old = !reset && $('[data-form=ticket-reply] textarea')
    const focused = old && document.activeElement === old
    const history = !reset && $('.ticket-history')
    const reading = history && history.scrollHeight - history.scrollTop - history.clientHeight > 48
    main.innerHTML = desk()
    const log = $('.ticket-history')
    if (log) log.scrollTop = reading ? history.scrollTop : log.scrollHeight
    const fresh = $('[data-form=ticket-reply] textarea')
    if (old && fresh && old.form?.dataset.id === fresh.form.dataset.id && old.value === fresh.value) {
      if (focused) {
        fresh.focus({ preventScroll: true })
        fresh.setSelectionRange(old.selectionStart, old.selectionEnd, old.selectionDirection)
      }
      fresh.scrollTop = old.scrollTop
    }
    readTicketAlerts()
  } else main.innerHTML = p === 'home' ? home() : p === 'desk' ? desk() : catalog()
}
async function mutate(path, data = {}, method = 'POST') {
  const result = await api(path, data, method)
  await refresh()
  render()
  return result
}
async function changeSession(path, data) {
  await mutate(path, data)
  close()
  if (ui.page === 'messages') go('home')
  else render(true)
  toast('已切换 · ' + s.me.name)
}
async function updateTicket(id, revision, action, body) {
  const owner = s.me.id
  try {
    await api('tickets/' + id, { revision: +revision, action, body })
  } catch (e) {
    if (e.status === 409) {
      await refresh()
      close()
      render()
      if (e.message.startsWith('工单已更新')) throw Error('工单已更新，请核对最新进度后再操作。')
    }
    throw e
  }
  forgetDraft('reply-' + id)
  await refresh()
  close()
  render()
  if (owner === s.me?.id) {
    const log = $('.ticket-history')
    if (log) log.scrollTop = log.scrollHeight
    toast(action === 'close' ? '工单已关闭' : '已发送，客服回复后会通知你')
  }
}

async function handle(el) {
  const { act, id } = el.dataset
  const l = item(id)
  if (
    [
      'compose',
      'to-freight',
      'edit',
      'bid',
      'rebid',
      'offer',
      'reoffer',
      'accept-offer',
      'withdraw-offer',
      'appeal',
      'ticket-new',
      'ticket-close',
      'do-ticket-close',
      'like',
      'favorite',
      'accept',
      'withdraw',
      'status',
      'delete',
      'new',
      'report',
      'verification',
    ].includes(act) &&
    needLogin()
  )
    return
  switch (act) {
    case 'close':
      return close()
    case 'zoom': {
      const image = document.createElement('img')
      image.src = demoImage(l.image)
      image.alt = l.title
      image.className = 'large-img'
      image.dataset.act = 'detail'
      image.dataset.id = l.id
      return show(
        dialog(
          '查看图片',
          image.outerHTML,
          'large',
          button('detail', '返回', 'ChevronLeft', l.id, 'btn small'),
        ),
      )
    }
    case 'menu':
      return menus($('#' + id))
    case 'announcement':
      return show(dialog('平台公告', `<p class="prose">${esc(s.settings.announcement)}</p>`))
    case 'dismissAnnouncement':
      ui.dismissedAnnouncement = s.settings.announcement
      $('.announcement')?.remove()
      break
    case 'ticket-new':
      return show(newTicket(l))
    case 'ticket-close':
      return show(closePrompt(findTicket(id)))
    case 'do-ticket-close':
      return updateTicket(id, el.dataset.revision, 'close')
    case 'appeal':
      return show(appealForm(l))
    case 'report':
      return show(reportForm(l))
    case 'verification':
      return show(verificationForm())
    case 'help':
      return show(help())
    case 'download':
      downloadQuotes(l)
      break
    case 'activity':
      await refresh()
      render()
      show(activities())
      break
    case 'readAll':
      await mutate('notifications/read', {})
      show(activities())
      break
    case 'workflow': {
      const alert = s.alerts.find((v) => v.id === +id)
      if (!alert) throw Error('提醒已失效')
      if (!alert.readAt) await mutate('notifications/read', { alertId: alert.id })
      if (alert.tab === 'tickets') go('desk/tickets' + (alert.ticketId ? '/' + alert.ticketId : ''))
      else if (
        alert.listingId &&
        item(alert.listingId) &&
        (!['offers', 'quotes'].includes(alert.tab) || item(alert.listingId).moderation === 'approved')
      )
        view(alert.listingId)
      else go('desk/' + alert.tab)
      break
    }
    case 'notice': {
      const a = s.notifications.find((a) => a.id === +id)
      if (!a) throw Error('提醒已失效')
      if (!a.readAt) await mutate('notifications/read', { id: a.id })
      view(a.listingId)
      break
    }
    case 'new':
      return show(choices())
    case 'switch':
      if (s.demo) return show(switcher())
      break
    case 'demo':
      return changeSession('demo', { userId: +id })
    case 'user':
      return show(profileCard(user(id)))
    case 'batch':
      ui.batch++
      render()
      break
    case 'more':
      ui.pageSize += 12
      render()
      break
    case 'search':
      show(dialog('全站搜索', searchBar()))
      $('.searchbar input', modal).focus()
      break
    case 'filter':
      if (ui.page === 'search') go('search/' + id + '/' + encodeURIComponent(ui.query))
      else {
        ui.filter = id
        ui.pageSize = 12
        render()
      }
      break
    case 'reset':
      if (ui.page === 'search') go('search/all/')
      else {
        ui.query = ''
        ui.filter = '全部'
        ui.pageSize = 12
        render()
      }
      break
    case 'detail':
      view(id)
      break
    case 'refresh':
      await refresh()
      render()
      view(id, true)
      toast('已更新报价')
      break
    case 'share': {
      const url = location.origin + location.pathname + '#listing/' + id
      try {
        await navigator.clipboard.writeText(url)
        toast('已复制链接，演示改动仅在此浏览器可见')
      } catch {
        show(
          dialog(
            '复制发布链接',
            `<label class="field"><span>可手动复制下方地址</span><input readonly value="${esc(url)}"></label>`,
            'narrow',
            button('detail', '返回', 'ChevronLeft', id, 'btn small'),
          ),
        )
        $('input', modal).select()
      }
      break
    }
    case 'favorite':
    case 'like': {
      const top = currentDetail
      const unsent = $('[data-form=comment] textarea', modal)?.value
      const { active } = await mutate('listings/' + id + '/' + act)
      if (top) {
        view(top, true)
        const field = $('[data-form=comment] textarea', modal)
        if (field && unsent) field.value = unsent
      } else if (modal.open && $('.business', modal)) show(profileCard(user(l.authorId)))
      if (act === 'favorite') toast(active ? '已加入我的收藏' : '已取消收藏')
      break
    }
    case 'locate-offer': {
      const card = $('[data-offer="' + numeric(id) + '"]', modal)
      card?.focus({ preventScroll: true })
      card?.scrollIntoView({ block: 'center' })
      break
    }
    case 'offer':
      return show(offerForm(l))
    case 'reoffer': {
      const offer = getOffer(id)
      return show(offerForm(item(offer.listingId), offer))
    }
    case 'accept-offer':
    case 'withdraw-offer':
      return show(confirmOffer(getOffer(id), act === 'accept-offer'))
    case 'do-accept-offer':
    case 'do-withdraw-offer': {
      const selected = getOffer(id)
      if (!selected) throw Error('这份报价已不可用，请刷新。')
      const accept = act === 'do-accept-offer'
      await mutate(
        'offers/' + id + (accept ? '/accept' : '/withdraw'),
        accept ? { listingRevision: selected.listingRevision } : {},
      )
      view(selected.listingId)
      toast(accept ? '已选定意向供应商，需求已关闭' : '已撤回报价')
      break
    }
    case 'rebid':
      show(quoteForm(item(quote(id).listingId), quote(id)))
      break
    case 'bid':
      show(quoteForm(l))
      break
    case 'to-freight': {
      if (
        !l ||
        l.authorId !== s.me.id ||
        l.kind !== 'demand' ||
        !s.offers.some((o) => o.listingId === l.id && o.status === 'accepted')
      )
        throw Error('请先选定一份有效的供货报价')
      return show(
        compose('freight', { purchaseId: l.id, title: l.title, cargo: l.quantity, destination: l.location }),
      )
    }
    case 'compose':
      show(compose(id))
      break
    case 'edit':
      show(compose(l.kind, l))
      break
    case 'removePic':
      $('#img-preview').hidden = true
      $('#img-preview img').removeAttribute('src')
      $('#image-file').value = ''
      $('input[name=image]', modal).value = ''
      break
    case 'status':
      await mutate('listings/' + id, { status: l.status === 'open' ? 'closed' : 'open' }, 'PATCH')
      view(id)
      toast(l.status === 'open' ? '发布已关闭' : '发布已重新开放')
      break
    case 'delete':
    case 'accept':
    case 'withdraw':
      show(confirmation(act, +id))
      break
    case 'do-delete':
      await mutate('listings/' + id, { editRevision: l.revision }, 'DELETE')
      close()
      toast('已删除发布')
      break
    case 'do-accept':
    case 'do-withdraw': {
      const listing = quote(id).listingId
      await mutate('quotes/' + id + '/' + act.slice(3))
      view(listing)
      toast(act === 'do-accept' ? '已采纳报价，询价已关闭' : '已撤回报价')
      break
    }
  }
}
async function submit(form) {
  const { form: action, id } = form.dataset
  const data = Object.fromEntries(new FormData(form))
  switch (action) {
    case 'search':
      close()
      go('search/' + data.scope + '/' + encodeURIComponent(data.q.trim()))
      break
    case 'local-search':
      ui.query = data.q.trim()
      ui.pageSize = 12
      render()
      break
    case 'ticket': {
      if (needLogin()) return
      const owner = s.me.id
      const result = await api('tickets', { ...data, listingId: +data.listingId || null })
      forgetDraft(form.dataset.draft)
      await refresh()
      close()
      render()
      if (s.me?.id === owner) {
        go('desk/tickets/' + result.id)
        toast('已提交客服工单 #' + result.id)
      }
      break
    }
    case 'ticket-reply':
      if (needLogin()) return
      form.elements.body.readOnly = true
      try {
        await updateTicket(id, data.revision, 'reply', data.body)
      } finally {
        form.elements.body.readOnly = false
      }
      break
    case 'shipping':
      await mutate('shipping', data)
      view(+data.listingId, true)
      toast('运输记录已更新')
      break
    case 'appeals':
      await mutate('appeals', data)
      view(data.listingId)
      toast('申诉已提交')
      break
    case 'reports': {
      await mutate('reports', data)
      close()
      go('desk/reports')
      toast('举报已提交，等待平台处理')
      break
    }
    case 'verifications':
      await mutate('verifications', data)
      close()
      toast('申请已提交，可在运营后台审核')
      break
    case 'listing': {
      if (data.image?.startsWith('data:')) data.image = (await api('upload', { data: data.image })).url
      const result = await mutate(id ? 'listings/' + id : 'listings', data, id ? 'PATCH' : 'POST')
      const pending = item(result.id)?.moderation === 'pending'
      if (pending && ui.page === 'desk' && ui.sub === 'mine' && ui.filter !== '全部') {
        ui.filter = 'pending'
        render()
      }
      view(result.id)
      toast(
        pending
          ? '已提交审核，可在「我的发布」查看进度'
          : id
            ? '修改已保存'
            : '发布成功，可在「我的发布」中管理',
      )
      break
    }
    case 'comment':
      if (needLogin()) return
      await mutate('listings/' + id + '/comments', data)
      view(id, true)
      $('#replies').scrollIntoView({ block: 'nearest' })
      toast('评论已发布')
      break
    case 'offer':
      await mutate('listings/' + id + '/offers', { ...data, listingRevision: Number(data.listingRevision) })
      view(id)
      toast('供应报价已提交，可在「采购报价」中跟进')
      break
    case 'quote':
      await mutate('listings/' + id + '/quotes', data)
      view(id)
      toast('报价已提交')
      break
    case 'message':
      await mutate('messages', data)
      if ($('#chat-log')) $('#chat-log').scrollTop = $('#chat-log').scrollHeight
      $('.msg-compose textarea')?.focus({ preventScroll: true })
      break
  }
}
async function guarded(fn, el) {
  if (busy) return
  busy = true
  if (el) el.disabled = true
  try {
    await fn()
  } catch (e) {
    notify(e)
  } finally {
    busy = false
    if (el) el.disabled = false
  }
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'),
    a = e.target.closest('a[href^="#"]')
  if (el?.dataset.act !== 'menu') menus()
  if (a) {
    if (modal.open) close()
    if (location.hash === a.hash) {
      e.preventDefault()
      navigate()
    }
    return
  }
  if (e.target === modal) {
    close()
    return
  }
  if (el) guarded(() => handle(el), el.tagName === 'BUTTON' && el.dataset.act !== 'menu' ? el : null)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') menus()
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=link][tabindex]')) {
    e.preventDefault()
    e.target.click()
  }
})
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  close()
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  if (e.target.dataset.form) guarded(() => submit(e.target), e.submitter)
})
document.addEventListener('change', async (e) => {
  if (e.target.id === 'sort') {
    ui.sort = e.target.value
    render()
  }
  if (e.target.id === 'image-file' && e.target.files.length) {
    const field = e.target,
      submit = field.form.querySelector('[type=submit]')
    submit.disabled = true
    try {
      const src = await readPicture(field.files[0])
      if (field.isConnected) {
        $('#img-preview img').src = src
        $('#img-preview').hidden = false
        $('input[name=image]', modal).value = src
      }
    } catch (err) {
      notify(err)
    } finally {
      submit.disabled = false
    }
  }
})
document.addEventListener('search', (e) => {
  if (e.target.closest('.local-search') && !e.target.value && ui.query) {
    ui.query = ''
    render()
  }
})
let composingReply = false
document.addEventListener('compositionstart', (e) => {
  if (e.target.matches('textarea,input')) composingReply = true
})
document.addEventListener('compositionend', () => {
  composingReply = false
})
document.addEventListener('focusout', () => {
  composingReply = false
})
async function poll(signal) {
  // A menu may defer a redraw, but must never prevent a session change
  // in another tab from clearing private data on this screen.
  if (busy || refreshing || document.hidden || !s.users) return false
  const rev = version,
    reads = readVersion,
    requestedVersion = s.stateVersion
  const data = await api('state', undefined, 'GET', requestedVersion, signal)
  if (
    signal.aborted ||
    document.hidden ||
    busy ||
    refreshing ||
    rev !== version ||
    reads !== readVersion ||
    requestedVersion !== s.stateVersion
  )
    return false
  if (data.unchanged) {
    markRead()
    readTicketAlerts()
    return
  }
  const sessionChanged = data.me?.id !== s.me?.id
  const changed =
    JSON.stringify(s.messages) !== JSON.stringify(data.messages) ||
    JSON.stringify(s.notifications) !== JSON.stringify(data.notifications) ||
    JSON.stringify(s.alerts) !== JSON.stringify(data.alerts)
  const ticketsChanged = JSON.stringify(s.myTickets) !== JSON.stringify(data.myTickets)
  const memberChanged =
    JSON.stringify([s.settings, s.me, s.myReports, s.myVerifications, s.myAppeals]) !==
    JSON.stringify([data.settings, data.me, data.myReports, data.myVerifications, data.myAppeals])
  const chatChanged =
    ui.page === 'messages' &&
    (changed ||
      JSON.stringify(s.users) !== JSON.stringify(data.users) ||
      JSON.stringify(s.listings) !== JSON.stringify(data.listings))
  const refreshContent =
    !modal.open &&
    !document.activeElement.matches('input,textarea,select') &&
    ui.page !== 'messages' &&
    JSON.stringify([
      s.today,
      s.listings,
      s.quotes,
      s.offers,
      s.shipments,
      s.freightLinks,
      s.likes,
      s.favorites,
      s.users,
      s.comments,
    ]) !==
      JSON.stringify([
        data.today,
        data.listings,
        data.quotes,
        data.offers,
        data.shipments,
        data.freightLinks,
        data.likes,
        data.favorites,
        data.users,
        data.comments,
      ])
  if (sessionChanged) {
    close()
    Object.assign(s, data)
    render(true)
    if (!s.me) toast('当前身份已失效，请重新选择账号或联系平台。', true)
    return
  }
  // Identity and company changes can arrive without a new listing revision.
  if (modal.open && $('.demo-list', modal)) {
    if (JSON.stringify(s.demoUsers) !== JSON.stringify(data.demoUsers)) {
      Object.assign(s, data)
      render()
      show(switcher(), 0, true)
    }
    return
  }
  const profileId = Number($('.business', modal)?.dataset.profileId)
  if (modal.open && profileId) {
    const profileState = (state) =>
      JSON.stringify([
        state.users.find((u) => u.id === profileId),
        state.listings.filter((l) => l.authorId === profileId),
        state.today,
      ])
    if (profileState(s) !== profileState(data)) {
      Object.assign(s, data)
      render()
      show(profileCard(user(profileId)), 0, true)
    }
    return
  }
  const publishing = $('[data-form=listing]', modal)
  if (modal.open && publishing) {
    // Tighten an open form in place. Never weaken the review promised when
    // editing began, even if settings change again before submission.
    if (data.settings.preReview && !publishing.elements.requireReview) {
      const tail = $('.form-tail', publishing)
      tail.insertAdjacentHTML(
        'beforebegin',
        '<input type="hidden" name="requireReview" value="yes">' +
          '<p class="wide callout" role="status">平台已恢复先审后发，已保留填写内容。通过审核后才会公开。</p>',
      )
      if (publishing.elements.kind.value !== 'freight')
        $('small', tail).textContent = '可在「我的发布」查看审核进度。'
      $('[type=submit]', tail).innerHTML = icon(publishing.dataset.id ? 'Check' : 'Send', 17) + '提交审核'
    }
    if (s.settings.preReview !== data.settings.preReview) {
      Object.assign(s, data)
      render()
    }
    return
  }
  if (composingReply) return
  if (modal.open && currentDetail) {
    const id = currentDetail
    const next = data.listings.find((l) => l.id === id)
    const previous = item(id)
    const relevant = (data, key) => JSON.stringify((data[key] || []).filter((r) => r.listingId === id))
    const quotesKey = next?.kind === 'demand' ? 'offers' : next?.kind === 'freight' ? 'quotes' : null
    const people = new Set(
      Array.from(modal.querySelectorAll('[data-act=user]'), (link) => Number(link.dataset.id)),
    )
    const visiblePeople = (state) => JSON.stringify(state.users.filter((u) => people.has(u.id)))
    const listingChanged =
      !next ||
      visiblePeople(s) !== visiblePeople(data) ||
      (quotesKey &&
        (s.today !== data.today ||
          relevant(s, quotesKey) !== relevant(data, quotesKey) ||
          next.offerCount !== previous?.offerCount ||
          next.quoteCount !== previous?.quoteCount)) ||
      (next.kind === 'freight' && relevant(s, 'shipments') !== relevant(data, 'shipments')) ||
      (next.kind === 'demand' && JSON.stringify(s.freightLinks) !== JSON.stringify(data.freightLinks)) ||
      (next.moderation === 'hidden' && relevant(s, 'myAppeals') !== relevant(data, 'myAppeals')) ||
      next.moderation !== previous?.moderation ||
      next.revision !== previous?.revision ||
      next.status !== previous?.status
    const repliesChanged = next?.kind === 'post' && relevant(s, 'comments') !== relevant(data, 'comments')
    if (!listingChanged && !repliesChanged) return
    Object.assign(s, data)
    render()
    if (!listingChanged && $('#replies', modal)) {
      // Keep the live editor intact, including IME composition, selection and scroll.
      const updated = document.createElement('template')
      updated.innerHTML = detail(next)
      for (const selector of ['.discussion h3', '#replies']) {
        $(selector, modal).replaceWith($(selector, updated.content))
      }
    } else {
      const selector = '[data-form=comment] textarea, [data-form=shipping] textarea'
      const draft = $(selector, modal)
      const focused = draft === document.activeElement
      const stage = draft?.form?.elements.stage?.value
      view(id, true)
      const editor = $(selector, modal)
      if (draft && editor && stage === editor.form.elements.stage?.value) {
        editor.value = draft.value
        if (focused) editor.focus({ preventScroll: true })
        editor.setSelectionRange(draft.selectionStart, draft.selectionEnd, draft.selectionDirection)
        editor.scrollTop = draft.scrollTop
      }
    }
    return
  }
  // Replacing a pressed button before pointerup cancels its click. The active
  // action refreshes state on success; otherwise the next poll retries the read.
  if (modal.open || document.querySelector('.pop:not([hidden]), .msg-compose button:active')) return
  const replyFocused = ticketPage() && document.activeElement.matches('[data-form=ticket-reply] textarea')
  if (!replyFocused && ui.page !== 'messages' && document.activeElement.matches('input,textarea,select'))
    return
  Object.assign(s, data)
  if (refreshContent || memberChanged || chatChanged || (ticketPage() && (ticketsChanged || changed)))
    render(false, true)
  else if (changed) drawHead()
  markRead()
}
async function bootstrap() {
  await refresh()
  if (s.demo && !s.me && s.demoUsers.length && s.firstVisit) {
    await api('demo', { userId: s.demoUsers[0].id })
    await refresh()
  }
  navigate()
  addEventListener('hashchange', navigate)
  matchMedia('(max-width:760px)').addEventListener('change', () => {
    if (ui.page === 'messages') render(true)
  })
  polling = startPolling({ localOnly: true, every: 5000, run: poll })
}
bootstrap().catch((e) => {
  main.innerHTML = empty('无法载入平台', e.message, '<a href="./" class="btn primary">刷新重试</a>')
  console.error(e)
})

window.addEventListener('tradeisle-demo-update', () => polling?.wake())
const banner = document.querySelector('.demo-ribbon')
if (banner && typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--demo-height', banner.offsetHeight + 'px')
  }).observe(banner)
}
document.addEventListener('click', event => {
  if (event.target.closest('[data-pages-reset]')) window.resetTradeIsleDemo()
})
