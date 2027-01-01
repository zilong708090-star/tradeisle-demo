import { demoImage } from '../js/core.js'
import { startPolling, checkedWrite } from '../js/polling.js'
import { briefView, exportBrief } from './brief.js'
import { esc as e, icon as i, $ } from '../js/core.js'
import { login, shell, access, nav, filters, btn } from './views.js'
import { frame, entry, help, confirmAction } from './dialogs.js'
import { trendChart } from './trend.js'
import { desiredSettings, previewSettings } from './launch.js'
import { adjustTicket } from './tickets.js'
const root = $('#root'),
  dialog = $('#dialog'),
  s = { extra: {}, session: {}, result: {}, page: 'dashboard', number: 1, status: '', kind: '', q: '' }
let briefReport,
  row,
  to,
  sequence = 0,
  foreground,
  polling,
  locked = false,
  configDraft,
  toastTimer
function notify(message, error = false) {
  const box = dialog.open ? $('#notice') : $('#status')
  if (!box) return
  clearTimeout(toastTimer)
  const previous = $('#status')
  if (previous !== box) {
    previous.className = ''
    previous.replaceChildren()
  }
  box.className = 'toast ' + (error ? 'err' : '')
  box.innerHTML = i(error ? 'CircleAlert' : 'CircleCheck', 18) + e(message)
  toastTimer = setTimeout(() => {
    box.className = ''
    box.replaceChildren()
  }, 3500)
}
function close() {
  briefReport = null
  dialog.close()
  dialog.innerHTML = ''
  row = to = configDraft = null
}
function show(html) {
  dialog.innerHTML = html
  if (!dialog.open) dialog.showModal()
  $('.modal-body', dialog).scrollTop = 0
}
async function request(path, data, signal) {
  const session = s.session
  const headers = { 'Content-Type': 'application/json' }
  if (s.session.csrf) headers['X-Ops-CSRF'] = s.session.csrf
  const res = await fetch('/api/admin/' + path, {
    method: data ? 'POST' : 'GET',
    body: data ? JSON.stringify(data) : undefined,
    headers,
    cache: 'no-store',
    signal,
  })
  const result = await res.json()
  // A canceled passive response must never log a newer session out.
  signal?.throwIfAborted()
  if (s.session !== session) throw new DOMException('会话已切换', 'AbortError')
  if (!res.ok) {
    if (
      (res.status === 401 || (res.status === 403 && result.error?.includes('会话已变化'))) &&
      s.session.me &&
      s.session.csrf === headers['X-Ops-CSRF']
    ) {
      close()
      ++sequence
      s.result = {}
      s.session = { demo: s.session.demo, initialized: true }
      clearFilters()
      document.body.classList.remove('menu')
      document.title = '贸屿运营后台'
      root.innerHTML = login(s.session)
    }
    throw Object.assign(Error(result.error || '请求失败'), { status: res.status })
  }
  return result
}
function error(err) {
  if (err.name === 'AbortError') return
  notify(err.message === 'Failed to fetch' ? '暂时连接失败，请检查网络后再试' : err.message, true)
}
function clearFilters() {
  s.extra = {}
  s.q = ''
  s.kind = ''
  s.number = 1
  s.status = ''
}
let editing = false
function protectedView() {
  return (
    dialog.open ||
    locked ||
    editing ||
    !!$('.mark-batch:checked') ||
    !!document.activeElement?.closest('main input, main textarea, main select') ||
    !!window.getSelection()?.toString()
  )
}
function syncLabel(msg, state = '') {
  const el = $('#sync')
  if (el) {
    el.textContent = msg
    el.dataset.state = state
  }
}
document.addEventListener('input', (event) => {
  if (event.target.closest('main form, .audit-query') && event.target.id !== 'kind') editing = true
})
async function load(scroll = false, passive = false, signal) {
  let controller
  if (!passive) {
    polling?.interrupt()
    foreground?.abort()
    controller = foreground = new AbortController()
    signal = controller.signal
  }
  const seq = ++sequence
  const { page, status, kind, q, number } = s
  let result
  try {
    result = await request('query', { page, status, kind, q, number, ...s.extra, passive }, signal)
  } catch (err) {
    if (seq !== sequence || controller?.signal.aborted) return false
    throw err
  } finally {
    if (controller && foreground === controller) foreground = undefined
  }
  if (seq !== sequence || signal.aborted || (passive && document.hidden)) return false
  if (passive && protectedView()) {
    syncLabel('有新数据', 'new')
    return
  }
  const range = $('#range')?.value
  const side = $('nav')?.scrollTop,
    tab = $('.tabs')?.scrollLeft
  editing = false
  s.result = result
  s.number = result.number || 1
  document.title = nav[page][0] + ' · 贸屿运营后台'
  root.innerHTML = shell(s)
  if ($('#select-all')) updateBatch()
  if (range === '7' && $('#range')) {
    $('#range').value = '7'
    $('#graph').innerHTML = trendChart(s.result.trend.slice(-7))
  }
  if (side && $('nav')) $('nav').scrollTop = side
  if (passive && tab && $('.tabs')) $('.tabs').scrollLeft = tab
  if (status && $('.tabs .selected')) {
    const tabs = $('.tabs'),
      el = $('.tabs .selected')
    if (el.offsetWidth + el.getBoundingClientRect().left > tabs.getBoundingClientRect().right)
      tabs.scrollLeft += el.getBoundingClientRect().left - tabs.getBoundingClientRect().left - 15
  }
  if (scroll) window.scrollTo(0, 0)
  return true
}
async function navigate() {
  close()
  document.body.classList.remove('menu')
  if (!s.session.me) {
    root.innerHTML = login()
    return
  }
  const [page, status] = location.hash.slice(1).split('/')
  s.page = access[s.session.me.role].includes(page) ? page : 'dashboard'
  clearFilters()
  if (filters[s.page]?.includes(status)) s.status = status
  if (
    s.page === 'tickets' &&
    status === 'todo' &&
    ['unassigned', 'mine'].includes(location.hash.split('/')[2])
  )
    s.kind = location.hash.split('/')[2]
  await load(true)
}
async function enter(session) {
  s.session = session
  if (!access[session.me.role]?.includes(location.hash.slice(1).split('/')[0]))
    history.replaceState(null, '', '#dashboard')
  await navigate()
}
function openRow(id) {
  const list = s.result.rows || s.result.latest || []
  const item = list.find((r) => r.id === +id)
  if (!item) throw Error('该条记录已变更，请刷新')
  row = { page: s.page === 'dashboard' ? 'listings' : s.page, r: item }
  show(entry(row.page, item, s))
  if (row.page === 'tickets') {
    const list = $('.case-thread', dialog)
    list.scrollTop = list.scrollHeight
  }
}
// A reply from a second tab may land while an agent is writing.
// Load just this ticket, restore only a permitted draft, and require a new explicit submit.
async function reconcileTicket(stale, mode, body) {
  const { rows } = await request('query', { page: 'tickets', ticketId: stale.r.id, passive: true })
  if (row !== stale || !dialog.open || !rows[0] || rows[0].revision === stale.r.revision) return false
  const fresh = rows[0]
  const drafts = { ...row.drafts, [mode]: body }
  row = { page: 'tickets', r: fresh, drafts }
  show(entry('tickets', fresh, s))
  const list = $('.case-thread', dialog)
  list.scrollTop = list.scrollHeight
  const form = $('[data-submit=ticket]', dialog)
  const canContinue = form && Array.from(form.elements.to.options).some((v) => v.value === mode)
  if (canContinue) {
    form.elements.to.value = mode
    adjustTicket(form)
    form.elements.body.value = body
  }
  const notice = document.createElement('p')
  notice.className = 'callout caution'
  notice.setAttribute('role', 'alert')
  notice.textContent = canContinue
    ? '工单有新进展，已载入最新记录。草稿未发送，请核对后再提交。'
    : '工单状态或负责人已变更，内容未发送。'
  list.after(notice)
  notice.scrollIntoView({ block: 'nearest' })
  return true
}
// One write attempt, even on a connection failure. A late result must not
// resurrect an earlier dialog.
async function write(payload) {
  const session = s.session,
    seq = sequence,
    hash = location.hash
  return checkedWrite(
    () => request('action', payload),
    () => s.session === session && seq === sequence && location.hash === hash,
    async () => {
      // Use passive checks here, so a draft on the new screen stays protected.
      if (session === s.session && session.me) polling?.wake()
    },
  )
}
async function change(payload) {
  const result = await write(payload)
  close()
  try {
    await load()
  } catch (error) {
    if (s.session.me) throw Error('操作已保存，列表更新失败。请刷新核对，无需再次提交。')
    throw error
  }
  if (!result.code) notify('已保存，操作记录已更新')
}
function marked() {
  const ids = Array.from(document.querySelectorAll('.mark-batch:checked'), (el) => +el.value)
  return s.result.rows.filter((r) => ids.includes(r.id) && r.moderation === 'pending')
}
function updateBatch() {
  const all = $('#select-all'),
    n = marked().length
  all.checked = n === s.result.rows.length
  all.indeterminate = n > 0 && !all.checked
  $('#selected').textContent = '已选 ' + n + ' 条'
  document.querySelectorAll('[data-op=batch]').forEach((el) => (el.disabled = !n))
}
function confirmBatch(to) {
  const rows = marked()
  if (!rows.length) return
  const approve = to === 'approved'
  show(
    frame(
      approve ? '批量通过' : '批量驳回',
      `<form data-submit="batch" class="stack" data-to="${to}"><p>请核对以下 ${rows.length} 条发布。对方已改写或已处理的记录将自动跳过。</p>
 <div class="batch-list">${rows.map((r) => `<details><summary>#${r.id}　${e(r.title)}</summary><p>${e(r.company)} · ${e(r.location || r.origin)} ${e(r.quantity || r.cargo)} ${e(r.destination)}</p><p>${e(r.description)}</p>${r.image ? `<img class="review-img" src="${e(demoImage(r.image))}" alt="配图">` : ''}</details>`).join('')}</div>
 <label class="field"><span>${approve ? '统一说明（可选）' : '统一驳回原因（必填）'}</span><input name="reason" ${approve ? '' : 'required minlength="2"'} maxlength="300" placeholder="每位发布者仅收到自己这条的处理意见"></label>
 <div class="tail">${btn('close', '取消')}<button class="btn ${approve ? 'primary' : 'danger'}" type="submit">确认${approve ? '通过' : '驳回'} ${rows.length} 条</button></div></form>`,
    ),
  )
}
function reviewSettings(values, restoreId = null, bump = false) {
  const html = previewSettings(s.result, values, restoreId, bump)
  configDraft = {
    ...values,
    registration: values.registration === '1',
    preReview: values.preReview === '1',
    restoreId,
    bumpPolicy: bump,
    expectedVersion: s.result.history[0].id,
    previous: s.result.settings,
  }
  show(frame(restoreId ? '恢复历史设置' : '确认设置变更', html))
}
async function handle(el) {
  const { op, id } = el.dataset
  switch (op) {
    case 'restore-settings':
      reviewSettings(s.result.history.find((record) => record.id === +id).snapshot, +id)
      break
    case 'brief': {
      const seq = sequence
      const report = await request('query', { page: 'brief', days: Number(id || 7) })
      if (seq !== sequence || s.page !== 'dashboard' || !s.session.me) break
      briefReport = report
      show(frame('运营简报', briefView(report), 'brief-dialog'))
      break
    }
    case 'export-brief':
      if (briefReport && dialog.open) exportBrief(briefReport)
      break
    case 'refresh':
      await load()
      notify('已刷新')
      break
    case 'demo':
      await enter(await request('demo', { role: id }))
      break
    case 'logout':
      await request('logout', {})
      ++sequence
      polling?.interrupt()
      foreground?.abort()
      s.session = { demo: true }
      s.result = {}
      clearFilters()
      document.title = '选择运营岗位 · 贸屿运营后台'
      history.replaceState(null, '', location.pathname)
      await navigate()
      break
    case 'side':
      document.body.classList.toggle(matchMedia('(max-width:900px)').matches ? 'menu' : 'mini')
      break
    case 'close':
      close()
      break
    case 'help':
      show(help())
      break
    case 'claim':
      if (row.r.assigneeId)
        show(
          frame(
            '接手工单',
            `<p>当前由 ${e(row.r.assigneeName)} 跟进。确认将 #${row.r.id} 转到自己名下？</p><div class="tail">${btn('back', '返回')}${btn('claim-confirm', '确认接手', 'Headset', 'btn primary')}</div>`,
          ),
        )
      else await claim()
      break
    case 'claim-confirm':
      await claim()
      break
    case 'tab':
      if (s.page === 'tickets' && id !== 'todo') s.kind = ''
      s.status = id
      s.number = 1
      history.replaceState(null, '', '#' + s.page + (id ? '/' + id : ''))
      await load()
      break
    case 'reset':
      clearFilters()
      history.replaceState(null, '', '#' + s.page)
      await load()
      break
    case 'prev':
    case 'next':
      s.number += op === 'prev' ? -1 : 1
      await load(true)
      break
    case 'batch':
      confirmBatch(id)
      break
    case 'row':
      if ($('#select-all') && marked().length) {
        openRow(id)
        break
      }
      // 另一名员工处理过记录或刚完成激活时，以最新结果打开详情。
      if (await load()) openRow(id)
      break
    case 'choose':
      to = id
      show(confirmAction(row.page, row.r, to, el.textContent.trim(), s.session.demo))
      break
    case 'back':
      show(entry(row.page, row.r, s))
      break
  }
}
async function claim() {
  const { id, status, revision } = row.r
  await write({ resource: 'ticket', id, revision, from: status, to: 'claim' })
  close()
  if (s.kind === 'unassigned' || s.status === 'open') {
    s.kind = 'mine'
    s.status = 'todo'
    s.number = 1
    history.replaceState(null, '', '#tickets/todo/mine')
  }
  if (await load()) {
    if (s.result.rows?.some((r) => r.id === id)) openRow(id)
    else notify('已认领工单 #' + id + '，可按编号搜索查看')
  }
}
async function submit(form) {
  const data = Object.fromEntries(new FormData(form))
  switch (form.dataset.submit) {
    case 'batch': {
      const rows = marked()
      const { results } = await write({
        resource: 'batch',
        items: rows.map(({ id, revision }) => ({ id, revision })),
        to: form.dataset.to,
        reason: data.reason,
      })
      close()
      if (!(await load())) break
      const failed = results.filter((x) => !x.ok)
      show(
        frame(
          '批量审核结果',
          `<p class="callout">已处理 ${results.length - failed.length} 条，跳过 ${failed.length} 条</p>${results.map((x) => `<p>#${x.id}　${e(rows.find((r) => r.id === x.id)?.title)}<br><small>${e(x.ok ? '处理成功' : x.error)}</small></p>`).join('')}<div class="tail">${btn('close', '完成', '', 'btn primary')}</div>`,
        ),
      )
      break
    }
    case 'search':
      if (s.page === 'audit') {
        if (data.since && data.until && data.since > data.until) throw Error('开始日期不能晚于结束日期')
        s.extra = {
          actor: data.actor.trim(),
          target: data.target.trim(),
          since: data.since,
          until: data.until,
          action: data.action,
        }
      }
      s.number = 1
      s.q = data.q.trim()
      await load()
      break
    case 'ticket': {
      const { id, revision, status } = row.r
      const stale = row
      try {
        await change({ resource: 'ticket', id, revision, from: status, ...data })
      } catch (err) {
        if (err.status !== 409 || !(await reconcileTicket(stale, data.to, data.body))) throw err
      }
      break
    }
    case 'settings':
      reviewSettings(desiredSettings(data), null, !!data.bumpPolicy)
      break
    case 'publish-settings':
      await change({ resource: 'settings', ...configDraft, reason: data.reason })
      break
    case 'reminder': {
      const { r } = row
      await write({
        resource: 'reminder',
        id: r.id,
        version: r.reminder.version,
        confirmed: data.confirmed === 'on',
      })
      // Preserve any unsaved internal follow-up alongside the reminder.
      form.closest('details').replaceWith('已向' + r.reminder.role + '发送站内提醒，本阶段仅发送一次。')
      notify('已发送站内提醒并记录操作日志')
      await load()
      break
    }
    case 'followup': {
      const { r } = row
      await change({
        resource: 'followup',
        id: r.id,
        from: r.status,
        revision: r.revision,
        followVersion: r.followVersion,
        note: data.note,
        followDate: data.followDate,
      })
      break
    }
    case 'decision': {
      const { page, r } = row
      const resource = {
              members: 'member',
              comments: 'comment',
              listings: 'listing',
              staff: 'staff',
              reports: 'report',
              appeals: 'appeal',
              verifications: 'verification',
            }[page]
      const from =
        { member: r.accountState, comment: r.hidden ? 'hidden' : 'visible', listing: r.moderation }[
          resource
        ] || r.status
      await change({
        resource,
        id: r.id,
        to,
        from,
        reason: data.reason,
        revision: r.revision,
        profileVersion: r.profileVersion,
        hide: !!data.hide,
        authorFeedback: data.authorFeedback,
        internalNote: data.internalNote,
      })
      break
    }
  }
}
async function run(fn, button) {
  if (locked) return
  polling?.interrupt()
  locked = true
  if (button) button.disabled = true
  try {
    await fn()
  } catch (err) {
    error(err)
  } finally {
    if (button) button.disabled = false
    locked = false
  }
}
document.addEventListener('click', (event) => {
  if (event.target.matches('.mark-batch')) return
  const el = event.target.closest('[data-op]')
  if (el) return run(() => handle(el), el.tagName === 'BUTTON' ? el : null)
  if (event.target === dialog && !locked) close()
  const anchor = event.target.closest('a[href^="#"]')
  if (anchor?.hash === location.hash) {
    event.preventDefault()
    navigate().catch(error)
  }
})
document.addEventListener('change', (event) => {
  if (event.target.name === 'hide' && $('#reply-author')) {
    $('#reply-author').hidden = !event.target.checked
    $('#reply-author input').required = event.target.checked
  }
  if (event.target.id === 'select-all') {
    document.querySelectorAll('.mark-batch').forEach((box) => (box.checked = event.target.checked))
    updateBatch()
  } else if (event.target.matches('.mark-batch')) updateBatch()
  if (event.target.id === 'range')
    $('#graph').innerHTML = trendChart(s.result.trend.slice(-Number(event.target.value)))
  if (event.target.id === 'case-type') {
    const form = event.target.form
    const drafts = (row.drafts ||= {})
    drafts[form.dataset.mode] = form.elements.body.value
    form.elements.body.value = drafts[form.elements.to.value] || ''
    adjustTicket(form)
  }
  if (event.target.id === 'kind') {
    if (s.page === 'tickets') {
      s.status = event.target.value ? 'todo' : ''
      history.replaceState(null, '', '#tickets' + (event.target.value ? '/todo/' + event.target.value : ''))
    }
    s.kind = event.target.value
    s.number = 1
    load().catch(error)
  }
})
document.addEventListener('submit', (event) => {
  event.preventDefault()
  run(() => submit(event.target), event.submitter)
})
dialog.addEventListener('cancel', (event) => {
  event.preventDefault()
  if (!locked) close()
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') document.body.classList.remove('menu')
})
matchMedia('(max-width:620px)').addEventListener('change', () => {
  if ($('#graph')) $('#graph').innerHTML = trendChart(s.result.trend.slice(-Number($('#range').value)))
})
addEventListener('hashchange', () => navigate().catch(error))
async function start() {
  s.session = await request('session')
  await navigate()
}
start().catch((err) => {
  root.innerHTML = `<div class="splash">${e(err.message)} <a class="link" href="./">重新连接</a></div>`
})
// Background checks never extend an idle login, replace an active form or resubmit a write.
async function check(signal) {
  if (!s.session.me || document.hidden || locked || foreground || !s.result.opsVersion) return false
  const seq = sequence
  const fresh = await request('sync', undefined, signal)
  if (signal.aborted || seq !== sequence || !s.session.me || document.hidden) return false
  if (fresh.opsVersion === s.result.opsVersion) {
    syncLabel('已同步')
    return
  }
  if (protectedView()) {
    syncLabel('有新数据', 'new')
    return
  }
  await load(false, true, signal)
}
polling = startPolling({ localOnly: true,
  every: 8000,
  run: check,
  onOffline: () => syncLabel('等待重连', 'error'),
  onError() {
    if (!s.session.me) notify('后台会话已结束或已切换，请重新登录', true)
    else syncLabel('等待重连', 'error')
  },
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
