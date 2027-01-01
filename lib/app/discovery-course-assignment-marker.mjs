// Pure marker; safe to import without loading curricula or Node crypto.
export const DISCOVERY_ASSIGNMENT_TAG='discovery-course-assignment-v1'
export const DISCOVERY_ASSIGNMENT_MARKER='HH_DISCOVERY_COURSE_ASSIGNMENT_V1'
export function isDiscoveryAssignmentEntry(entry){return Boolean(entry?.tags?.includes(DISCOVERY_ASSIGNMENT_TAG)||typeof entry?.text==='string'&&entry.text.startsWith(DISCOVERY_ASSIGNMENT_MARKER+'\n'))}
