// Approved immutable asset references. Never invent a missing portrait or reuse another coach's.
import {CARMEN_REVIEW_MEDIA,CARMEN_REVIEW_ROOT} from './carmen-release-evidence.mjs'
import {CLEOPATRA_MOTION_MEDIA} from './cleopatra-release-evidence.mjs'
const asset=id=>{const a=CARMEN_REVIEW_MEDIA.find(m=>m.id===id);return Object.freeze({path:CARMEN_REVIEW_ROOT+a.file,sha256:a.sha256})}
export const COACH_MODULE_MOTION_MANIFESTS=Object.freeze({
 carmen:Object.freeze({poster:asset('anchor'),opening:asset('greeting'),listening:asset('listening')}),
 cleopatra:CLEOPATRA_MOTION_MEDIA
})
