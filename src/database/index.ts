import { Database } from 'bun:sqlite'
import { localDatabase } from './local'
export const dbClient = new Database(localDatabase('mcpdict.db'), {
  readonly: true,
})
