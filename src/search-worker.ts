import { dbClient } from './database'
import { literalPage } from './services/literal'
import { perSnapshot } from './services/personalSearch'
import { fingerprint, warmVerified } from './services/projection'

// Open the same read-only snapshot in a short-lived worker while this one
// decodes the index. No search may use the decoded data before verification.
function parallelDigest(): Promise<string> {
  return new Promise((resolve, reject) => {
    const verifier = new Worker(import.meta.url, { smol: true })
    const timer = setTimeout(() => finish(), 15000)
    function finish(hash?: string) {
      clearTimeout(timer)
      verifier.terminate()
      if (hash) resolve(hash)
      else reject(Error('校验线程不可用'))
    }
    verifier.onmessage = (e) => finish(e.data)
    verifier.onerror = () => finish()
    verifier.postMessage({ digest: true })
  })
}
let starting: Promise<void> | undefined
// One large dictionary page per worker. An eviction only changes work saved,
// never the page length. The client always receives a complete response.
const front = perSnapshot(() => ({ key: '', bytes: new Uint8Array() }))
self.onmessage = async ({ data: { id, query, preload, digest } }) => {
  if (digest) {
    self.postMessage(fingerprint(dbClient.filename))
    return
  }
  if (preload) {
    starting = warmVerified(dbClient, parallelDigest).catch(() => undefined)
    return
  }
  try {
    if (starting) await starting
    const cache =
      !query.after &&
      query.mapLabel === undefined &&
      !query.mapReadings &&
      !query.cachePoints?.length
        ? front(dbClient)
        : null
    const key = cache ? JSON.stringify(query) : ''
    if (cache && cache.key === key) {
      const bytes = cache.bytes.slice()
      self.postMessage({ id, bytes }, [bytes.buffer])
      return
    }
    // Encode once on the worker. Large pages otherwise have to be cloned
    // field by field before the listener can serialize the same rows again.
    const data = literalPage(dbClient, query)
    const bytes = new TextEncoder().encode(
      JSON.stringify({ success: true, data }),
    )
    if (
      cache &&
      bytes.length >= 1024 * 1024 &&
      bytes.length <= 6 * 1024 * 1024
    ) {
      cache.bytes = bytes.slice()
      cache.key = key
    }
    self.postMessage({ id, bytes }, [bytes.buffer])
  } catch (error) {
    self.postMessage({ id, error: String((error as Error).message) })
  }
}
