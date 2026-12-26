// Build-time only. Compile the fixed schema without any draft or request data.
// Browsers use static code under the existing CSP.
import {fileURLToPath} from 'node:url'
import compile from '@rjsf/validator-ajv8/compileSchemaValidators'
import {schema} from '../lib/coaching/studio-editable-schema.mjs'

compile(schema,fileURLToPath(new URL('../app/admin/my-coach/scenarios/validators.generated.cjs',import.meta.url)))
