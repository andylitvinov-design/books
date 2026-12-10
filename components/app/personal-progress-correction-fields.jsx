'use client'
import {readProgressEvent,progressEventCorrection,progressEventReadable,SKILL_LEVELS} from '@/lib/app/personal-progress-events.mjs'
const copy={en:{value:'Correct rating',level:'Correct self-assessment',minutes:'Minutes (optional)',usefulness:'Usefulness (optional)',empty:'Not recorded',invalid:'This record is not valid. You can remove it from your journal.'},ru:{value:'Исправить оценку',level:'Исправить самооценку навыка',minutes:'Минуты (необязательно)',usefulness:'Полезность (необязательно)',empty:'Не записано',invalid:'Некорректная запись. Её можно удалить из дневника.'},es:{value:'Corregir valoración',level:'Corregir autoevaluación',minutes:'Minutos (opcional)',usefulness:'Utilidad (opcional)',empty:'No registrado',invalid:'Registro no válido. Puedes eliminarlo del diario.'}}
export default function PersonalProgressCorrectionFields({draft,locale,disabled,onChange}){
 const lang=copy[locale]?locale:'en',t=copy[lang],e=readProgressEvent(draft)
 if(!e)return <p role="alert">{t.invalid}</p>
 if(e.type==='coaching-effect')return <p style={{whiteSpace:'pre-wrap'}}>{progressEventReadable(draft,lang)}</p>
 function change(key,raw){const value=raw===''?null:Number(raw),text=progressEventCorrection(draft,{[key]:value});if(text!==null)onChange(text)}
 const ratings=Array.from({length:11},(_,i)=>i)
 const select=(label,key,value,options,optional=false)=><label>{label}<select value={value??''} disabled={disabled} onChange={ev=>change(key,ev.target.value)}>{optional&&<option value="">{t.empty}</option>}{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
 return <><p>{progressEventReadable(draft,lang)}</p>
 {e.type==='express-target'?select(t.value,'value',e.value,ratings.map(n=>[n,n+'/10']),true):e.type==='checkin'?select(t.value,'value',e.value,ratings.map(n=>[n,n+'/10'])):e.type==='skill'?select(t.level,'level',e.level,SKILL_LEVELS.map((l,i)=>[i+1,l[lang]])):<>{select(t.minutes,'minutes',e.minutes,Array.from({length:240},(_,i)=>[i+1,i+1]),true)}{select(t.usefulness,'usefulness',e.usefulness,ratings.map(n=>[n,n+'/10']),true)}</>}
 </>
}
