import { icon } from '../js/core.js'

const columns = [
  ['members', '新增会员', '新增'],
  ['demand', '新增采购', '新增'],
  ['freight', '新增询价', '新增'],
  ['offers', '供货报价提交', '报价'],
  ['quotes', '物流报价提交', '报价'],
  ['selected', '采购选定', '履约'],
  ['accepted', '运价采纳', '履约'],
  ['received', '确认收货', '履约'],
  ['tickets', '新增工单', '工单'],
  ['closed', '确认关闭', '工单'],
]
const groups = [...new Set(columns.map((c) => c[2]))]
const beijing = (iso) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(new Date(iso))
function date(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Error('简报日期格式有误，请重新查询')
  return value
}
function count(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw Error('简报数据异常，请重新查询')
  return value
}

// Only whitelisted, typed aggregate values can reach this export. No raw query
// objects, arbitrary labels or user-controlled strings are serialized.
export function briefCsv({ rows, totals, generatedAt }) {
  const header = ['日期（北京时间，截至 ' + beijing(generatedAt) + '）', ...columns.map((c) => c[1])]
  const values = (r) => columns.map(([key]) => count(r[key]))
  const lines = [header, ...rows.map((r) => [date(r.day), ...values(r)]), ['合计', ...values(totals)]]
  return '\uFEFF' + lines.map((line) => line.join(',')).join('\r\n') + '\r\n'
}

export function exportBrief(report) {
  const text = briefCsv(report)
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `贸屿运营简报_${report.rows[0].day}_${report.rows.at(-1).day}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

export function briefView({ rows, totals, generatedAt, days }) {
  const tabs = [7, 14, 30]
    .map(
      (n) =>
        `<button type="button" data-op="brief" data-id="${n}" aria-pressed="${days === n}">近 ${n} 天</button>`,
    )
    .join('')
  const mobile = groups
    .map(
      (name, i) =>
        `<label><input type="radio" name="brief-column" value="${i}" ${i === 0 ? 'checked' : ''}><span>${name}</span></label>`,
    )
    .join('')
  function cells(r) {
    return columns
      .map(([key, label, g]) => `<td data-bgroup="${groups.indexOf(g)}">${count(r[key])}</td>`)
      .join('')
  }
  const heads = columns
    .map(
      ([, label, g]) =>
        `<th scope="col" data-bgroup="${groups.indexOf(g)}">${label.slice(0, -2)}<br>${label.slice(-2)}</th>`,
    )
    .join('')
  return `<div class="brief-toolbar">
     <div class="brief-days" role="group" aria-label="统计天数">${tabs}</div>
     <button type="button" data-op="export-brief" class="btn primary">${icon('Download', 16)}导出 CSV</button>
   </div>
   <p class="brief-range">${date(rows[0].day)} 至 ${date(rows.at(-1).day)} <span>北京时间 · 截至今日 ${beijing(generatedAt).slice(-8)}</span></p>
   <div class="brief-groups" role="group" aria-label="指标分组">${mobile}</div>
   <div class="brief-scroll" tabindex="0" role="region" aria-label="按日汇总，日期从近到远">
     <table aria-label="运营简报每日数据">
       <thead><tr><th scope="col">日期</th>${heads}</tr><tr><th scope="row">合计</th>${cells(totals)}</tr></thead>
       <tbody>${[...rows]
         .reverse()
         .map((r) => `<tr><th scope="row">${date(r.day)}</th>${cells(r)}</tr>`)
         .join('')}</tbody>
     </table>
   </div>
   <div class="brief-rules">
     <b>统计口径</b>
     <p>按北京时间自然日汇总，含今天。新增按首次创建计数，含待审和驳回，编辑不重复计数。报价每次提交均计入，含撤回与重报。</p>
     <p>选定和采纳按决定时间计数，收货按货主确认，关闭按会员确认。升级前已删除的发布和缺少原始时间的事件不追溯。CSV 仅含每日汇总及合计。</p>
   </div>`
}
