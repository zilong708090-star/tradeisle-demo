import {
  s,
  ui,
  esc,
  icon,
  item,
  own,
  ago,
  currentDemo,
  button,
  iconBtn,
  empty,
  options,
  datefmt,
  publicListing,
} from './core.js'
import { dialog, input, textarea, submit } from './forms.js'

const reviews = {
  approved: ['审核通过', 'CircleCheck', '已通过平台审核。'],
  pending: ['待审核', 'Clock', '审核通过后才会公开。你可以在「我的发布」查看进度。'],
  rejected: ['已驳回', 'AlertCircle', '请按反馈修改内容，再提交审核。'],
  hidden: ['已下架', 'EyeOff', '平台已将这条内容下架，暂时不能修改或重新开放。'],
}

export function reviewTag(l) {
  if (!own(l)) return ''
  const status = l.moderation
  return `<span class="member-tag ${status}">${reviews[status][0]}</span>`
}

export function appealForm(l) {
  if (!l || !own(l) || l.moderation !== 'hidden') throw Error('该内容已不在下架状态')
  return dialog(
    '申请复核',
    `<form class="form-grid" data-form="appeals"><input type="hidden" name="listingId" value="${l.id}"><input type="hidden" name="revision" value="${l.revision}"><p class="callout wide">${esc(l.title)}<br>${esc(l.moderationReason)}</p>${textarea('body', '申诉说明', '', '请说明实际情况和核实方式，请勿提供密码或敏感证件。', 1200, 5)}<div class="form-tail wide"><small>至少 5 个字。每次下架只能申诉一次。</small>${submit('提交申诉', 'Send')}</div></form>`,
    'narrow',
    iconBtn('detail', '返回', 'ChevronLeft', l.id),
  )
}
export function reviewHint(l) {
  if (!own(l)) return ''
  if (publicListing(l)) {
    // Restoring a listing increments its revision. Later edits must not inherit this decision.
    const restored = s.myAppeals?.find(
      (x) => x.listingId === l.id && x.status === 'resolved' && x.revision + 1 === l.revision,
    )
    if (!restored) return ''
    return `<div class="member-result approved">${icon('CircleCheck', 19)}
      <div><strong>申诉通过，已恢复展示</strong><p class="member-reason">复核意见　${esc(restored.reason)}</p></div></div>`
  }
  const [label, glyph, hint] = reviews[l.moderation]
  const a = s.myAppeals?.find((x) => x.listingId === l.id && x.revision === l.revision)
  const appeal =
    l.moderation !== 'hidden'
      ? ''
      : a
        ? a.status === 'open'
          ? '<p>申诉已提交，等待复核。</p>'
          : '<p>复核结果　' + esc(a.reason) + '</p>'
        : button('appeal', '申请复核', 'FileSearch', l.id, 'btn small')
  return `<div class="member-result ${l.moderation}">${icon(glyph, 19)}
    <div><strong>${label}</strong><p>${hint}</p>
    ${l.moderationReason ? `<p class="member-reason">平台反馈　${esc(l.moderationReason)}</p>` : ''}${appeal}</div></div>`
}

export function mineFilters(records) {
  const entries = [
    ['全部', '全部'],
    ['pending', '待审核'],
    ['rejected', '已驳回'],
    ['approved', '审核通过'],
    ['hidden', '已下架'],
  ]
  if (!records.length) return ''
  const buttons = entries.map(([key, label]) => {
    const count = key === '全部' ? records.length : records.filter((l) => l.moderation === key).length
    if (!count && key !== ui.filter) return ''
    return button(
      'filter',
      label + ' ' + count,
      '',
      key,
      'chip' + (key === ui.filter ? ' chosen' : ''),
      `aria-pressed="${key === ui.filter}"`,
    )
  })
  return `<div class="member-filters filter-group">${buttons.join('')}</div>`
}

export function reportLink(l) {
  if (!l) return ''
  const help = button('ticket-new', '咨询客服', 'Headset', l.id, 'mutebtn')
  if (own(l) || !publicListing(l)) return '<div class="member-report-link">' + help + '</div>'
  const hasOpen = s.myReports?.some((r) => r.listingId === l.id && r.status === 'open')
  return (
    `<div class="member-report-link">${help}${
      hasOpen
        ? `<a href="#desk/reports" class="mutebtn">${icon('Clock', 15)}举报处理中，查看进度</a>`
        : button('report', '举报此内容', 'AlertCircle', l.id, 'mutebtn')
    }` + '</div>'
  )
}

export function reportForm(l) {
  const reasons = ['虚假信息', '侵权或仿冒', '违规或危险品', '广告与骚扰', '其他']
  return dialog(
    '举报内容',
    `<form class="form-grid" data-form="reports">
      <div class="callout wide">正在举报「${esc(l.title)}」</div>
      <input type="hidden" name="listingId" value="${l.id}">
      <label class="field wide"><span>问题类型<i> *</i></span><select required name="category">${options(reasons)}</select></label>
      ${textarea('body', '具体情况', '', '请描述问题，方便平台核查。请勿填写密码或敏感资料。', 1200, 5)}
      <div class="form-tail wide"><small>处理进度可在「我的举报」查看。</small>${submit('提交举报', 'Send')}</div>
    </form>`,
    'narrow',
    iconBtn('detail', '返回', 'ChevronLeft', l.id),
  )
}

