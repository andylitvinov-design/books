// Server-owned assignment IDs, separate from legacy Self Discovery V16.
import {createHash} from 'node:crypto'
import {requireUUID} from '../assessments/contracts.js'
import {discoveryCourseCatalog,DISCOVERY_COURSE_IDS} from './discovery-course-registry.mjs'
export const DISCOVERY_ASSIGNMENT_TAG='discovery-course-assignment-v1'
export const DISCOVERY_ASSIGNMENT_MARKER='HH_DISCOVERY_COURSE_ASSIGNMENT_V1'
export function discoveryAssignmentId(owner,courseId){
 requireUUID(owner)
 if(!discoveryCourseCatalog(courseId))throw Error('DISCOVERY_UNKNOWN_COURSE')
 const b=createHash('sha256').update('hh:discovery:assignment:'+courseId+':'+owner).digest().subarray(0,16)
 b[6]=(b[6]&15)|128;b[8]=(b[8]&63)|128
 const s=b.toString('hex');return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join('-')
}
export function discoveryAssignmentIds(owner){return DISCOVERY_COURSE_IDS.filter(id=>id!=='self-discovery').map(id=>discoveryAssignmentId(owner,id))}
export function isDiscoveryAssignmentEntry(entry){return Boolean(entry?.tags?.includes(DISCOVERY_ASSIGNMENT_TAG)||typeof entry?.text==='string'&&entry.text.startsWith(DISCOVERY_ASSIGNMENT_MARKER+'\n'))}
