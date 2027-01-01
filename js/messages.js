import { demoImage } from './core.js'
import { verified } from './core.js'

// Conversation state stays in memory and is scoped to the signed-in user.
const drafts = new Map()
const filters = new Map()
let draftOwner
export function clearMessageDrafts(nextOwner) {
  if (draftOwner === nextOwner) return
  draftOwner = nextOwner
  drafts.clear()
  filters.clear()
}
const kinds = {
  supply: ['产品供应', 'Package'],
  demand: ['采购需求', 'ClipboardList'],
  freight: ['物流询价', 'Ship'],
  post: ['社区话题', 'MessageCircle'],
}

function prompts(item, ownItem) {
  switch (item?.kind) {
    case 'freight':
      return ownItem
        ? [
            ['确认船期', '麻烦确认最近一班的截单、出发和预计到达日期。'],
            ['核对费用', '请问报价包含哪些费用？目的地还有哪些费用需要另付？'],
            ['确认舱位', '请问目前还有舱位吗？最晚什么时候需要确认？'],
          ]
        : [
            ['核实货量', '方便提供包装后的件数、重量和每件长宽高吗？'],
            ['确认货期', '请问货物预计哪天备好？有要求的最晚到达日期吗？'],
            ['确认运输范围', '请问需要港到港还是门到门服务？'],
          ]
    case 'demand':
    case 'supply':
      return (item.kind === 'demand') === ownItem
        ? [
            ['索取报价', '您好，请提供产品报价、最小起订量和交期，谢谢。'],
            ['申请样品', '请问可以先寄样品吗？样品费和运费怎么计算？'],
            ['咨询定制', '请问支持定制包装和商标吗？定制的起订量是多少？'],
          ]
        : [
            ['确认规格', '您好，请问需要哪些规格和包装？'],
            ['了解采购量', '方便确认一下首批采购量和预计交期吗？'],
            ['确认市场', '请问产品销往哪个国家或地区？有具体的认证要求吗？'],
          ]
    default:
      return [
        ['打招呼', '您好，很高兴认识您！'],
        ['了解详情', '方便介绍一下您主要做的产品和市场吗？'],
        ['保持联系', '谢谢您的分享，期待有机会合作。'],
      ]
  }
}

function timeLabel(value) {
  const date = new Date(value)
  const hhmm = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
  if (date.toDateString() === new Date().toDateString()) return hhmm
  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }) + ' ' + hhmm
}

