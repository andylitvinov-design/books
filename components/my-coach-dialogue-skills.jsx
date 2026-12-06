'use client'
import {COACH_SKILL_KEYS,COACH_SKILL_BASE,COACH_SKILL_MODIFIERS,resolveCoachSkills} from '@/lib/coaching/coach-dialogue-skills.mjs'
const copy={
 en:{title:'Dialogue skills',note:'Adjust the style for this conversation. These are preferences, not clinical scores.',base:'Character',mode:'Format',reset:'Reset to character and format',labels:['Empathy','Emotional focus','Action orientation','Analytical focus','Resource focus','Imagery','Pace','Directness']},
 ru:{title:'Навыки диалога',note:'Настройте стиль текущего разговора. Это предпочтения, а не клинические оценки.',base:'Персонаж',mode:'Формат',reset:'Восстановить настройки персонажа и формата',labels:['Эмпатия','Фокус на эмоциях','Ориентация на действия','Аналитичность','Поиск ресурса','Образность','Темп','Прямота']},
 es:{title:'Habilidades de diálogo',note:'Ajusta el estilo de esta conversación. Son preferencias, no puntuaciones clínicas.',base:'Personaje',mode:'Formato',reset:'Restaurar personaje y formato',labels:['Empatía','Enfoque emocional','Orientación a la acción','Análisis','Recursos','Imaginación','Ritmo','Franqueza']}
}
export default function MyCoachDialogueSkills({locale='en',personaId,mode,overrides,onChange}){
 const t=copy[locale]||copy.en,values=resolveCoachSkills(personaId,mode,overrides)
 if(!values)return null
 const base=COACH_SKILL_BASE[personaId],mods=COACH_SKILL_MODIFIERS[mode]||COACH_SKILL_MODIFIERS.balanced
 return <details data-coach-dialogue-skills style={{marginBlock:'12px',padding:'12px',border:'1px solid currentColor',borderRadius:'12px'}}>
  <summary style={{cursor:'pointer',fontWeight:600}}>{t.title} · {mode==='relax'?'Relax Coach':mode==='money'?'Money Coach':t.base}</summary>
  <p>{t.note}</p>
  {COACH_SKILL_KEYS.map((key,i)=><label key={key} style={{display:'grid',gap:'4px',marginBlock:'12px'}}>
    <span style={{display:'flex',justifyContent:'space-between',gap:'8px'}}><strong>{t.labels[i]}</strong><output>{values[key]} / 10</output></span>
    <input type="range" min="1" max="10" step="1" value={values[key]} onChange={event=>onChange({...overrides,[key]:Number(event.target.value)})}/>
    <small>{t.base}: {base[key]} · {t.mode}: {mods[key]>0?'+':''}{mods[key]}</small>
  </label>)}
  <button type="button" onClick={()=>onChange({})}>{t.reset}</button>
 </details>
}
