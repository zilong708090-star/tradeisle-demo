// Each delta applies only to the immutable public catalog that was used to
// request it. Owner-only data is replaced, never copied from the last viewer.
const byId = (a, b) => a.id - b.id
const byDate = (a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : byId(a, b))
const newest = (a, b) => byDate(b, a)
const order = { users: byId, demoUsers: byId, listings: newest, comments: byDate }
function merge(rows, { put, drop }, sort) {
  if (!put.length && !drop.length) return rows
  const changed = new Map(rows.map((r) => [r.id, r]))
  for (const id of drop) changed.delete(id)
  for (const row of put) changed.set(row.id, row)
  return [...changed.values()].sort(sort)
}
export function combineSnapshot(catalog, { overlay, ...personal }) {
  const users = overlay.placeholders.length ? catalog.users.concat(overlay.placeholders) : catalog.users
  const id = personal.me?.id
  const paused = new Set(overlay.paused)
  let listings = catalog.listings
  if (id)
    listings = listings.map((l) =>
      l.authorId === id
        ? {
            ...l,
            moderationReason: overlay.reasons[l.id] || '',
            ...(paused.has(l.id) ? { partnerPaused: true } : {}),
          }
        : l,
    )
  if (overlay.drafts.length) listings = listings.concat(overlay.drafts).sort(newest)
  return { ...personal, users, listings, comments: catalog.comments, demoUsers: catalog.demoUsers }
}
export function decodeSnapshot(payload, previous, token) {
  const { catalog, patch, ...personal } = payload
  let data = catalog
  if (patch) {
    if (!previous || previous.token !== patch.base) throw Error('同步版本已变化，请重新加载')
    data = Object.fromEntries(
      Object.entries(order).map(([key, sort]) => [key, merge(previous.data[key], patch[key], sort)]),
    )
  }
  if (!data) return { ...payload, publicBase: null }
  return { ...combineSnapshot(data, personal), publicBase: { token, data } }
}
