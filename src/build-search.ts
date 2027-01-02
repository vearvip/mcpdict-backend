import { dbClient } from './database'
import { buildIndex } from './services/projection'
buildIndex(dbClient, process.argv[2] || undefined)
