'use client'
import {COACH_VOICE_KEYS,COACH_VOICE_DEFAULT} from '@/lib/coaching/coach-voice-preferences.mjs'
import styles from './my-coach-settings-dialog.module.css'
const copy={
 ru:{title:'Звучание голоса',note:'5 — оригинальный стиль. Сохраните изменения до нового голосового подключения. Темп и интонация — ориентиры Gemini; громкость регулируется в нативном аудио. Ритм медитации и запись приветствия не меняются.',reset:'Вернуть оригинальный голос',rows:[['Теплота','Сдержанно','Тепло'],['Энергичность','Спокойно','Энергично'],['Темп речи','Медленно','Быстро'],['Выразительность','Сдержанно','Выразительно'],['Громкость','Тише','Громче']]},
 en:{title:'Voice delivery',note:'5 is the original style. Save before a new voice connection. Pace and intonation guide Gemini; volume changes in native audio. Meditation timing and the recorded welcome stay unchanged.',reset:'Restore original voice',rows:[['Warmth','Reserved','Warm'],['Energy','Calm','Energetic'],['Pace','Slow','Fast'],['Expressiveness','Reserved','Animated'],['Volume','Quieter','Louder']]},
 es:{title:'Estilo de voz',note:'5 es el estilo original. Guarda antes de una nueva conexión. El ritmo y la entonación guían a Gemini; el volumen cambia en el audio nativo. La meditación y el saludo grabado no cambian.',reset:'Restaurar la voz original',rows:[['Calidez','Reservada','Cálida'],['Energía','Tranquila','Enérgica'],['Ritmo','Lento','Rápido'],['Expresividad','Reservada','Expresiva'],['Volumen','Más bajo','Más alto']]}
}
export default function CoachVoiceSettings({locale='en',values={},onChange,disabled=false}){
 const t=copy[locale]||copy.en
 return <section data-coach-voice-settings aria-label={t.title} className={styles.voicePanel}>
  <strong>{t.title}</strong><p className={styles.note}>{t.note}</p>
  {COACH_VOICE_KEYS.map((key,i)=>{
   const [label,low,high]=t.rows[i],value=values[key]??COACH_VOICE_DEFAULT
   return <label className={styles.skillRow} key={key}>
    <span className={styles.voiceEnds}><strong>{label}</strong><output>{value} / 10</output></span>
    <input aria-label={label} data-coach-voice-field={key} type="range" min="0" max="10" step="1" value={value} disabled={disabled||!onChange} onChange={e=>onChange({...values,[key]:Number(e.target.value)})}/>
    <span className={styles.voiceEnds}><small>{low}</small><small>{high}</small></span>
   </label>
  })}
  <button type="button" disabled={disabled||!onChange} onClick={()=>onChange({})}>{t.reset}</button>
 </section>
}
