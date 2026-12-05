'use client'
import { useState } from 'react'
import styles from './my-coach-course-batch-review.module.css'
import { courseBatchCopy } from '@/lib/coaching/course-batch-review.mjs'

const labels = {
  en: ['Use original wording', 'Correct wording', 'Skip', 'Save review', 'Your correction'],
  ru: ['Сохранить исходную формулировку', 'Исправить', 'Пропустить', 'Сохранить проверку', 'Ваша формулировка'],
  es: ['Conservar las palabras originales', 'Corregir', 'Omitir', 'Guardar revisión', 'Tu corrección'],
}
export default function MyCoachCourseBatchReview({ prompt, locale, disabled, onReview, allowQuestionByQuestion=true }) {
  const [choices,setChoices]=useState(()=>prompt.fields.map(f=>({fieldId:f.fieldId,decision:'confirm'})))
  const words=labels[locale]||labels.en, copy=courseBatchCopy(locale)
  const update=(i,value)=>setChoices(previous=>previous.map((choice,j)=>j===i?value:choice))
  const mixed=choices.some(choice=>choice.decision!=='confirm')
  const invalid=choices.some((choice,i)=>choice.decision==='correct'&&(!choice.value?.trim()||choice.value.trim()===prompt.fields[i].quote))
  return <form className={styles.form} data-coach-batch-review onSubmit={event=>{
    event.preventDefault()
    if(!invalid&&!disabled)onReview(mixed?'review':'confirm',mixed?choices.map(choice=>
      choice.decision==='correct'?{...choice,value:choice.value.trim()}:choice):undefined)
  }}>
    <p>{copy.prompt}</p>
    {prompt.fields.map((field,i)=><fieldset key={field.fieldId} disabled={disabled}>
      <legend>{field.label}</legend><blockquote>{field.quote}</blockquote>
      <select aria-label={field.label} value={choices[i].decision} onChange={event=>{
        const decision=event.target.value
        update(i,{fieldId:field.fieldId,decision,...(decision==='correct'?{value:field.quote}:{})})
      }}>
        {['confirm','correct','skip'].map((value,n)=><option key={value} value={value}>{words[n]}</option>)}
      </select>
      {choices[i].decision==='correct'&&<label>{words[4]}<textarea maxLength={300} value={choices[i].value}
        onChange={event=>update(i,{...choices[i],value:event.target.value})}/></label>}
    </fieldset>)}
    <button type="submit" disabled={disabled||invalid}>{mixed?words[3]:copy.accept}</button>
    {allowQuestionByQuestion&&<button type="button" disabled={disabled} onClick={()=>onReview('individual')}>{copy.decline}</button>}
  </form>
}
