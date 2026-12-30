import { esc as e, icon as i } from '../js/core.js'
import { fmt, btn } from './views.js'
const fields = {
  registration: '原始注册配置（演示版不可用）',
  preReview: '发布前审核',
  announcement: '首页公告',
  supportEmail: '客服邮箱',
  termsUrl: '服务条款',
  privacyUrl: '隐私说明',
}
const switches = ['preReview', 'registration']
const human = (key, value) => (switches.includes(key) ? (value === '1' ? '开启' : '关闭') : value || '留空')
export function desiredSettings(data) {
  return Object.fromEntries(
    Object.keys(fields).map((k) => [k, switches.includes(k) ? (data[k] ? '1' : '0') : data[k]?.trim() || '']),
  )
}
export function previewSettings(result, values, restoreId, bump) {
  const {
    settings,
    history: [current],
  } = result
  const changed = Object.keys(fields).filter((k) => settings[k] !== values[k])
  if (!changed.length && !bump) throw Error('设置没有变化')
  const rulesChanged = bump || changed.includes('termsUrl') || changed.includes('privacyUrl')
  const rows = changed
    .map(
      (k) =>
        `<div class="diff-item"><b>${fields[k]}</b><s>${e(human(k, settings[k]))}</s><strong>${e(human(k, values[k]))}</strong></div>`,
    )
    .join('')
  const msg = changed.includes('preReview')
    ? values.preReview === '0'
      ? '关闭后，新发布可直接公开。原有待审及被驳回的内容仍需审核。'
      : '新发布和编辑须审核通过才公开。'
    : ''
  const policy = rulesChanged
    ? `规则版本将变为第 ${current.policy + 1} 版。${values.termsUrl || values.privacyUrl ? '新会员注册须勾选确认。' : '前台不再展示规则确认框。'}现有会员的历史记录不会改变。`
    : ''
  return `<form data-submit="publish-settings" class="stack"><p>${restoreId ? `将 V${restoreId} 的配置重新发布` : `当前版本 V${current.id}`}，确认后立即生效。</p>
 <div class="diff-list">${rows}</div>
 ${msg ? `<p class="callout caution">${msg}</p>` : ''}${policy ? `<p class="callout">${policy}</p>` : ''}
 <label class="field"><span>变更说明</span><input name="reason" maxlength="200" placeholder="可选，说明调整原因，供其他负责人核对"></label>
 <div class="tail">${btn('close', '返回')}<button type="submit" class="btn primary">确认${restoreId ? '恢复' : '发布'}</button></div></form>`
}
export function releaseList(history) {
  return `<section class="panel version-panel"><div class="panel-head"><h2>设置变更记录</h2><span class="hint">最近 12 版 · 北京时间</span></div>
 ${history
   .map(
     ({ id, createdAt, actor, reason, snapshot, restoredFrom, policy }, idx) => `<details>
 <summary><b>V${id}</b><span>${e(reason)}${restoredFrom ? ' · 恢复自 V' + restoredFrom : ''}</span><small>${fmt(createdAt)}</small></summary>
 <dl><dt>发布人</dt><dd>${e(actor)}</dd><dt>规则版本</dt><dd>第 ${policy} 版</dd>${Object.keys(fields)
   .map((k) => `<dt>${fields[k]}</dt><dd>${e(human(k, snapshot[k]))}</dd>`)
   .join('')}</dl>
 ${idx ? btn('restore-settings', '对照并恢复', 'RotateCcw', 'btn small', id) : '<span class="tag approved">当前生效</span>'}
 </details>`,
   )
   .join('')}</section>`
}
