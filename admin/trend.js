const VIEW_HEIGHT = 218
const PAD_TOP = 16
const PAD_RIGHT = 22
const PAD_BOTTOM = 32
const MAX_X_LABELS = 7

const COLOR_LISTINGS = '#2563eb'
const COLOR_USERS = '#0dafa0'
const COLOR_GRID = '#e2e8f0'
const COLOR_BASELINE = '#cbd5e1'
const COLOR_TEXT = '#475569'
const COLOR_MUTED = '#94a3b8'
const COLOR_HALO = '#ffffff'
const GRADIENT_ID = 'tradeisle-trend-listings-area'
const FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'PingFang SC', 'Microsoft YaHei', sans-serif"

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function sanitizeDay(raw) {
  if (raw == null) return ''
  return String(raw)
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 32)
}

function formatShortDay(day) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (match) return `${match[2]}-${match[3]}`
  return day.slice(0, 10)
}

function toNonNegNumber(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) return 0
  return n
}

function formatValue(n) {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)))
}

function fmtCoord(n) {
  const rounded = Number(n.toFixed(2))
  return Object.is(rounded, -0) ? '0' : String(rounded)
}

function buildYScale(maxValue) {
  if (maxValue <= 0) {
    return { yMax: 4, ticks: [0, 1, 2, 3, 4] }
  }

  const targetIntervals = 4
  const rawStep = maxValue / targetIntervals
  const magnitude = 10 ** Math.floor(Math.log10(rawStep))
  const normalized = rawStep / magnitude

  let niceFactor
  if (normalized <= 1) {
    niceFactor = 1
  } else if (normalized <= 2) {
    niceFactor = 2
  } else if (normalized <= 2.5 && magnitude >= 10) {
    niceFactor = 2.5
  } else if (normalized <= 5) {
    niceFactor = 5
  } else {
    niceFactor = 10
  }

  const step = Math.max(1, Math.ceil(niceFactor * magnitude))
  const intervals = Math.max(2, Math.ceil(maxValue / step))
  const yMax = step * intervals

  const ticks = []
  for (let i = 0; i <= intervals; i += 1) {
    ticks.push(i * step)
  }

  return { yMax, ticks }
}

function pickXIndices(count, maxLabels = MAX_X_LABELS) {
  if (count <= 0) return []
  if (count <= maxLabels) {
    return Array.from({ length: count }, (_, i) => i)
  }
  return Array.from({ length: maxLabels }, (_, i) => Math.round((i * (count - 1)) / (maxLabels - 1)))
}

