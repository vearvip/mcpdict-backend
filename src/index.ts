// Same-origin, read-only production API. No updater, filesystem browser or local login routes.
import { Elysia } from 'elysia'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { dataDir } from './database/local'
import { enablePersonalSearch } from './services/personalSearch'
import { queryDialectInfos } from './services/dialect'
import { dialectRoutes } from './routes/dialect'
import { charRoutes } from './routes/char'
import { wordRoutes } from './routes/words'
import { referenceRoutes } from './routes/reference'
import { trial as tableRoutes } from './trial'
import { online } from './online'

import {initializeSearch} from './services/searchExecutor'
enablePersonalSearch()
initializeSearch()
const state = queryDialectInfos()
const flags = JSON.parse(readFileSync(join(dataDir,'flags.json'), 'utf8'))
if (!state.dialectNames.length || !Array.isArray(flags.history) || !Array.isArray(flags.island))
  throw Error('Invalid dictionary snapshot')
const app = new Elysia()
  .state(state)
  .onAfterHandle(({response}) => response instanceof Response ? response : ({ success: true, data: response }))
  .onError(({code, error, set}) => {
    if (code === 'NOT_FOUND') {
      set.status = 404
      return { success:false, message:'未找到该接口' }
    }
    set.status = code === 'VALIDATION' || code === 'PARSE' ? 400 : 422
    const reason = String(error?.message ?? '')
    const safe = /^(请|未找到|暂时|暂无|只支持|当|单次|无法|正在|表格|读取失败|在线|版本|没有|不支持|GitHub 暂时)/.test(reason) &&
      reason.length < 100 && !/[\r\n]/.test(reason)
    return {success:false, message:safe ? reason : '请求无法处理，请检查查询条件或稍后重试。'}
  })
  .get('/health', () => ({release:'R11f', queryRevision:116, points:state.dialectNames.length}))
  .get('/flags', () => flags)
  .use(dialectRoutes)
  .use(charRoutes)
  .use(wordRoutes)
  .use(referenceRoutes)
  .use(tableRoutes)
  .use(online)
  .compile()

const server = Bun.serve({
  port: Number(process.env.PORT || 3000),
  hostname: process.env.MCPDICT_HOST || '127.0.0.1',
  idleTimeout: 120,
  maxRequestBodySize: 2 * 1024 * 1024,
  async fetch(request) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) return new Response('Not found', {status:404})
    if (request.method !== 'POST' && request.method !== 'GET')
      return new Response('', {status:405})
    if (request.method === 'POST' && request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
      return Response.json({success:false,message:'请使用 JSON'}, {status:415})
    url.pathname = url.pathname.slice(4)
    const response = await app.handle(new Request(url, request))
    response.headers.set('Cache-Control', 'no-store')
    response.headers.set('X-Content-Type-Options', 'nosniff')
    return response
  },
})
console.log('MCPDict R11f API', server.port, state.dialectNames.length)
