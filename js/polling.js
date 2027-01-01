// One outstanding read per page. The timeout is for background reads only.
// Explicit actions still use their own request and are never replayed here.
export function startPolling(
  { every, run, onError, onOffline, timeout = 15000, localOnly = false },
  { win = window, doc = document, random = Math.random } = {},
) {
  let timer,
    active,
    pending = false,
    failures = 0,
    stopped = false
  // Already loaded Pages demos synchronize through IndexedDB without a connection.
  let offline = !localOnly && win.navigator?.onLine === false
  const paused = () => stopped || doc.hidden || offline
  function clear() {
    win.clearTimeout(timer)
    timer = undefined
  }
  function schedule(delay) {
    clear()
    if (paused() || active) return
    // Spread both the initial checks and subsequent retries. At the cap the
    // delay still varies from 40 to 60 seconds.
    const base = Math.min(50000, every * 2 ** failures)
    timer = win.setTimeout(tick, delay ?? Math.round(base * (0.8 + random() * 0.4)))
  }
  async function tick() {
    clear()
    if (paused()) return
    if (active) {
      pending = true
      return
    }
    const controller = new AbortController()
    active = controller
    let expired = false
    const deadline = win.setTimeout(() => {
      expired = true
      controller.abort()
    }, timeout)
    try {
      const result = await run(controller.signal)
      if (expired) throw Error('同步超时')
      if (!controller.signal.aborted && result !== false) failures = 0
    } catch (err) {
      if (!controller.signal.aborted || expired) {
        failures = Math.min(5, failures + 1)
        pending = false
        onError?.(err)
      }
    } finally {
      win.clearTimeout(deadline)
      active = undefined
      const again = pending
      pending = false
      schedule(again ? 0 : undefined)
    }
  }
  function interrupt() {
    pending = false
    active?.abort()
  }
  function wake() {
    if (active) pending = true
    else schedule(0)
  }
  function visibility() {
    if (paused()) {
      clear()
      interrupt()
    } else tick()
  }
  function disconnected() {
    offline = true
    visibility()
    onOffline?.()
  }
  function connected() {
    offline = false
    failures = 0
    if (active) pending = true
    else schedule(Math.round(random() * 400))
  }
  function restored(event) {
    if (event.persisted) visibility()
  }
  function stop() {
    stopped = true
    clear()
    interrupt()
    doc.removeEventListener('visibilitychange', visibility)
    win.removeEventListener('offline', disconnected)
    win.removeEventListener('online', connected)
    win.removeEventListener('pageshow', restored)
  }
  doc.addEventListener('visibilitychange', visibility)
  if (!localOnly) {
    win.addEventListener('offline', disconnected)
    win.addEventListener('online', connected)
  }
  win.addEventListener('pageshow', restored)
  if (offline) onOffline?.()
  schedule()
  return { interrupt, wake, stop }
}

// Navigation may finish before a write is acknowledged. Refresh the new
// screen, but never replay the action or hand its result to another view.
export async function checkedWrite(send, current, refresh) {
  const value = await send()
  if (current()) return value
  try {
    await refresh()
  } catch {
    // The write was acknowledged already, even if the subsequent reload failed.
  }
  throw Error(
    value.code
      ? '页面已切换，操作已完成。一次性凭据未显示，请在原页面重新签发。'
      : '操作已完成，页面已切换。请核对最新记录，无需再次提交。',
  )
}