export function renderMessages(state, peerId, listingId, { esc, icon, avatar, ago }) {
  const { me, users, messages, listings } = state
  if (!me) return ''
  const people = new Map(users.map((u) => [u.id, u]))
  const items = new Map(listings.filter((l) => l.moderation === 'approved').map((l) => [l.id, l]))
  const threads = new Map()
  let total = 0
  for (const message of messages) {
    const id = message.senderId === me.id ? message.recipientId : message.senderId
    if (!people.has(id)) continue
    if (!threads.has(id)) threads.set(id, { person: people.get(id), messages: [], count: 0 })
    const thread = threads.get(id)
    thread.messages.push(message)
    if (!message.readAt && message.recipientId === me.id) {
      thread.count++
      total++
    }
  }
  const contacts = [...threads.values()].sort((a, b) => b.messages.at(-1).id - a.messages.at(-1).id)
  const requested = peerId && peerId !== me.id && people.get(peerId)
  const collapsed = window.matchMedia('(max-width:760px)').matches
  const peer = requested || (!collapsed && contacts[0]?.person)
  if (requested && !threads.has(peer.id)) contacts.unshift({ person: peer, messages: [], count: 0 })
  const query = filters.get(me.id) || ''
  const empty = (heading, detail) =>
    `<div class="msg-empty">${icon('MessageCircle', 34)}<strong>${heading}</strong><p>${detail}</p></div>`
  let found = 0
  const links = contacts
    .map(({ person, messages: log, count }) => {
      const last = log.at(-1)
      const keywords = [person.name, person.company].join(' ').toLowerCase()
      const match = keywords.includes(query.trim().toLowerCase())
      if (match) found++
      return `<a class="msg-link" href="#messages/${person.id}" data-keywords="${esc(keywords)}"
         ${person.id === peer?.id ? 'aria-current="page"' : ''}${match ? '' : ' hidden'}>
        ${avatar(person, 44)}
        <div class="msg-preview">
          <div><strong class="msg-cut">${esc(person.name)}</strong>
            <time>${last ? esc(ago(last.createdAt)) : ''}</time></div>
          <div><span class="msg-cut">${esc(last?.body || person.company)}</span>
          ${count ? `<b class="msg-badge">${count > 99 ? '99+' : count}</b>` : ''}</div>
        </div></a>`
    })
    .join('')
  const sidebar = `<aside class="msg-sidebar">
    <div class="msg-sidebar-head">
      <h1>站内消息</h1>${total ? `<span>${total} 条未读</span>` : ''}
      <label for="msg-search">${icon('Search', 17)}
        <input type="search" autocomplete="off" id="msg-search" aria-label="搜索联系人或公司" placeholder="搜索联系人或公司" data-uid="${me.id}" value="${esc(query)}">
      </label>
    </div>
    <div class="msg-contacts">${links}
      ${contacts.length ? '<p class="msg-none"' + (found ? ' hidden' : '') + '>没有匹配的联系人</p>' : empty('暂时没有消息', '在发布详情里联系对方，开始交流。')}
    </div></aside>`

  function topicTitle(l) {
    return l.kind === 'freight' ? l.origin + ' → ' + l.destination + ' · ' + l.title : l.title
  }
  function subject(l, compact = false) {
    const [type, glyph] = kinds[l.kind]
    const title = esc(topicTitle(l))
    if (compact)
      return `<button class="msg-old-subject" data-act="detail" data-id="${l.id}">${icon(glyph, 14)}
        <span class="msg-cut">${type} · ${title}</span>${icon('ChevronRight', 14)}</button>`
    return `<button class="msg-subject" data-act="detail" data-id="${l.id}">
      ${l.image ? `<img src="${esc(demoImage(l.image))}" alt="">` : `<span class="msg-glyph">${icon(glyph, 21)}</span>`}
      <span class="msg-cut"><small>${type}${l.status !== 'open' ? ' · 已关闭' : ''}</small> ${title}</span>
      <span>查看详情${icon('ChevronRight', 15)}</span></button>`
  }

  function conversation() {
    if (!peer)
      return `<div class="msg-panel">${empty('在这里与合作伙伴交流', '从联系人列表选择对话，或通过发布详情发起私信。')}</div>`
    const log = threads.get(peer.id)?.messages || []
    const target = items.get(listingId)
    const topic =
      target && [peer.id, me.id].includes(target.authorId) ? target : items.get(log.at(-1)?.listingId)
    const key = [me.id, peer.id, topic?.id || 0].join('-')
    // A successful send updates the last outgoing id. Failed sends retain the draft.
    const sentId =
      log.findLast((m) => m.senderId === me.id && (m.listingId || 0) === (topic?.id || 0))?.id || 0
    if (drafts.get(key)?.sentId !== sentId) drafts.delete(key)
    const draft = drafts.get(key)?.value || ''
    const body = log
      .map((m, i) => {
        const mine = m.senderId === me.id
        const from = mine ? me : peer
        const previousTopic = items.get(m.listingId)
        const change =
          previousTopic && m.listingId !== log[i - 1]?.listingId && (m.listingId !== topic?.id || i !== 0)
        return `${change ? subject(previousTopic, true) : ''}
        <div class="msg-row${mine ? ' msg-mine' : ''}">
          <button data-act="user" data-id="${from.id}" aria-label="查看${esc(from.name)}的名片">${avatar(from, 36)}</button>
          <div class="msg-content">
            <div class="msg-bubble" dir="auto">${esc(m.body)}</div>
            <time datetime="${esc(m.createdAt)}">${timeLabel(m.createdAt)}${mine ? (m.readAt ? ' · 已读' : ' · 已发送') : ''}</time>
          </div>
        </div>`
      })
      .join('')
    const suggestions = prompts(topic, topic?.authorId === me.id)
      .map(
        ([title, text]) =>
          `<button type="button" data-suggestion="${esc(text)}" title="${esc(text)}">${title}</button>`,
      )
      .join('')
    return `<div class="msg-panel">
      <div class="msg-heading">
        <a href="#messages" class="msg-back" aria-label="返回联系人">${icon('ChevronLeft', 24)}</a>
        <button data-act="user" data-id="${peer.id}" class="msg-person">
          ${avatar(peer, 42)}
          <span class="msg-cut"><strong class="msg-cut">${esc(peer.name)}${verified(peer, true)}</strong>${peer.accountState === 'suspended' ? '已停用' : esc(peer.company) + ' · ' + esc(peer.role)}</span>
        </button>
        <button class="msg-card" data-act="user" data-id="${peer.id}" aria-label="查看名片">${icon('UserRound', 17)}<span>查看名片</span></button>
      </div>
      ${topic ? subject(topic) : ''}
      <div class="msg-log" id="chat-log" data-peer="${peer.id}" role="log" aria-label="与${esc(peer.name)}的对话">
        ${body || empty('向 ' + esc(peer.name) + ' 打个招呼', topic ? '发送消息时会附上本次咨询的内容。' : '在下方输入你的第一条消息。')}
      </div>
      ${
        peer.accountState === 'suspended'
          ? '<div class="msg-disabled">对方账号已停用，无法继续发送消息。</div>'
          : `<form class="msg-compose" data-form="message">
        <input type="hidden" name="recipientId" value="${peer.id}">
        ${topic ? `<input type="hidden" name="listingId" value="${topic.id}">` : ''}
        <div class="msg-phrases">${suggestions}</div>
        <textarea name="body" aria-label="消息内容" placeholder="输入消息…" maxlength="2000" rows="2" required data-draft="${key}" data-sent="${sentId}">${esc(draft)}</textarea>
        <div class="msg-actions">
          <small role="status" class="msg-limit"></small><span>Enter 发送，Shift + Enter 换行</span>
          <button class="btn primary" type="submit">${icon('Send', 16)}发送</button>
        </div>
      </form>`
      }
    </div>`
  }
  return `<section class="msg-shell ${peer ? 'msg-has-peer' : ''}">${sidebar}${conversation()}</section>`
}

