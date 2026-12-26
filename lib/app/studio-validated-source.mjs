// Server-side validation of the editable subset. The existing compiler still
// decides revision identity, ordering, duplicate questions and references.
import Ajv from 'ajv'
import {schema,forbiddenStudioText} from '../coaching/studio-editable-schema.mjs'
import {checkStudioSource as compile} from '../coaching/studio-standard-draft.mjs'

const ajv=new Ajv({ownProperties:true,strict:true})
const valid=ajv.compile(schema)
const draftText=ajv.compile({type:'string',not:forbiddenStudioText})

// The course normalizer owns the exact keys, lengths, prices and lesson pins.
// An in-progress course may still have blank translations.
export function checkStudioCourseDraft({title,description},drafts=[]){
 if(![...Object.values(title),...Object.values(description)].every(text=>draftText(text)))
  throw Error('invalid_course_text')
 // The import and preview already use the program compiler. Apply only the
 // shared closed schema here, including to drafts saved before this check.
 for(const {source} of drafts)if(!valid(source))throw Error('invalid_source')
}

export function checkStudioSource(source,existing){
 if(!valid(source))throw Error('invalid_source')
 return compile(source,existing)
}
