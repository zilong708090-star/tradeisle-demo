import { demoImage } from './core.js'
import { freightScopes } from './compare.js'
import {
  s,
  ui,
  esc,
  serviceLinks,
  icon,
  kinds,
  signs,
  createLabels,
  user,
  item,
  ago,
  avatar,
  empty,
  button,
  iconBtn,
  route,
  options,
  topics,
  categories,
  modes,
  roles,
  currencies,
  api,
} from './core.js'
export function dialog(title, body, cls = '', back = '') {
  return `<div class="dialog-box ${cls}"><div class="dialog-head">${back}<h2 id="dialog-title">${esc(title)}</h2>${iconBtn('close', '关闭', 'X', '', 'iconbtn', '', 21)}</div><div class="dialog-content">${body}</div></div>`
}
const wrap = (name, label, field, required = true, cls = '') =>
  `<label class="field ${cls}"><span>${esc(label)}${required ? '<i> *</i>' : ''}</span>${field}</label>`
export function input(name, label, value, placeholder = '', attrs = '', required = true, cls = '') {
  return wrap(
    name,
    label,
    `<input name="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${attrs} ${required ? 'required' : ''}>`,
    required,
    cls,
  )
}
export function textarea(name, label, value, placeholder, limit, rows = 4, required = true) {
  return wrap(
    name,
    label,
    `<textarea rows="${rows}" name="${name}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''} maxlength="${limit}">${esc(value)}</textarea>`,
    required,
    'wide',
  )
}
const select = (name, label, value, opts) =>
  wrap(name, label, `<select name="${name}" required>${options(opts, value)}</select>`)
const date = (name, label, value) =>
  input(name, label, value, '', `type="date" min="${s.today}" max="9999-12-31"`)
export const submit = (label, ico = '') =>
  `<button class="btn primary" type="submit">${ico ? icon(ico, 17) : ''}${label}</button>`
