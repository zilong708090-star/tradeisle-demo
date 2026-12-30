import { demoImage } from '../js/core.js'
import { fulfillmentInfo, reminderPanel } from './fulfillment.js'
import { icon as i, esc as e, kinds } from '../js/core.js'
import { nav, textFor, btn, submit, sym, tag, roles, field, opts, fmt } from './views.js'
import { ticketBody } from './tickets.js'
export const frame = (title, body, cls = '') =>
  `<div class="modal ${cls}"><div class="modal-title"><h2 id="modal-heading">${e(title)}</h2>${sym('close', '关闭', 'X')}</div><div class="modal-body">${body}</div></div><div role="alert" id="notice"></div>`
const dataList = (obj) =>
  `<dl>${Object.entries(obj)
    .filter(([, v]) => v !== '' && v != null)
    .map(([k, v]) => `<dt>${e(k)}</dt><dd>${e(v)}</dd>`)
    .join('')}</dl>`
const action = (to, label, negative = false) =>
  btn('choose', label, '', 'btn ' + (negative ? 'warn' : 'primary'), to)
const tail = (body) => (body ? `<div class="tail">${body}</div>` : '')
const photo = (r) =>
  r.image
    ? `<a href="${e(demoImage(r.image))}" target="_blank" rel="noopener" title="查看原图"><img class="review-img" src="${e(demoImage(r.image))}" alt="发布配图"></a>`
    : ''
