import 'server-only'
import {clarityCourseEnabled} from './clarity-course-access.js'
import {clarityRunLiveEnabled} from './clarity-course-runs.js'
import {geminiFreeLiveConfig} from '../coaching/gemini-live-free.mjs'

// A generic Live token cannot run a timed Clarity session. Its credential
// stays on the server and requires the owner-bound course relay and ledger.
export function clarityLiveRelayConfig(){
 if(!clarityCourseEnabled()||!clarityRunLiveEnabled())return null
 return geminiFreeLiveConfig(process.env)
}
