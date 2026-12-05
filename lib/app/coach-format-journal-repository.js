// Production server wrapper. No public route or client event admission.
import 'server-only'
import {transaction} from './database.js'
import {resolveProtocolTemplate} from './protocol-template-registry.js'
import {createCoachFormatJournalRepositoryCore} from './coach-format-journal-repository-core.mjs'
export function createCoachFormatJournalRepository(config,{authorizeRun}={}){
 return createCoachFormatJournalRepositoryCore(config,{authorizeRun,transaction,resolveTemplate:resolveProtocolTemplate})
}
