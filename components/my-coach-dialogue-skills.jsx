'use client'
import CoachCharacterCharacteristics from './coach-character-characteristics'
import {COACH_SKILL_BASE,COACH_SKILL_MODIFIERS,resolveCoachSkills} from '@/lib/coaching/coach-dialogue-skills.mjs'
import {COACH_SKILL_CATALOG,COACH_SKILL_KEYS,COACH_SKILL_GROUPS,coachSkillMeaning} from '@/lib/coaching/coach-skill-catalog.mjs'
const copy={
 en:{title:'Character & dialogue skills',note:'Adjust this character. Save once to apply the same settings in every future conversation with this character on your account. These are style preferences, not clinical scores.',base:'Character',mode:'Format',reset:'Reset current choices',save:'Save for all conversations',clear:'Delete saved preset',loading:'Loading saved settings…',error:'Could not load saved settings.',retry:'Retry',fallback:'Use defaults for this conversation',saved:'Saved privately.',cleared:'Saved preset deleted.',conflict:'Settings changed elsewhere. Reload before saving.',active:'Saved preset active',groups:['Connection & empathy','Reflection & creativity','Strategy & action','Resource practices','Delivery & voice']},
 ru:{title:'Личность и навыки диалога',note:'Настройте персонажа. Сохраните один раз, чтобы эти параметры применялись во всех следующих разговорах с этим персонажем в вашем аккаунте. Это предпочтения, а не клинические оценки.',base:'Персонаж',mode:'Формат',reset:'Сбросить текущие изменения',save:'Сохранить для всех разговоров',clear:'Удалить сохранённый профиль',loading:'Загружаем сохранённые настройки…',error:'Не удалось загрузить настройки.',retry:'Повторить',fallback:'Начать с базовыми настройками',saved:'Настройки сохранены приватно.',cleared:'Сохранённый профиль удалён.',conflict:'Настройки изменились в другом окне. Перезагрузите их.',active:'Сохранённый профиль активен',groups:['Контакт и эмпатия','Рефлексия и творчество','Стратегия и действия','Ресурсные практики','Манера речи']},
 es:{title:'Personalidad y habilidades',note:'Ajusta este personaje. Guarda una vez para aplicar estos valores en todas las conversaciones futuras con este personaje en tu cuenta. Son preferencias, no puntuaciones clínicas.',base:'Personaje',mode:'Formato',reset:'Restaurar cambios actuales',save:'Guardar para todas las conversaciones',clear:'Eliminar perfil guardado',loading:'Cargando ajustes…',error:'No se pudieron cargar los ajustes.',retry:'Reintentar',fallback:'Usar valores predeterminados',saved:'Guardado de forma privada.',cleared:'Perfil eliminado.',conflict:'Los ajustes cambiaron. Recarga antes de guardar.',active:'Perfil guardado activo',groups:['Conexión y empatía','Reflexión y creatividad','Estrategia y acción','Prácticas de recursos','Estilo y voz']}
}
export default function MyCoachDialogueSkills({locale='en',personaId,mode,overrides,onChange,preference}){
 const t=copy[locale]||copy.en,lang=copy[locale]?locale:'en',values=resolveCoachSkills(personaId,mode,overrides)
 if(!values)return null
 const base=COACH_SKILL_BASE[personaId],mods=COACH_SKILL_MODIFIERS[mode]||COACH_SKILL_MODIFIERS.balanced
 const disabled=!!preference&&(preference.status!=='ready'||preference.busy)
 return <details data-coach-dialogue-skills open={preference?.status==='error'||undefined} style={{marginBlock:'12px',padding:'12px',border:'1px solid currentColor',borderRadius:'12px'}}>
  <summary style={{cursor:'pointer',fontWeight:600}}>{t.title} · {mode==='relax'?'Relax Coach':mode==='money'?'Money Coach':t.base}</summary>
  <p>{t.note}</p>
  <p>{({ru:'Сохраните изменения до начала разговора. Несохранённые изменения не применяются.',en:'Save changes before starting a conversation. Unsaved edits do not apply.',es:'Guarda los cambios antes de empezar. Los cambios no guardados no se aplican.'})[lang]}</p>
  {preference?.status==='loading'&&<p role="status">{t.loading}</p>}
  {preference?.status==='error'&&<p role="alert">{t.error} <button type="button" onClick={preference.reload}>{t.retry}</button></p>}
  {preference?.status==='fallback'&&<button type="button" onClick={preference.reload}>{t.retry}</button>}
  {preference?.settings&&<p>{t.active}</p>}
  {COACH_SKILL_GROUPS.map((group,i)=><details key={group} open={i===0||undefined}><summary>{t.groups[i]}</summary>
   {COACH_SKILL_KEYS.filter(k=>COACH_SKILL_CATALOG[k].group===group).map(key=>{const meaning=coachSkillMeaning(key,values[key]);return <label key={key} style={{display:'grid',gap:'4px',marginBlock:'12px'}}>
    <span style={{display:'flex',justifyContent:'space-between',gap:'8px'}}><strong>{COACH_SKILL_CATALOG[key].labels[lang]}</strong><output>{values[key]} / 10</output></span>
    <input type="range" min="1" max="10" step="1" disabled={disabled} value={values[key]} onChange={event=>onChange({...overrides,[key]:Number(event.target.value)})}/>
    <small>{COACH_SKILL_CATALOG[key].description[lang]}</small>
    <small>{meaning.band.labels[lang]} · {t.base}: {base[key]} · {t.mode}: {mods[key]>0?'+':''}{mods[key]}</small>
   </label>})}
  </details>)}
  <CoachCharacterCharacteristics personaId={personaId} locale={lang} choices={preference?.characteristics||{}} onChange={preference?.changeCharacteristics} disabled={disabled||!preference}/>
  <button type="button" disabled={disabled} onClick={preference?.reset||(()=>onChange({}))}>{t.reset}</button>
  {preference&&<><button type="button" disabled={disabled} onClick={preference.save}>{t.save}</button> <button type="button" disabled={disabled||!preference.settings} onClick={preference.clear}>{t.clear}</button>
   {preference.message&&<p role="status">{t[preference.message]}</p>}{preference.message==='conflict'&&<button type="button" onClick={preference.reload}>{t.retry}</button>}</>}
 </details>
}
