// Server-side validation of the current owner-authored correction note.
// This is a source locator, not a memory grant or a clinical conclusion.
import {createHash} from 'node:crypto'
import {AppError} from '../assessments/contracts.js'
import {correctionScope,readCorrectionHistory} from './protocol-correction-history.mjs'
import {protocolCorrectionKey,protocolCorrectionIdFromDigest} from './protocol-correction-link.mjs'

export function protocolCorrectionHandoff(entry,history=entry?.correctionHistory){
 const tag=correctionScope(entry)
 // Validate the server-owned history envelope but never project its values.
 readCorrectionHistory(entry,history)
 if(!tag)return false
 const originalId=tag.slice(3)
 const exactId=protocolCorrectionIdFromDigest(createHash('sha256').update(protocolCorrectionKey(originalId),'utf8').digest())
 if(entry.id!==exactId||entry.tags.length!==1||!['en','ru','es'].includes(entry.locale)||
    !Number.isSafeInteger(entry.revision)||entry.revision<1||typeof entry.text!=='string'||!entry.text.trim())
  throw new AppError('DAYBOOK_COACH_SOURCE_UNAVAILABLE',404)
 return true
}
