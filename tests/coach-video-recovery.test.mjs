import test from 'node:test'
import assert from 'node:assert/strict'
import {recoveryAction} from '../lib/coaching/coach-video-recovery.mjs'
import {pilotAccountAllowed,productGate} from '../lib/coaching/coach-video-commerce.mjs'
const base={created_at:'2026-12-10T00:00:00Z',updated_at:'2026-12-10T00:00:00Z',provider_id:'abc12345'}
const at=minute=>Date.parse('2026-12-10T00:00:00Z')+minute*60000
test('uncertain submissions expire without retry; existing jobs only',()=>{
 assert.equal(recoveryAction({...base,status:'submitting'},at(14)),'none')
 assert.equal(recoveryAction({...base,status:'submitting'},at(15)),'release_unknown')
 assert.equal(recoveryAction({...base,status:'generating'},at(5)),'poll')
 assert.equal(recoveryAction({...base,status:'generating'},at(75)),'expire')
 assert.equal(recoveryAction({...base,status:'archiving'},at(3)),'none')
 assert.equal(recoveryAction({...base,status:'archiving'},at(4)),'archive')
 assert.equal(recoveryAction({...base,status:'deleting'},at(0)),'delete')
 assert.equal(recoveryAction({...base,status:'ready'},at(100)),'none')
})
test('pilot is exact-account only and recovery/privacy approvals fail closed',()=>{
 assert.equal(pilotAccountAllowed({},'owner'),false)
 assert.equal(pilotAccountAllowed({HH_COACH_VIDEO_PILOT_ACCOUNTS:'owner, other'},'owner'),true)
 assert.equal(pilotAccountAllowed({HH_COACH_VIDEO_PILOT_ACCOUNTS:'owner'},'own'),false)
 assert.equal(productGate({},at(0)),false)
})
