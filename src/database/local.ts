import { join } from 'node:path'
export const dataDir = process.env.MCPDICT_DATA_DIR || '/data'
export function localDatabase(name: 'mcpdict.db' | 'wordlists.sqlite') {
  return join(dataDir, name)
}
