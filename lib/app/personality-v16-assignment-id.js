import 'server-only'
import {createHash} from 'node:crypto'
import {requireUUID} from '../assessments/contracts.js'
export function v16AssignmentId(owner){
 requireUUID(owner)
 const bytes=createHash('sha256').update('hh:self-discovery:v16:assignment:'+owner).digest().subarray(0,16)
 bytes[6]=(bytes[6]&15)|128
 bytes[8]=(bytes[8]&63)|128
 const s=bytes.toString('hex')
 return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join('-')
}
