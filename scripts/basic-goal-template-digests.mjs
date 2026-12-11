import {createHash} from 'node:crypto'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
const releases=['clarity-20261204-goal','clarity-20261205-measured-goal']
const entries=authoredProtocolTemplates().filter(x=>releases.includes(x.template.releaseId))
if(entries.length!==6)throw Error('EXPECTED_SIX_EXACT_AUTHORED_TEMPLATES')
// Public editorial data only, never client rows or database credentials.
for(const {template:t} of entries)console.log('BASIC_GOAL_TEMPLATE_SHA256 '+t.sessionId+' '+t.releaseId+' '+t.schemaVersion+' '+createHash('sha256').update(canonicalJSON(t)).digest('hex'))