export function entry(page, r, s) {
  const heading = nav[page][0] + ' · #' + r.id
  if (page === 'tickets') return frame(heading, ticketBody(r, s.session.me), 'drawer case-drawer')
  let body = '',
    ops = ''
  if (['listings', 'freight', 'purchases'].includes(page)) {
    const route = r.kind === 'freight'
    body = `<div class="line">${tag(r.moderation)} <small>${kinds[r.kind]} · 版本 ${r.revision}</small></div>
   <h2 class="subject">${e(r.title)}</h2>${photo(r)}
   ${dataList({
     发布人: r.name,
     企业: r.company,
     提交时间: fmt(r.submittedAt || r.createdAt),
     在架起点: r.publishedAt ? fmt(r.publishedAt) : '',
     费用范围: r.scope,
     采购截止: r.deadline,
     业务状态: r.stage ? textFor(page, r.stage) : r.status === 'open' ? '开放' : '已关闭',
     ...fulfillmentInfo(r, fmt),
     类别: r.category,
     数量: r.quantity,
     单价: r.price
       ? `${r.currency} ${r.price} / ${r.unit || '单位'}`
       : route || r.kind === 'post'
         ? ''
         : '面议',
     地区: r.location,
     起运地: r.origin,
     目的地: r.destination,
     运输方式: r.mode,
     货量: r.cargo,
     备货时间: r.readyDate,
     报价总数: r.quoteCount,
     当前有效: r.valid,
     其中今日到期: r.expiring,
     已选定: r.accepted,
     未选定: r.declined,
     已撤回: r.withdrawn,
     已过期: r.expired,
     其他失效: r.inactive,
     说明: r.description,
     审核反馈: r.moderationReason,
   })}`
    if (page === 'purchases' || page === 'freight')
      body +=
        '<p class="callout">报价金额、交易条件与私信仅对交易双方开放。其他失效包括发布已关闭、版本变更或报价方停用。</p>'
    if (page === 'purchases' || page === 'freight') {
      body += reminderPanel(r, fmt)
      body += `<section class="followups"><h3>运营跟进</h3><form class="stack" data-submit="followup">
    <label class="field"><span>内部记录</span><textarea required name="note" minlength="2" maxlength="500" rows="3" placeholder="记录已核对的情况和下一步安排，不要填写私密信息。"></textarea></label>
    <label class="field"><span>下次跟进日期（留空表示跟进完成）</span><input type="date" name="followDate" min="${e(s.result.today)}" max="9999-12-31"></label>
    <p class="hint">保存后由你负责跟进，仅在运营后台显示。</p>${submit('保存跟进')}</form>
    ${r.history.length ? '<h3>最近跟进 · 最多 10 条</h3>' : ''}
    ${r.history.map((h) => `<article><strong>${e(h.name)}</strong> <small>${fmt(h.createdAt)} · ${h.followDate ? '下次 ' + h.followDate : '已完成'}</small><p>${e(h.note)}</p></article>`).join('')}</section>`
    }
    if (r.openAppeal) body += '<a href="#appeals/open" class="link">正在申诉，去申诉复核处理</a>'
    else if (r.accountState === 'suspended' && r.moderation !== 'approved')
      body += '<p class="callout">会员已停用，暂停审批。</p>'
    else if (page === 'listings')
      ops = {
        pending: action('rejected', '驳回', true) + action('approved', '审核通过'),
        approved: action('hidden', '下架内容', true),
        rejected: action('approved', '重新批准'),
        hidden: action('approved', '恢复展示'),
      }[r.moderation]
  } else if (page === 'members') {
    body = `<h2 class="subject">${e(r.name)} ${tag(r.accountState)}</h2>${dataList({ 企业: r.company, 邮箱: r.isDemo ? '虚构体验身份' : r.email, 身份: r.role, 所在地: r.location, 业务介绍: r.bio, 企业核验: r.verified ? '已通过' : '未认证', 发布记录: r.listingCount, 注册时间: fmt(r.createdAt), 注册时确认: r.consentAt ? '规则第 ' + r.acceptedPolicy + ' 版 · ' + fmt(r.consentAt) : '无确认记录', 业务关联: '开放发布 ' + r.liveCount + ' 条 · 待审核 ' + r.reviewCount + ' 条 · 未签收运输 ' + r.transitCount + ' 笔 · 未关闭工单 ' + r.supportCount + ' 条', 停用依据: r.stateReason })}`
    ops =
      r.accountState === 'active'
        ? action('suspended', '停用账号', true)
        : action('active', '恢复账号')
  } else if (page === 'verifications') {
    body =
      tag(r.status, page) +
      `<h2 class="subject">${e(r.company)}</h2>` +
      dataList({
        申请人: r.name,
        企业注册号: r.regNo,
        核验联系方式: r.contact,
        会员身份: r.role,
        所在城市: r.location,
        佐证说明: r.note,
        申请时间: fmt(r.createdAt),
        处理时间: r.decidedAt ? fmt(r.decidedAt) : '',
        处理说明: r.reason,
      })
    if (r.status === 'pending' && r.accountState === 'suspended') {
      body += '<p class="callout">会员已停用，恢复账号后再核验。</p>'
    } else if (r.status === 'pending') {
      body +=
        '<p class="callout">先通过企业公开登记资料和独立联系方式核对注册号、名称及申请人身份，再授予认证标识。</p>'
      ops = action('rejected', '驳回', true) + action('approved', '核验通过')
    } else if (r.status === 'approved') ops = action('revoked', '撤销认证', true)
  } else if (page === 'appeals') {
    body =
      tag(r.status, page) +
      `<h2 class="subject">${e(r.title)}</h2><p class="callout">${e(r.body)}</p>` +
      dataList({
        申诉人: r.name,
        企业: r.company,
        原发布: '#' + r.listingId,
        下架依据: r.originalReason || r.moderationReason,
        内容: r.description,
        提交时间: fmt(r.createdAt),
        处理时间: r.decidedAt ? fmt(r.decidedAt) : '',
        复核结果: r.reason,
      }) +
      photo(r)
    if (r.status === 'open')
      ops =
        action('dismissed', '维持下架', true) +
        (r.accountState === 'active' ? action('resolved', '恢复展示') : '')
  } else if (page === 'reports') {
    body =
      tag(r.status) +
      `<h2 class="subject">${e(r.category)}</h2><p class="callout">${e(r.body)}</p>` +
      dataList({
        举报人: r.name,
        举报时间: fmt(r.createdAt),
        被举报内容: '#' + r.listingId + ' · ' + r.title,
        所属公司: r.company,
        当前状态: textFor('listings', r.moderation),
        内容详情: r.description,
        处理时间: r.decidedAt ? fmt(r.decidedAt) : '',
        处理说明: r.reason,
      }) +
      photo(r)
    if (r.evidence) {
      const snapshot = JSON.parse(r.evidence)
      if (snapshot.revision !== r.revision)
        body +=
          '<h3>举报时的存档</h3>' +
          dataList({ 标题: snapshot.title, 正文: snapshot.description, 版本: snapshot.revision }) +
          photo(snapshot)
    }
    body += dataList({ 发布者反馈: r.authorFeedback, 内部核查记录: r.internalNote })
    if (r.status === 'open') ops = action('dismissed', '不予采纳', true) + action('resolved', '处理举报')
  } else if (page === 'comments') {
    body =
      tag(r.hidden ? 'hidden' : 'visible', page) +
      dataList({ 作者: r.name, 所属话题: r.title, 评论内容: r.body, 评论时间: fmt(r.createdAt) })
    ops = r.hidden ? action('visible', '恢复评论') : action('hidden', '隐藏评论', true)
  } else if (page === 'audit') {
    body = dataList({
      时间: fmt(r.createdAt),
      操作者: r.actor,
      管理动作: r.action,
      对象: textFor(page, r.resource) + ' #' + r.target,
      说明: r.summary,
      访问地址: r.ip,
    })
  } else if (page === 'staff') {
    body = dataList({
      姓名: r.name,
      邮箱: r.email,
      岗位: roles[r.role],
      创建时间: fmt(r.createdAt),
      最近登录: fmt(r.lastLogin),
    })
    body += '<p class="callout">可通过页面右上角的「切换岗位」体验不同权限。</p>'
  }
  return frame(heading, body + tail(ops), 'drawer')
}
export function confirmAction(page, r, to, label, demo) {
  const required = !['approved', 'active', 'role', 'resend'].includes(to)
  const explain = {
    suspended:
      '将影响 ' +
      r.liveCount +
      ' 条公开发布、' +
      r.reviewCount +
      ' 条待审核发布、' +
      r.transitCount +
      ' 笔未签收运输和 ' +
      r.supportCount +
      ' 条未关闭工单。停用会立即注销会员会话并隐藏相关内容。请先安排在途业务交接。',
    active: '恢复后会员可登录，此前审核通过的发布将重新可见。',
    approved:
      page === 'verifications'
        ? '确认已完成线下核验。会员的企业名片将显示认证标识。'
        : '通过后，前台会按该发布的业务状态展示内容。',
    revoked: '认证标识将立刻移除，会员可以重新申请。',
    hidden: '隐藏后将停止公开展示，历史记录保留。',
    resolved:
      page === 'appeals'
        ? '将恢复原内容，并将复核意见发送给申诉人。'
        : '分别填写给举报人和内容发布者的反馈。请勿透露举报人身份。',

    dismissed:
      page === 'appeals'
        ? '原发布保留下架状态。请说明复核结论，便于申诉人了解原因。'
        : '举报人将看到处理说明。此次操作不会改变内容状态。',
  }
  return frame(
    '确认' + label,
    `<form data-submit="decision" class="stack">
 <div><strong>#${r.id}　${e(r.title || r.company || r.email || r.name)}</strong><p class="hint">${explain[to] || '确认后生效并记入操作日志。'}</p></div>
 ${to === 'resolved' && r.moderation === 'approved' ? '<label class="check"><input type="checkbox" name="hide"> 同时下架被举报的内容</label>' : ''}
 ${['role', 'resend'].includes(to) ? '' : `<label class="field"><span>${page === 'reports' ? '给举报人的回执（必填）' : required ? '处理依据（必填）' : '处理说明（可选）'}</span><input name="reason" maxlength="300" placeholder="${required ? '输入 2 至 300 字，避免包含敏感信息' : '补充说明'}" ${required ? 'required minlength="2"' : ''}></label>`}
 ${page === 'reports' ? `<label class="field" id="reply-author" hidden><span>给发布者的下架说明（必填）</span><input name="authorFeedback" minlength="2" maxlength="300" placeholder="说明违规位置及申诉途径"></label><label class="field"><span>内部核查记录（仅后台可见）</span><textarea maxlength="500" name="internalNote" rows="3" placeholder="记录核查过程，不要填写密码等敏感信息"></textarea></label>` : ''}
 <div class="tail">${btn('back', '返回')}${submit('确认' + e(label), ['suspended', 'hidden', 'disable', 'rebind', 'revoked'].includes(to) ? 'danger' : 'primary')}</div></form>`,
  )
}
export function help() {
  return frame(
    '运营指南',
    `<div class="guide"><h3>1　处理待办</h3><p>从概览进入内容、企业和举报队列。查看原文及企业资料后选择处理动作。驳回原因会展示给申请人。待审队列按最近一次提交时间从早到晚排列。勾选多条后可统一处理，已变化的记录将单独提示。</p>
 <h3>2　核实举报</h3><p>处理举报时可以勾选联动下架。分别填写举报回执与下架说明，内部记录不对会员展示。内容作者可以发起一次申诉，在「申诉复核」核对材料后处理。</p>
 <h3>3　控制权限</h3><p>负责人可管理平台规则并查看各岗位信息。运营专员可处理会员、核验、内容、举报及申诉，跟进采购与物流。审核员处理内容、评论、举报及申诉。审计员查看汇总及操作日志。</p>
 <h3>4　跟进业务</h3><p>查看无有效报价、报价今天到期和到期跟进的采购与物流询价。保存记录后由你接手，填写下次日期可预约提醒，留空表示完成本次跟进。</p>\n <h3>5　处理工单</h3><p>负责人和运营专员可认领或接手。给会员的回复、解决说明与内部备注分开填写。会员可以确认关闭，也可以追问后重新进入处理队列。</p>\n <h3>6　管理平台规则</h3><p>负责人从「运营设置」查看公告、审核规则和设置版本。保存须先预览。恢复旧设置会生成新版本，不改写历史确认记录。</p>
 <h3>7　保护业务信息</h3><p>后台不展示会员私信、供货和运费报价明细、运输备注。日志中的操作时间为北京时间。演示环境数据均为模拟内容。</p></div>`,
  )
}
