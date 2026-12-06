'use client'
import {useEffect,useRef,useState} from 'react'
import {Settings,X} from 'lucide-react'
import useCoachSkillPreference from './use-coach-skill-preference'
import styles from './my-coach-settings-dialog.module.css'
import {COACH_SKILL_BASE,COACH_SKILL_MODIFIERS,resolveCoachSkills} from '@/lib/coaching/coach-dialogue-skills.mjs'
import {COACH_SKILL_CATALOG,COACH_SKILL_KEYS,COACH_SKILL_GROUPS,coachSkillMeaning} from '@/lib/coaching/coach-skill-catalog.mjs'
const copy={
 en:{title:'Character & dialogue skills',note:'Adjust this character and format. Save to apply automatically next time on this account. These are style preferences, not clinical scores.',base:'Character',mode:'Format',reset:'Reset current choices',save:'Save this character & format',clear:'Delete saved preset',loading:'Loading saved settings…',error:'Could not load saved settings.',retry:'Retry',fallback:'Use defaults for this conversation',saved:'Saved privately.',cleared:'Saved preset deleted.',conflict:'Settings changed elsewhere. Reload before saving.',active:'Saved preset active',groups:['Connection & empathy','Reflection & creativity','Strategy & action','Resource practices','Delivery & voice']},
 ru:{title:'Личность и навыки диалога',note:'Настройте персонажа и формат. Сохраните, чтобы настройки автоматически применялись в следующий раз в вашем аккаунте. Это предпочтения, а не клинические оценки.',base:'Персонаж',mode:'Формат',reset:'Сбросить текущие изменения',save:'Сохранить для персонажа и формата',clear:'Удалить сохранённый профиль',loading:'Загружаем сохранённые настройки…',error:'Не удалось загрузить настройки.',retry:'Повторить',fallback:'Начать с базовыми настройками',saved:'Настройки сохранены приватно.',cleared:'Сохранённый профиль удалён.',conflict:'Настройки изменились в другом окне. Перезагрузите их.',active:'Сохранённый профиль активен',groups:['Контакт и эмпатия','Рефлексия и творчество','Стратегия и действия','Ресурсные практики','Манера речи']},
 es:{title:'Personalidad y habilidades',note:'Ajusta este personaje y formato. Guarda para aplicar automáticamente la próxima vez en tu cuenta. Son preferencias, no puntuaciones clínicas.',base:'Personaje',mode:'Formato',reset:'Restaurar cambios actuales',save:'Guardar personaje y formato',clear:'Eliminar perfil guardado',loading:'Cargando ajustes…',error:'No se pudieron cargar los ajustes.',retry:'Reintentar',fallback:'Usar valores predeterminados',saved:'Guardado de forma privada.',cleared:'Perfil eliminado.',conflict:'Los ajustes cambiaron. Recarga antes de guardar.',active:'Perfil guardado activo',groups:['Conexión y empatía','Reflexión y creatividad','Estrategia y acción','Prácticas de recursos','Estilo y voz']}
}
export default function MyCoachDialogueSkills({locale='en',personaId,mode,overrides,onChange,preference,savedOnly=false,panel=false,readOnly=false}){
 const t=copy[locale]||copy.en,lang=copy[locale]?locale:'en',values=resolveCoachSkills(personaId,mode,overrides)
 if(!values)return null
 const base=COACH_SKILL_BASE[personaId],mods=COACH_SKILL_MODIFIERS[mode]||COACH_SKILL_MODIFIERS.balanced
 const disabled=readOnly||!!preference&&(preference.status!=='ready'||preference.busy)
 const Container=panel?'section':'details'
 return <Container data-coach-dialogue-skills data-coach-skill-panel={panel?"true":undefined} {...(!panel?{open:preference?.status==="error"||undefined,style:{marginBlock:"12px",padding:"12px",border:"1px solid currentColor",borderRadius:"12px"}}:{})}>
  {!panel&&<summary style={{cursor:"pointer",fontWeight:600}}>{t.title} · {mode==='relax'?'Relax Coach':mode==='money'?'Money Coach':t.base}</summary>}
  <p>{t.note}</p>
  {savedOnly&&<p>{({ru:'Для этого формата применяются сохранённые значения. Сохраните изменения до начала разговора.',en:'This format uses saved values. Save your changes before starting.',es:'Este formato usa los valores guardados. Guarda los cambios antes de empezar.'})[lang]}</p>}
  {preference?.status==='loading'&&<p role="status">{t.loading}</p>}
  {preference?.status==='error'&&<p role="alert">{t.error} <button type="button" onClick={preference.reload}>{t.retry}</button> <button type="button" onClick={preference.useDefaults}>{t.fallback}</button></p>}
  {preference?.status==='fallback'&&<button type="button" onClick={preference.reload}>{t.retry}</button>}
  {preference?.settings&&<p>{t.active}</p>}
  {COACH_SKILL_GROUPS.map((group,i)=><details key={group} open={i===0||undefined}><summary>{t.groups[i]}</summary>
   {COACH_SKILL_KEYS.filter(k=>COACH_SKILL_CATALOG[k].group===group).map(key=>{const meaning=coachSkillMeaning(key,values[key]);return <label key={key} style={{display:'grid',gap:'4px',marginBlock:'12px'}}>
    <span style={{display:'flex',justifyContent:'space-between',gap:'8px'}}><strong>{COACH_SKILL_CATALOG[key].labels[lang]}</strong><output>{panel?values[key]*10+' / 100':values[key]+' / 10'}</output></span>
    <input type="range" min="1" max="10" step="1" disabled={disabled} value={values[key]} onChange={event=>onChange({...overrides,[key]:Number(event.target.value)})}/>
    <small>{COACH_SKILL_CATALOG[key].description[lang]}</small>
    <small>{meaning.band.labels[lang]} · {t.base}: {base[key]} · {t.mode}: {mods[key]>0?'+':''}{mods[key]}</small>
   </label>})}
  </details>)}
  {!readOnly&&<button type="button" disabled={disabled} onClick={()=>onChange({})}>{t.reset}</button>}
  {preference&&<><button type="button" data-coach-skill-save disabled={disabled} onClick={preference.save}>{panel?({ru:'Применить и сохранить',en:'Apply & save',es:'Aplicar y guardar'})[lang]:t.save}</button> <button type="button" disabled={disabled||!preference.settings} onClick={preference.clear}>{t.clear}</button>
   {preference.message&&<p role="status">{t[preference.message]}</p>}{preference.message==='conflict'&&<button type="button" onClick={preference.reload}>{t.retry}</button>}</>}
 </Container>
}

