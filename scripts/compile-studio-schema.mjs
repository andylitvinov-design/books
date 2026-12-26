// Build-time only. Compile the fixed schema without any draft or request data.
// Keep Ajv's standalone CommonJS output with build artifacts, outside Next's
// application sources. The browser imports it only through the lazy form.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createPrecompiledValidator} from '@rjsf/validator-ajv8'
import compile from '@rjsf/validator-ajv8/compileSchemaValidators'
import {schema} from '../lib/coaching/studio-editable-schema.mjs'
import {studioSource} from '../lib/coaching/studio-standard-draft.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '../lib/coaching/scenario-modules/runtime-index.mjs'

const output=new URL('../build/studio-validators.generated.cjs',import.meta.url)
mkdirSync(new URL('.',output),{recursive:true})
compile(schema,fileURLToPath(output),{ajvOptionsOverrides:{ownProperties:true}})

// Exercise the emitted RJSF export and Ajv Unicode helper on each fresh build.
const {default:validators}=await import(output.href)
const validator=createPrecompiledValidator(validators,schema)
const draft=structuredClone(studioSource(rows[0]))
draft.slug='studio_schema_check'
draft.title.ru='🌿'.repeat(160)
assert.equal(validator.validateFormData(draft,schema).errors.length,0)
draft.title.ru+='а'
assert.ok(validator.validateFormData(draft,schema).errors.some(error=>error.name==='maxLength'))
