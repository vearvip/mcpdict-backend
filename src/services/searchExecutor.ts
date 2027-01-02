// The full column index is built only once. Small scopes have a separate
// language-posting worker, so an all-dialect scan cannot stall one table.
function createQueue(warm: boolean) {
  let serial = 0
  let worker: Worker | undefined
  const pending = new Map<
    number,
    { resolve: (page: any) => void; reject: (e: Error) => void }
  >()
  function start() {
    if (worker) return worker
    const file = import.meta.path.endsWith('.ts')
      ? '../search-worker.ts'
      : './search-worker.js'
    const instance = new Worker(new URL(file, import.meta.url).href, {
      smol: true,
    })
    worker = instance
    instance.onmessage = ({ data: { id, bytes, error } }) => {
      const p = pending.get(id)
      pending.delete(id)
      if (error) p?.reject(new Error(error))
      else
        p?.resolve(
          new Response(bytes, {
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          }),
        )
    }
    function stopped() {
      if (instance !== worker) return
      worker = undefined
      for (const p of pending.values())
        p.reject(new Error('查询服务已停止，请重试'))
      pending.clear()
      instance.terminate()
    }
    instance.onerror = stopped
    instance.addEventListener('close', stopped)
    if (warm) instance.postMessage({ preload: true })
    return instance
  }
  function run(query: unknown) {
    const executor = start()
    const id = ++serial
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject })
      try {
        executor.postMessage({ id, query })
      } catch (err) {
        pending.delete(id)
        reject(err)
      }
    })
  }
  return { start, run }
}
const full = createQueue(true),
  small = createQueue(false)
export const initializeSearch = full.start
export function searchPage(query: any) {
  const list = query?.dialectList
  const narrow =
    Array.isArray(list) &&
    list.length > 0 &&
    list.length <= 8 &&
    list.every((n) => typeof n === 'string' && /[\p{L}\p{N}]/u.test(n))
  return (narrow ? small : full).run(query)
}
