// Tiny shared marker contract; ordinary Daybook does not load the V16 curriculum.
export const V16_ASSIGNMENT_TAG='sd-v16-assignment-v1',V16_ASSIGNMENT_MARKER='HH_SELF_DISCOVERY_V16_ASSIGNMENT_V1'
export function isV16AssignmentEntry(entry){
 return Boolean(entry?.tags?.includes(V16_ASSIGNMENT_TAG)||typeof entry?.text==='string'&&entry.text.startsWith(V16_ASSIGNMENT_MARKER+'\n'))
}
