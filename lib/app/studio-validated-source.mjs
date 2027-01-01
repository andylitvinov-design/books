// Server-side validation of the editable subset. The existing compiler still
// decides revision identity, ordering, duplicate questions and references.
import Ajv from 'ajv'
import {schema} from '../coaching/studio-editable-schema.mjs'
import {checkStudioSource as compile} from '../coaching/studio-standard-draft.mjs'

const valid=new Ajv({ownProperties:true,strict:true}).compile(schema)
export function checkStudioSource(source,existing){
 if(!valid(source))throw Error('invalid_source')
 return compile(source,existing)
}
