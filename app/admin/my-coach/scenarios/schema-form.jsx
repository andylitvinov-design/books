'use client'
import {useState} from 'react'
import Form from '@rjsf/core'
import styles from './schema-form.module.css'
import {createPrecompiledValidator} from '@rjsf/validator-ajv8'
import validators from '@/build/studio-validators.generated.cjs'
import {schema} from '@/lib/coaching/studio-editable-schema.mjs'

const validator=createPrecompiledValidator(validators,schema)
export function validStudioImport(source){
 return !validator.rawValidation(schema,source).errors
}
const fixed={'ui:options':{addable:false,removable:false,orderable:false}}
const short={ru:{'ui:title':'Русский'},en:{'ui:title':'English'},es:{'ui:title':'Español'}}
const long=Object.fromEntries(Object.entries(short).map(([code,opt])=>[code,{...opt,'ui:widget':'textarea'}]))
const uiSchema={
 'ui:options':{label:false},
 'ui:submitButtonOptions':{submitText:'Проверить и применить к черновику'},
 slug:{'ui:title':'Код сценария'},edition:{'ui:title':'Версия'},published:{'ui:widget':'hidden'},
 title:{...short,'ui:title':'Название'},description:{...long,'ui:title':'Описание'},
 stages:{...fixed,'ui:title':'Этапы',items:{'ui:title':'Этап',
   id:{'ui:readonly':true,'ui:title':'Код этапа'},label:{...short,'ui:title':'Название этапа'},
   fields:{...fixed,'ui:title':'Поля протокола',items:{'ui:title':'Поле',
     key:{'ui:readonly':true,'ui:title':'Код поля'},label:{...short,'ui:title':'Название поля'},
     question:{...long,'ui:title':'Вопрос'}
   }}
 }},
 interactions:{...fixed,'ui:readonly':true,'ui:title':'Связанные действия'}
}

// Keep edits local until both the closed form schema and existing Studio compiler
// accept the source. Only the existing Save action may request a new revision.
export default function SchemaForm({source,onApply,onCancel}){
 const [data,setData]=useState(source)
 const [error,setError]=useState('')
 return <section className={styles.schemaForm}>
  <h2>Проверка переводов и структуры</h2>
  <p>Проверьте три языка. Изменения сохраняются в базе только по кнопке «Сохранить черновик» в редакторе.</p>
  <button type="button" onClick={onCancel}>Вернуться без изменений</button>
  <Form schema={schema} validator={validator} formData={data} uiSchema={uiSchema}
   noHtml5Validate idPrefix="studio" focusOnFirstError
   experimental_defaultFormStateBehavior={{emptyObjectFields:'skipDefaults',arrayMinItems:{populate:'never'}}}
   onChange={({formData})=>{setError('');setData(formData)}}
   onError={()=>setError('Проверьте отмеченные поля. Обязательны все переводы и обычный текст без HTML.')}
   onSubmit={({formData})=>{
    try{onApply(formData)}
    catch{setError('Проверьте уникальность версии, порядок этапов и повторы вопросов.')}
   }}/>
  <p role="status">{error}</p>
 </section>
}
