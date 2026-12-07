'use client'
import {COACH_CHARACTER_FIELDS,coachCharacterOptions} from '@/lib/coaching/coach-character-preferences.mjs'
const copy={
 en:{title:'Character characteristics',note:'Choose the descriptions that best fit how you want this coach to communicate. Save together with the skills. The coach identity, voice and course remain unchanged.',labels:['Symbolic archetype','Communication style','Working manner','Coaching emphasis','Emotional tone','Typical optional question','Life philosophy','Key values','Role in dialogue','Signature expression'],base:'Original'},
 ru:{title:'Характеристики личности',note:'Выберите описания, которые лучше всего отражают желаемую манеру общения. Сохраните их вместе со скиллами. Личность, голос и программа коуча не меняются.',labels:['Символический архетип','Стиль общения','Способ работы','Основная направленность','Эмоциональный тон','Характерная необязательная реплика','Жизненная философия','Ключевые ценности','Роль в диалоге','Фирменная манера самовыражения'],base:'Исходное'},
 es:{title:'Características del personaje',note:'Elige las descripciones que mejor reflejan cómo quieres conversar con este coach. Guárdalas junto con las habilidades. La identidad, voz y programa no cambian.',labels:['Arquetipo simbólico','Estilo de comunicación','Forma de trabajo','Enfoque','Tono emocional','Pregunta típica opcional','Filosofía de vida','Valores principales','Rol en el diálogo','Expresión distintiva'],base:'Original'}
}
export default function CoachCharacterCharacteristics({personaId,locale='en',choices={},onChange,disabled=false}){
 const t=copy[locale]||copy.en
 return <section data-coach-characteristics aria-label={t.title} style={{marginBlock:'4px',display:'grid',gap:'6px'}}>
  <p data-coach-character-note>{({ru:'Выберите манеру общения. Голос и программа не меняются.',en:'Choose a communication style. Voice and course stay unchanged.',es:'Elige el estilo de comunicación. La voz y el programa no cambian.'})[locale]||'Choose a communication style. Voice and course stay unchanged.'}</p>
  {COACH_CHARACTER_FIELDS.map((field,i)=>{
   const options=coachCharacterOptions(personaId,field,locale)
   const value=choices[field]||personaId
   if(!options.length)return null
   return <label key={field} style={{display:'grid',gap:'3px',minWidth:0}}>
    <strong>{t.labels[i]}</strong>
    <select aria-label={t.labels[i]} data-coach-character-field={field} style={{width:'100%',minHeight:'44px',maxWidth:'100%',fontSize:'inherit'}} value={value} disabled={disabled||!onChange} onChange={event=>onChange({...choices,[field]:event.target.value})}>
     {options.map(option=><option key={option.id} value={option.id}>{option.id===personaId?t.base+': ':''}{option.text}</option>)}
    </select>
    <small>{options.find(option=>option.id===value)?.text}</small>
   </label>
  })}
 </section>
}