export function trendChart(rows) {
  const compact = typeof matchMedia === 'function' && matchMedia('(max-width:620px)').matches
  const VIEW_WIDTH = compact ? 360 : 700
  const list = Array.isArray(rows)
    ? rows.map((row) => ({
        day: sanitizeDay(row?.day),
        users: toNonNegNumber(row?.users),
        listings: toNonNegNumber(row?.listings),
      }))
    : []

  let maxListings = 0
  let maxUsers = 0
  for (const item of list) {
    if (item.listings > maxListings) maxListings = item.listings
    if (item.users > maxUsers) maxUsers = item.users
  }
  const maxValue = Math.max(maxListings, maxUsers)
  const { yMax, ticks } = buildYScale(maxValue)

  const padLeft = Math.max(42, String(yMax).length * 7 + 18)
  const plotWidth = VIEW_WIDTH - padLeft - PAD_RIGHT
  const plotHeight = VIEW_HEIGHT - PAD_TOP - PAD_BOTTOM
  const plotBottom = PAD_TOP + plotHeight

  const xForIndex = (index) => {
    if (list.length <= 1) return padLeft + plotWidth / 2
    return padLeft + (index / (list.length - 1)) * plotWidth
  }
  const yForValue = (val) => plotBottom - (val / yMax) * plotHeight

  const gridAndYAxis = ticks
    .map((tick) => {
      const y = fmtCoord(yForValue(tick))
      const isBase = tick === 0
      const lineAttrs = isBase
        ? `stroke="${COLOR_BASELINE}" stroke-width="1"`
        : `stroke="${COLOR_GRID}" stroke-width="1" stroke-dasharray="4 4"`
      return [
        `<line x1="${fmtCoord(padLeft)}" y1="${y}" x2="${fmtCoord(VIEW_WIDTH - PAD_RIGHT)}" y2="${y}" ${lineAttrs} />`,
        `<text x="${fmtCoord(padLeft - 10)}" y="${y}" text-anchor="end" dominant-baseline="central" fill="${COLOR_TEXT}" font-size="11">${tick}</text>`,
      ].join('')
    })
    .join('')

  const points = list.map((item, idx) => ({
    ...item,
    x: xForIndex(idx),
    listingsY: yForValue(item.listings),
    usersY: yForValue(item.users),
  }))

  const xIndices = pickXIndices(points.length, compact ? 5 : MAX_X_LABELS)
  const xAxisLabels = xIndices
    .map((idx) => {
      const pt = points[idx]
      const x = fmtCoord(pt.x)
      const shortDay = escapeXml(formatShortDay(pt.day))
      return [
        `<line x1="${x}" y1="${fmtCoord(plotBottom)}" x2="${x}" y2="${fmtCoord(plotBottom + 4)}" stroke="${COLOR_BASELINE}" stroke-width="1" />`,
        `<text x="${x}" y="${fmtCoord(plotBottom + 18)}" text-anchor="middle" fill="${COLOR_TEXT}" font-size="11">${shortDay}</text>`,
      ].join('')
    })
    .join('')

  let seriesMarkup = ''
  if (points.length === 0) {
    const cx = fmtCoord(padLeft + plotWidth / 2)
    const cy = fmtCoord(PAD_TOP + plotHeight / 2)
    seriesMarkup = `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" fill="${COLOR_MUTED}" font-size="12">暂无数据</text>`
  } else {
    const listingsLineD = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${fmtCoord(p.x)} ${fmtCoord(p.listingsY)}`)
      .join(' ')
    const usersLineD = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${fmtCoord(p.x)} ${fmtCoord(p.usersY)}`)
      .join(' ')

    const areaPath =
      points.length >= 2 && maxListings > 0
        ? `<path d="${listingsLineD} L${fmtCoord(points[points.length - 1].x)} ${fmtCoord(plotBottom)} L${fmtCoord(points[0].x)} ${fmtCoord(plotBottom)} Z" fill="url(#${GRADIENT_ID})" />`
        : ''

    const lines =
      points.length >= 2
        ? [
            `<path d="${listingsLineD}" fill="none" stroke="${COLOR_LISTINGS}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" />`,
            `<path d="${usersLineD}" fill="none" stroke="${COLOR_USERS}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" />`,
          ].join('')
        : ''

    const listingsDots = points
      .map((p) => {
        const overlapped = Math.abs(p.listingsY - p.usersY) < 0.5
        const r = overlapped ? '4.4' : '3.5'
        const tooltip = escapeXml(
          `${p.day || '-'} | 新发布 ${formatValue(p.listings)} / 新注册 ${formatValue(p.users)}`,
        )
        return `<circle cx="${fmtCoord(p.x)}" cy="${fmtCoord(p.listingsY)}" r="${r}" fill="${COLOR_LISTINGS}" stroke="${COLOR_HALO}" stroke-width="1.6"><title>${tooltip}</title></circle>`
      })
      .join('')

    const usersDots = points
      .map((p) => {
        const overlapped = Math.abs(p.listingsY - p.usersY) < 0.5
        const r = overlapped ? '2.4' : '3.5'
        const strokeAttr = overlapped ? '' : ` stroke="${COLOR_HALO}" stroke-width="1.6"`
        const tooltip = escapeXml(
          `${p.day || '-'} | 新发布 ${formatValue(p.listings)} / 新注册 ${formatValue(p.users)}`,
        )
        return `<circle cx="${fmtCoord(p.x)}" cy="${fmtCoord(p.usersY)}" r="${r}" fill="${COLOR_USERS}"${strokeAttr}><title>${tooltip}</title></circle>`
      })
      .join('')

    seriesMarkup = `${areaPath}${lines}<g>${listingsDots}${usersDots}</g>`
  }

  const ariaLabel = escapeXml(
    points.length > 0 ? `近${points.length}天新发布与新注册趋势图` : '新发布与新注册趋势图（暂无数据）',
  )

  return [
    `<svg viewBox="0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}" width="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${ariaLabel}" font-family="${FONT_FAMILY}">`,
    `<defs>`,
    `<linearGradient id="${GRADIENT_ID}" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0%" stop-color="${COLOR_LISTINGS}" stop-opacity="0.22" />`,
    `<stop offset="100%" stop-color="${COLOR_LISTINGS}" stop-opacity="0.01" />`,
    `</linearGradient>`,
    `</defs>`,
    `<g>${gridAndYAxis}</g>`,
    `<g>${xAxisLabels}</g>`,
    seriesMarkup,
    `</svg>`,
  ].join('')
}