const dialogCopy={
 en:{title:'Coach settings',close:'Close settings',format:'Conversation format',balanced:'General',relax:'Relax',money:'Goals & strategy',guest:'Sign in to adjust and privately save your preferences. Default profile:'},
 ru:{title:'Настройки коуча',close:'Закрыть настройки',format:'Формат общения',balanced:'Общий',relax:'Релакс',money:'Цели и стратегия',guest:'Войдите в аккаунт, чтобы изменить и сохранить настройки. Ниже базовый профиль.'},
 es:{title:'Ajustes del coach',close:'Cerrar ajustes',format:'Formato de conversación',balanced:'General',relax:'Relajación',money:'Metas y estrategia',guest:'Inicia sesión para ajustar y guardar tus preferencias. Perfil predeterminado:'}
}
function AccountSkills({accountId,personaId,locale,mode}){
 const preference=useCoachSkillPreference(accountId,personaId,mode)
 return <MyCoachDialogueSkills locale={locale} personaId={personaId} mode={mode} overrides={preference.values} onChange={preference.change} preference={preference} savedOnly panel/>
}
export function MyCoachSettingsDialog({accountId,personaId,name,locale,initialMode,onClose}){
 const lang=dialogCopy[locale]?locale:'en',t=dialogCopy[lang]
 const dialog=useRef(null),closeRef=useRef(null)
 const [mode,setMode]=useState(['balanced','relax','money'].includes(initialMode)?initialMode:'balanced')
 useEffect(()=>{
  const node=dialog.current
  if(node&&!node.open)node.showModal()
  closeRef.current?.focus({preventScroll:true})
  return()=>{if(node?.open)node.close()}
 },[])
 return <dialog ref={dialog} className={styles.dialog} data-coach-settings-dialog aria-labelledby="hh-coach-settings-title" onCancel={event=>{event.preventDefault();onClose()}}>
  <header className={styles.header}><Settings size={25} aria-hidden="true"/><div><h2 id="hh-coach-settings-title">{t.title}</h2><p>{name}</p></div><button ref={closeRef} type="button" className={styles.close} aria-label={t.close} onClick={onClose}><X size={24} aria-hidden="true"/></button></header>
  <div className={styles.body}>
   <p className={styles.format}>{t.format}</p>
   <div className={styles.modes} role="group" aria-label={t.format}>{['balanced','relax','money'].map(id=><button type="button" key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}>{t[id]}</button>)}</div>
   {accountId?<AccountSkills key={accountId+':'+personaId+':'+mode} accountId={accountId} personaId={personaId} locale={lang} mode={mode}/>:<><p role="note">{t.guest}</p><MyCoachDialogueSkills locale={lang} personaId={personaId} mode={mode} overrides={{}} onChange={()=>{}} panel readOnly/></>}
  </div>
 </dialog>
}