function reportDesk() {
  const all = s.myReports || []
  if (!all.length) return empty('还没有举报记录', '如发现虚假信息，可在内容详情中点击「举报此内容」。')
  return all
    .map((r) => {
      const l = item(r.listingId)
      return `<article class="member-record">
      <div class="member-line"><span class="member-tag ${r.status}">${{ open: '处理中', resolved: '已处理', dismissed: '未采纳' }[r.status]}</span>
      <b>${esc(r.category)}</b><time>${ago(r.createdAt)}</time></div>
      <h3>${l ? `<button type="button" class="text-link" data-act="detail" data-id="${l.id}">${esc(l.title)}${icon('ChevronRight', 15)}</button>` : '内容 #' + r.listingId + ' 已不可见'}</h3>
      <p class="member-text">${esc(r.body)}</p>
      ${r.status !== 'open' ? `<div class="member-response"><strong>处理反馈</strong>${r.decidedAt ? ' · ' + datefmt(r.decidedAt) : ''}<p>${esc(r.reason || '平台已完成核查。')}</p></div>` : ''}
    </article>`
    })
    .join('')
}

const verificationStatus = { pending: '审核中', approved: '已认证', rejected: '未通过', revoked: '已撤销' }

function verificationDesk() {
  const all = s.myVerifications || []
  const current = all[0]
  const state = s.me.verified ? 'approved' : current?.status
  const applying = state === 'pending'
  const approved = state === 'approved'
  const label = verificationStatus[state] || '未认证'
  const hint = applying
    ? '已提交示例申请。进入运营后台，选择平台负责人或运营专员，在「企业核验」处理这份申请。'
    : approved
      ? '商务名片和发布详情已显示示例认证标识。'
      : '提交一份虚构企业的示例申请。审核通过后，商务名片和发布详情会显示认证标识。'
  const main = `<div class="member-section">
    <div class="member-line"><span class="member-symbol">${icon(approved ? 'ShieldCheck' : 'Building2', 25)}</span>
      <div><h3>${esc(s.me.company)}</h3><span class="member-tag ${state || 'off'}">${label}</span></div></div>
    <p class="member-text">${hint}</p>
    ${current?.reason ? `<div class="member-response"><strong>平台反馈</strong><p>${esc(current.reason)}</p></div>` : ''}
    ${!approved && !applying ? `<div class="member-buttons">${button('verification', current ? '重新申请' : '申请企业认证', 'FileCheck2', '', 'btn primary')}</div>` : ''}
  </div>`
  return (
    main +
    (all.length
      ? `<h3 class="desk-sub">申请记录 · ${all.length}</h3>` +
        all
          .map(
            (v) => `
    <details class="member-record">
      <summary><span class="member-tag ${v.status}">${verificationStatus[v.status]}</span><strong>${esc(v.company)}</strong><time>${datefmt(v.createdAt)}</time>${icon('ChevronDown', 17)}</summary>
      <dl><dt>企业注册号</dt><dd>${esc(v.regNo)}</dd><dt>核实联系方式</dt><dd>${esc(v.contact)}</dd>${v.note ? `<dt>补充说明</dt><dd>${esc(v.note)}</dd>` : ''}
      ${v.reason ? `<dt>审核反馈</dt><dd>${esc(v.reason)}</dd>` : ''}${v.decidedAt ? `<dt>处理时间</dt><dd>${datefmt(v.decidedAt)}</dd>` : ''}</dl>
    </details>`,
          )
          .join('')
      : '')
  )
}

export function verificationForm() {
  return dialog('企业认证演示', `<form class="form-grid" data-form="verifications">
    <input type="hidden" name="profileVersion" value="${s.me.profileVersion}">
    <input type="hidden" name="regNo" value="DEMO-${s.me.id}">
    <input type="hidden" name="contact" value="demo-${s.me.id}@example.test">
    <input type="hidden" name="note" value="示例企业核验材料">
    <div class="callout wide"><b>${esc(s.me.company)}</b><p>本次将使用示例登记编号和虚构联系方式提交申请。切换到运营后台的「企业核验」即可体验审核流程。</p></div>
    <div class="wide member-buttons">${submit('提交示例申请','FileCheck2')}</div>
  </form>`)
}
function securityDesk() {
  return `<div class="member-card"><h3>${esc(s.me.name)} · ${esc(s.me.role)}</h3>
  <p class="member-text">用不同身份体验同一笔业务。可切换到供应商响应报价，或进入运营后台审核发布。</p>
  <div class="member-buttons">${button('switch','切换体验账号','Users','','btn primary')}<a class="btn" href="./admin/">运营后台</a></div></div>`
}
export const memberViews = { verify: verificationDesk, reports: reportDesk, security: securityDesk }

export function announcement() {
  if (!s.settings.announcement || ui.dismissedAnnouncement === s.settings.announcement) return ''
  return `<div class="announcement"><button type="button" data-act="announcement">${icon('Megaphone', 17)}<strong>平台公告</strong>
    <span class="ellipsis">${esc(s.settings.announcement)}</span>${icon('ChevronRight', 17)}</button>
    ${iconBtn('dismissAnnouncement', '关闭公告', 'X', '', 'iconbtn', '', 16)}</div>`
}