function upload(url) {
  return `<div class="wide uploader">
 <label class="upload-label"><input type="file" accept="image/jpeg,image/png,image/webp" id="image-file"><span>${icon('ImagePlus', 22)} 添加图片</span></label>
 <input type="hidden" value="${esc(url)}" name="image">
 <span id="img-preview" ${url ? '' : 'hidden'}><img alt="预览" ${url ? `src="${esc(demoImage(url))}"` : ''}>${iconBtn('removePic', '移除图片', 'X')}</span>
 <small>可选，支持 JPG、PNG 或 WebP<br>图片会压缩并保存在此浏览器</small></div>`
}
export function choices() {
  return dialog(
    '发布信息',
    `<div class="choices">${Object.keys(kinds)
      .map(
        (k) =>
          `<button data-act="compose" data-id="${k}"><img src="./assets/${k}.svg" width="42" height="42" alt="">${createLabels[k]}</button>`,
      )
      .join('')}</div>`,
    'narrow',
  )
}
export function compose(k, l = {}) {
  const freight = k === 'freight',
    supply = k === 'supply',
    post = k === 'post'
  const title = { freight: '货物名称', supply: '产品名称', demand: '需求标题', post: '话题标题' }[k]
  const hints = {
    freight: '例如 太阳能光伏组件',
    supply: '例如 5kW 家用混合逆变器',
    demand: '需要采购什么产品？',
    post: '想和同行讨论什么？',
  }
  const desc = {
    freight: '写明包装、货物属性、费用范围、贸易条款和期望时效。',
    supply: '介绍产品规格、定制选项、交期和报价条款。',
    demand: '说明规格、包装、交货要求和期望的报价条款。',
    post: '分享你的经验，或描述遇到的问题…',
  }
  const review = s.settings.preReview || ['rejected', 'pending'].includes(l.moderation)
  const subLabel =
    l.moderation === 'rejected' ? '重新提交审核' : review ? '提交审核' : l.id ? '保存修改' : '确认发布'
  const basic = input('title', title, l.title, hints[k], 'maxlength="120"', true, 'wide')
  const fields = freight
    ? input('origin', '起运地', l.origin, '例如 宁波港', 'maxlength="80"') +
      input('destination', '目的地', l.destination, '例如 洛杉矶港', 'maxlength="80"') +
      select('mode', '运输方式', l.mode, modes) +
      date('readyDate', '备货日期', l.readyDate) +
      wrap('scope', '期望费用范围', scopeSelect(l.scope), true, 'wide') +
      basic +
      input(
        'cargo',
        '货量 / 件重尺',
        l.cargo,
        '例如 1 × 40HQ，毛重 12 吨，48 m³',
        'maxlength="160"',
        true,
        'wide',
      )
    : basic +
      select('category', post ? '话题分类' : '产品分类', l.category, post ? topics : categories) +
      (post
        ? ''
        : input(
            'location',
            supply ? '发货地' : '目的国家或地区',
            l.location ?? (supply ? s.me.location : ''),
            supply ? '例如 深圳' : '例如 德国',
            'maxlength="80"',
            false,
          ) +
          input(
            'quantity',
            supply ? '最小起订量' : '采购数量',
            l.quantity,
            '例如 500 件',
            'maxlength="100"',
          ) +
          input('unit', '计价单位', l.unit, '例如 件、套、千克', 'maxlength="32"', false) +
          select('currency', '币种', l.currency, currencies) +
          input(
            'price',
            supply ? '供应单价' : '目标单价',
            l.price,
            '留空表示面议',
            'type="number" min="0.0001" step="0.0001" max="999999999999.9999"',
            false,
          ))
  return dialog(
    l.id ? '编辑' + kinds[k] : createLabels[k],
    `<form class="form-grid" data-form="listing" data-id="${l.id || ''}"><input type="hidden" name="kind" value="${k}">${review ? '<input type="hidden" name="requireReview" value="yes">' : ''}${l.id ? `<input type="hidden" name="editRevision" value="${l.revision}">` : ''}
 ${l.purchaseId ? `<input type="hidden" name="purchaseId" value="${l.purchaseId}"><p class="callout wide">已从采购 #${l.purchaseId} 带入品名、目的地和需求量，请核实包装、重量及体积。未带入供应商、报价和私信。公开询价前请确认可披露的内容。</p>` : ''}
 ${review ? `<div class="callout wide">${l.moderationReason ? '平台反馈　' + esc(l.moderationReason) + '<br>' : ''}提交后需经平台审核，审核通过后才会公开。</div>` : ''}
 ${fields}${k === 'demand' ? input('deadline', '报价截止日（北京时间）', l.deadline, '', 'type="date" min="' + s.today + '" max="9999-12-31"', false, 'wide') : ''}${textarea('description', post ? '正文' : '详细说明', l.description, desc[k], 6000, post ? 8 : 4)}
 ${freight ? '' : upload(l.image)}
 <div class="form-tail wide"><small>${freight ? '报价详情仅询价人和对应报价人可见。' : review ? '可在「我的发布」查看审核进度。' : '发布后，切换体验身份即可查看和询盘。'}</small>${submit(subLabel, l.id ? 'Check' : 'Send')}</div></form>`,
  )
}
const scopeSelect = (scope) =>
  `<select name="scope" required><option value="">请选择费用范围</option>${options(freightScopes, scope)}</select>`

export function quoteForm(l, prior = {}) {
  const copy = Boolean(prior.id)
  const earliest = l.readyDate > s.today ? l.readyDate : s.today
  return dialog(
    copy ? '复制并重新报价' : '提交物流报价',
    `<div class="summary">${route(l)}<p>${esc(l.mode)} · ${esc(l.cargo)} · ${esc(l.readyDate)} 备货</p><p>货主期望　${esc(l.scope || '未注明')}　·　${esc(l.title)}</p></div>
 <form class="form-grid" data-form="quote" data-id="${l.id}"><input type="hidden" name="listingRevision" value="${l.revision}">
 ${copy ? '<p class="callout wide">已复制原报价。请重新确认费用并填写起运日期和有效期。原报价会保留在历史记录中。</p>' : ''}
 ${select('currency', '币种', prior.currency || 'USD', currencies)}${input('amount', '运输总价', prior.amount, '按本单全部货量报价', 'type="number" min="0.01" max="999999999999.99" step="0.01"')}
 ${wrap('scope', '实际费用范围', scopeSelect(prior.scope || l.scope))}
 ${input('transitDays', '预计运输时效（天）', prior.transitDays, '例如 18', 'type="number" min="1" max="999" step="1"')}
 ${input('etd', '预计起运日（ETD）', '', '', 'type="date" min="' + earliest + '" max="9999-12-31"')}${date('validUntil', '报价有效至', '')}
 ${input('included', '总价已含', prior.included, '例如 海运费、起运港本地费', 'maxlength="240"', true, 'wide')}
 ${input('excluded', '总价不含', prior.excluded, '例如 目的港清关、派送。没有请填「无」', 'maxlength="240"', true, 'wide')}
 ${textarea('note', '班次及其他条件', prior.note, '可填写船司、截单时间、中转港、免箱期等。', 1200, 2, false)}
 <div class="form-tail wide"><small>有效期按北京时间计算，含截止当日，不能晚于预计起运日。</small>${submit('提交报价', 'Send')}</div></form>`,
    '',
    iconBtn('detail', '返回', 'ChevronLeft', l.id),
  )
}

export function switcher() {
  return dialog(
    '切换体验账号',
    `<p class="callout">以下均为虚构身份。切换账号可从买家、供应商或货代的视角查看同一笔业务，请勿录入真实信息。</p>
 <div class="demo-list">${s.demoUsers.map((u) => `<button class="user-line" data-act="demo" data-id="${u.id}">${avatar(u, 38)}<span><b>${esc(u.name)}</b><small>${esc(u.company)}</small></span><span class="pill">${esc(u.role)}</span>${u.id === s.me?.id ? icon('Check') : ''}</button>`).join('')}</div>`,
  )
}
export function help() {
  return dialog(
    '使用指南',
    `<section class="guide"><div class="ticket-guide">
 <a class="btn light small" href="#desk/tickets">${icon('Headset', 17)}客服工单</a>
 <span>提交问题、查看回复或补充说明</span></div><h3>找产品和买家</h3><p>在首页按关键词搜索，进入产品或采购详情后点击联系按钮。私信会自动附上当前商机。</p>
 <h3>采购与报价</h3><p>在采购需求详情提交报价，注明币种、单位、供货量、贸易条款及交期。采购商可在「采购报价」中比较同一需求的报价，选定意向供应商后需求将关闭，合同与付款由双方另行确认。报价明细仅供采购商和对应报价人查看。</p>
 <h3>采购转物流</h3><p>计价单位、供货量、币种和贸易条款一致时才比较最低单价。选定供货意向后，可从需求详情发起物流询价。请核对包装与重量，避免在公开的货物说明中透露私有报价。</p>
 <h3>发起物流询价</h3><p>填写起运地、目的地、货量和备货日期，选择期望费用范围。货代提交报价后，进入个人菜单的「物流报价」查看。仅在同一询价中比较范围一致的运输时效。币种和费用包含项、不含项也一致时，才标出该组最低价。撤回或过期后，可在原询价详情中复制报价并重新提交。</p>
 <h3>确认报价</h3><p>确认后会关闭该询价，其他待处理报价自动变为未采纳。此操作仅在站内记录选择，订舱、支付和签约需要双方另行办理。货代接单后可手工更新运输进度，货主在货物实际送达后确认收货。</p>
 <h3>企业认证与内容管理</h3><p>从个人菜单进入「企业认证」，提交一份示例申请，再到运营后台体验审核。需要审核的内容和修改意见会显示在「我的发布」。在发布详情中点击「举报此内容」可提交问题，在「我的举报」查看处理结果。如发布被下架，可从「我的发布」打开详情提交一次申诉。</p>
 <h3>交流与管理</h3><p>在外贸社区发帖或评论。点击头像管理发布、收藏和体验身份。有关联私信或报价的内容可以关闭，记录会保留。</p>
 ${serviceLinks()}
 ${s.demo ? `<p class="callout">人物、企业、图片和报价均为示例。数据仅保存在此浏览器，重置演示会清除你的改动。</p>${button('switch', '切换体验账号', 'Users')}` : ''}</section>`,
  )
}
export async function readPicture(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024)
    throw Error('请选择 15 MB 以内的 JPG、PNG 或 WebP 图片')
  const bitmap = await createImageBitmap(file).catch(() => {
    throw Error('无法读取这张图片，请重新选择')
  })
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height))
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.84)
}