document.addEventListener('click', (e) => {
  const phrase = e.target.closest('.msg-phrases button[data-suggestion]')
  if (!phrase) return
  const textarea = phrase.form.elements.body
  const text = phrase.dataset.suggestion
  const { selectionStart, selectionEnd } = textarea
  const excess = textarea.value.length - (selectionEnd - selectionStart) + text.length - textarea.maxLength
  if (excess <= 0) {
    textarea.setRangeText(text, selectionStart, selectionEnd, 'end')
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
  } else {
    phrase.form.querySelector('.msg-limit').textContent = '请再删减 ' + excess + ' 个字符后插入短语'
  }
  textarea.focus()
})

document.addEventListener('input', (e) => {
  const field = e.target
  if (field.matches('.msg-compose textarea')) {
    field.form.querySelector('.msg-limit').textContent = ''
    const { draft, sent } = field.dataset
    if (field.value) drafts.set(draft, { value: field.value, sentId: Number(sent) })
    else drafts.delete(draft)
    return
  }
  if (field.id !== 'msg-search') return
  filters.set(Number(field.dataset.uid), field.value)
  const sidebar = field.closest('.msg-sidebar')
  const query = field.value.trim().toLowerCase()
  let visible = 0
  for (const contact of sidebar.querySelectorAll('.msg-link')) {
    contact.hidden = !contact.dataset.keywords.includes(query)
    if (!contact.hidden) visible++
  }
  const hint = sidebar.querySelector('.msg-none')
  if (hint) hint.hidden = visible > 0
})

document.addEventListener('keydown', (e) => {
  if (
    !e.target.matches('.msg-compose textarea') ||
    e.key !== 'Enter' ||
    e.shiftKey ||
    e.isComposing ||
    e.keyCode === 229
  )
    return
  if (window.matchMedia('(pointer:coarse)').matches && !e.ctrlKey && !e.metaKey) return
  e.preventDefault()
  if (e.target.value.trim() && !e.repeat && !e.target.form.querySelector('[type=submit]').disabled) {
    e.target.form.requestSubmit()
  }
})
