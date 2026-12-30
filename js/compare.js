/**
 * @typedef {'CNY' | 'USD' | 'EUR'} QuoteCurrency
 * @typedef {'pending' | 'accepted' | 'declined' | 'withdrawn'} QuoteStatus
 *
 * @typedef {Object} QuoteInput
 * @property {string | number} id
 * @property {QuoteCurrency} currency
 * @property {number} amount
 * @property {number} transitDays
 * @property {string} validUntil - YYYY-MM-DD
 * @property {QuoteStatus} status
 *
 * @typedef {QuoteInput & {
 *   expired: boolean,
 *   selectable: boolean,
 *   lowest: boolean,
 *   fastest: boolean,
 * }} QuoteRow
 */

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const SUPPORTED_CURRENCIES = new Set(['CNY', 'USD', 'EUR'])

/**
 * Validate a strict calendar date string in YYYY-MM-DD format.
 * @param {unknown} value
 * @returns {value is string}
 */
function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) {
    return false
  }
  const [year, month, day] = value.split('-').map(Number)
  const utcDate = new Date(Date.UTC(year, month - 1, day))
  return (
    utcDate.getUTCFullYear() === year && utcDate.getUTCMonth() === month - 1 && utcDate.getUTCDate() === day
  )
}

/**
 * Check whether a numeric metric is finite and non-negative.
 * @param {unknown} value
 * @returns {value is number}
 */
function isValidMetric(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

/**
 * Compute comparison flags for freight quote rows without mutating inputs.
 *
 * @param {readonly QuoteInput[]} quotes
 * @param {string} today - Current date in YYYY-MM-DD format
 * @returns {QuoteRow[]}
 */
export function getQuoteRows(quotes, today) {
  if (!Array.isArray(quotes)) {
    throw new TypeError('quotes must be an array')
  }
  if (!isValidIsoDate(today)) {
    throw new RangeError('today must be a valid YYYY-MM-DD date string')
  }
  if (quotes.length === 0) {
    return []
  }

  /** @type {Array<{ quote: QuoteInput, expired: boolean, selectable: boolean }>} */
  const evaluated = quotes.map((quote) => {
    const expired =
      !isValidIsoDate(quote?.validUntil) ||
      quote.validUntil < today ||
      Boolean(quote?.etd && (!isValidIsoDate(quote.etd) || quote.etd < today))
    const selectable = !expired && quote?.status === 'pending'
    return { quote, expired, selectable }
  })

  // Legacy amounts without declared fee coverage stay visible but are not ranked.
  const prices = new Map()
  const times = new Map()
  const add = (map, key, value) => {
    if (!key || !isValidMetric(value) || value === 0) return
    const stat = map.get(key) || { count: 0, min: Infinity }
    stat.count++
    stat.min = Math.min(stat.min, value)
    map.set(key, stat)
  }
  for (const row of evaluated) {
    if (!row.selectable) continue
    const q = row.quote
    if (!freightScopes.includes(q.scope) || q.scope === '其他') continue
    row.timeKey = JSON.stringify([q.listingId, q.scope])
    add(times, row.timeKey, q.transitDays)
    const included = cleanFee(q.included)
    const excluded = cleanFee(q.excluded)
    if (!included || !excluded || !SUPPORTED_CURRENCIES.has(q.currency)) continue
    row.priceKey = JSON.stringify([q.listingId, q.scope, q.currency, included, excluded])
    add(prices, row.priceKey, q.amount)
  }
  const best = (stat, value) => Boolean(stat && stat.count >= 2 && stat.min === value)
  return evaluated.map(({ quote, expired, selectable, timeKey, priceKey }) => ({
    ...quote,
    expired,
    selectable,
    lowest: best(prices.get(priceKey), quote?.amount),
    fastest: best(times.get(timeKey), quote?.transitDays),
  }))
}

export const freightScopes = [
  '港到港',
  '门到门',
  '门到港',
  '港到门',
  '仓到仓',
  '机场到机场',
  '站到站',
  '其他',
]

// Conservatively match the declared fee items. Do not guess equivalence from synonyms.
function cleanFee(value) {
  if (typeof value !== 'string') return ''
  const items = value
    .normalize('NFKC')
    .split(/[、,；;\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
  if (!items.length || items.some((x) => /^(?:未注明|未说明|另议|待定|不详|其他|面议|[-—./]+)$/.test(x)))
    return ''
  return JSON.stringify(items.sort())
}
