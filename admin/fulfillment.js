import { esc as e } from '../js/core.js'

export const shippingFilters = {
  awaiting: '采纳待接单',
  moving: '执行中',
  delivered: '送达待签收',
  received: '已签收',
  shippingStale: '超 48 小时未更新',
  unavailable: '跟进暂停',
}
const nodes = {
  accepted: '报价已采纳',
  requested: '货主已发起跟进',
  confirmed: '货代已接单',
  picked_up: '货代已接货',
  in_transit: '运输中',
  delivered: '已标记送达',
  received: '货主已签收',
}

export function fulfillment(summary, status) {
  const buttons = Object.entries(shippingFilters)
    .filter(([key]) => key !== 'unavailable' || summary[key] || status === key)
    .map(
      ([key, label]) =>
        `<button class="tab ${status === key ? 'selected' : ''}" data-op="tab" type="button" data-id="${key}" aria-pressed="${status === key}">${label} <b>${summary[key]}</b></button>`,
    )
    .join('')
  return `<section class="panel shipping-panel" aria-label="运输履约">
    <div><h3>运输履约</h3>${buttons}</div>
    <p class="hint">仅统计已采纳订单。按双方手动记录汇总，超过 48 小时未更新仅提示跟进，不代表延误。已签收、暂停或缺少时间的订单不计入提醒。</p>
  </section>`
}

export function shipmentTag(r, fmt) {
  if (!r.shipmentStage) return ''
  const date = r.shipmentAt ? fmt(r.shipmentAt).slice(5) : ''
  return `<small class="follow-date ${r.shipmentStale ? 'shipping-overdue' : ''}">${e(shippingFilters[r.shipmentStage])}${date ? ' · ' + date : ''}</small>`
}

export function fulfillmentInfo(r, fmt) {
  if (!r.shipmentStage) return {}
  if (r.shipmentStage === 'unavailable') return { 运输履约: '跟进暂停，暂不可发送提醒' }
  return {
    运输履约: shippingFilters[r.shipmentStage],
    最近节点: nodes[r.shipmentNode],
    节点时间: r.shipmentAt ? fmt(r.shipmentAt) + '（北京时间）' : '历史时间未记录',
    手动跟进: r.shipmentStale
      ? '超 48 小时未更新，仅提示核实进度，不代表实际延误。'
      : '由交易双方手动记录。实际进度和签收以承运方与收货凭证为准。',
  }
}

export function reminderPanel(r, fmt) {
  const p = r.reminder
  if (!p) return ''
  const target = e(p.role)
  if (p.sentAt)
    return `<p class="hint shipping-sent">已于 ${fmt(p.sentAt)} 向${target}发送本阶段提醒，同一阶段仅发送一次。</p>`
  if (p.limited)
    return `<p class="hint shipping-sent">${target}近期收到过提醒，已暂停发送。同一会员 24 小时内同单限 1 次，所有单合计最多 3 次。</p>`
  return `<details class="shipping-reminder">
    <summary>提醒${target} <span>预览站内提醒</span></summary>
    <form data-submit="reminder" class="stack">
      <p class="callout">${e(p.label)}<br>${r.kind === 'demand' ? '采购需求' : '物流询价'} #${r.id}</p>
      <p class="hint">仅发送以上站内提醒。同单每阶段限一次，同一会员 24 小时内同单限一次、全部合计最多三次。发送后将写入操作日志。</p>
      <label><input name="confirmed" type="checkbox" required> 已核对业务单及收件人，确认向${target}发送</label>
      <button type="submit" class="btn primary">确认发送站内提醒</button>
    </form>
  </details>`
}
