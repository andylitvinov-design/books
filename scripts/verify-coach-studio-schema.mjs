// Local Studio authoring experiment. No network, admin session, database or runtime registration.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmdirSync,unlinkSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join,resolve} from 'node:path'
import {checkStudioSource,studioSource} from '../lib/coaching/studio-standard-draft.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '../lib/coaching/scenario-modules/runtime-index.mjs'
import {schema} from './helpers/coach-studio-qa-schema.mjs'

assert.ok(process.env.HH_STUDIO_QA_DIR,'Use the isolated install documented in coach-local-qa-7034.md')
const root=resolve(process.env.HH_STUDIO_QA_DIR)
const require=createRequire(join(root,'package.json'))
for(const [name,version] of Object.entries({
  '@rjsf/core':'6.11.1','@rjsf/utils':'6.11.1','@rjsf/validator-ajv8':'6.11.1',
  ajv:'8.20.0',react:'19.2.5','react-dom':'19.2.5'
})){
  assert.equal(JSON.parse(readFileSync(join(root,'node_modules',name,'package.json'),'utf8')).version,version)
}
const {createElement}=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const Form=require('@rjsf/core').default
const {createPrecompiledValidator}=require('@rjsf/validator-ajv8')
const compile=require('@rjsf/validator-ajv8/compileSchemaValidators').default
const Ajv=require('ajv')
const validate=new Ajv({strict:true,ownProperties:true}).compile(schema)
// Precompile only the fixed schema, never data submitted by an author.
const folder=mkdtempSync(join(root,'verify-studio-'))
const file=join(folder,'validators.cjs')
try{
  compile(schema,file)
  const validator=createPrecompiledValidator(require(file),schema)
  function preview(data){
    assert.ok(validate(data))
    assert.equal(validator.validateFormData(data,schema).errors.length,0)
    return checkStudioSource(data,rows)
  }
  assert.ok(rows.length)
  for(const row of rows){
    const draft={...studioSource(row),slug:'studio_local_probe'}
    assert.equal(preview(draft).id,'module_studio_local_probe_v1')
    const form=renderToStaticMarkup(createElement(Form,{schema,validator,formData:draft,disabled:true}))
    assert.match(form,/studio_local_probe/)
    for(const patch of [
      d=>delete d.title.ru,d=>delete d.published,d=>d.published=true,d=>d.edition=0,
      d=>d.price=0,d=>d.voice='unapproved',d=>d.script='void 0',
      d=>d.stages[1].label.en='<em>test</em>',d=>d.description.en='javascript:void(0)',
      d=>d.stages[0].fields[0].url='https://example.invalid'
    ]){
      const data=structuredClone(draft)
      patch(data)
      assert.equal(validate(data),false)
      assert.ok(validator.validateFormData(data,schema).errors.length)
    }
    // The existing compiler owns revision identity, stage order and references.
    assert.throws(()=>preview({...draft,slug:row.slug,edition:row.edition}),/version/)
    assert.throws(()=>preview({...draft,stages:draft.stages.toReversed()}),/STANDARD_SCENARIO_INVALID/)
  }
  console.log('Studio schema, form and compiler verified for '+rows.length+' source templates')
}finally{
  try{unlinkSync(file)}catch(error){if(error.code!=='ENOENT')throw error}
  rmdirSync(folder)
}
