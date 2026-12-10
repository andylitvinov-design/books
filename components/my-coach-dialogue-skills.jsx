'use client'
import {useEffect,useId,useRef,useState} from 'react'
import {Settings,X} from 'lucide-react'
import useCoachSkillPreference from './use-coach-skill-preference'
import styles from './my-coach-settings-dialog.module.css'
import CoachCharacterCharacteristics from './coach-character-characteristics'
import CoachVoiceSettings from './coach-voice-settings'
import {COACH_CHARACTER_FIELDS} from '@/lib/coaching/coach-character-preferences.mjs'
import {COACH_V4_GROUPS} from '@/lib/coaching/coach-personality-v4.mjs'
import {coachSkillLocalizedInstruction} from '@/lib/coaching/coach-personality-v4-localization.mjs'
import {resolveCoachSkills} from '@/lib/coaching/coach-dialogue-skills.mjs'
import {COACH_SKILL_CATALOG,COACH_SKILL_KEYS,COACH_SKILL_GROUPS,coachSkillMeaning} from '@/lib/coaching/coach-skill-catalog.mjs'
const copy={
 en:{title:'Character & dialogue skills',note:'Adjust this character. Save once to apply the same settings in every future conversation with this character on your account. These are style preferences, not clinical scores.',base:'Character',mode:'Format',reset:'Reset changes',save:'Save for all conversations',clear:'Delete profile',loading:'Loading saved settings…',error:'Could not load saved settings.',retry:'Retry',fallback:'Use defaults for this conversation',saved:'Saved privately.',cleared:'Saved preset deleted.',conflict:'Settings changed elsewhere. Reload before saving.',active:'Saved preset active',groups:['Personal qualities · 16','Professional skills · 20','Methods · 10','Dialogue settings · 3']},
 ru:{title:'Личность и навыки диалога',note:'Настройте персонажа. Сохраните один раз, чтобы эти параметры применялись во всех следующих разговорах с этим персонажем в вашем аккаунте. Это предпочтения, а не клинические оценки.',base:'Персонаж',mode:'Формат',reset:'Сбросить изменения',save:'Сохранить для всех разговоров',clear:'Удалить профиль',loading:'Загружаем сохранённые настройки…',error:'Не удалось загрузить настройки.',retry:'Повторить',fallback:'Начать с базовыми настройками',saved:'Настройки сохранены приватно.',cleared:'Сохранённый профиль удалён.',conflict:'Настройки изменились в другом окне. Перезагрузите их.',active:'Сохранённый профиль активен',groups:['Личные качества · 16','Профессиональные качества · 20','Методы работы · 10','Настройки диалога · 3']},
 es:{title:'Personalidad y habilidades',note:'Ajusta este personaje. Guarda una vez para aplicar estos valores en todas las conversaciones futuras con este personaje en tu cuenta. Son preferencias, no puntuaciones clínicas.',base:'Personaje',mode:'Formato',reset:'Restaurar cambios',save:'Guardar para todas las conversaciones',clear:'Eliminar perfil',loading:'Cargando ajustes…',error:'No se pudieron cargar los ajustes.',retry:'Reintentar',fallback:'Usar valores predeterminados',saved:'Guardado de forma privada.',cleared:'Perfil eliminado.',conflict:'Los ajustes cambiaron. Recarga antes de guardar.',active:'Perfil guardado activo',groups:['Cualidades personales · 16','Competencias profesionales · 20','Métodos · 10','Ajustes del diálogo · 3']}
}
const tabCopy={
 en:{label:'Coach profile sections',skills:'Skills',characteristics:'Characteristics',voice:'Voice',save:'Apply & save',busy:'Saving…'},
 ru:{label:'Разделы настроек коуча',skills:'Скиллы',characteristics:'Характеристики',voice:'Голос',save:'Применить и сохранить',busy:'Сохранение…'},
 es:{label:'Secciones del perfil',skills:'Habilidades',characteristics:'Características',voice:'Voz',save:'Aplicar y guardar',busy:'Guardando…'}
}
const tabs=['skills','characteristics','voice']
export default function MyCoachDialogueSkills({locale='en',personaId,mode,overrides,onChange,preference,panel=false,readOnly=false}){
 const [tab,setTab]=useState('skills'),uid=useId(),tabRefs=useRef({})
 function moveTab(event){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
  event.preventDefault()
  const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs[tabs.length-1]:tabs[(tabs.indexOf(tab)+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length]
  setTab(next);tabRefs.current[next]?.focus()
 }
 const t=copy[locale]||copy.en,lang=copy[locale]?locale:'en',values=resolveCoachSkills(personaId,mode,overrides)
 if(!values)return null
 const disabled=readOnly||!!preference&&(preference.status!=='ready'||preference.busy),labels=tabCopy[lang]
 const Container=panel?'section':'details'
 return <Container data-coach-dialogue-skills data-coach-skill-panel={panel?'true':undefined} className={styles.editor} {...(!panel?{open:preference?.status==='error'||undefined,style:{marginBlock:'12px',padding:'12px',border:'1px solid currentColor',borderRadius:'12px'}}:{})}>
  {!panel&&<summary style={{cursor:'pointer',fontWeight:600}}>{t.title} · {mode==='relax'?'Relax Coach':mode==='money'?'Money Coach':t.base}</summary>}
  <p>{t.note}</p>
  <p>{({ru:'Сохраните изменения до начала разговора. Несохранённые изменения не применяются.',en:'Save changes before starting a conversation. Unsaved edits do not apply.',es:'Guarda los cambios antes de empezar. Los cambios no guardados no se aplican.'})[lang]}</p>
  {preference?.status==='loading'&&<p role="status">{t.loading}</p>}
  {preference?.status==='error'&&<p role="alert">{t.error} <button type="button" onClick={preference.reload}>{t.retry}</button></p>}
  {preference?.status==='fallback'&&<button type="button" onClick={preference.reload}>{t.retry}</button>}
  {preference?.settings&&<p>{t.active}</p>}
  <div className={styles.tabs} role="tablist" aria-label={labels.label} data-coach-settings-tabs>
   {tabs.map(id=><button key={id} type="button" role="tab" data-coach-settings-tab={id} id={uid+'-tab-'+id} aria-controls={uid+'-panel-'+id} aria-selected={tab===id} tabIndex={tab===id?0:-1} onClick={()=>setTab(id)} onKeyDown={moveTab} ref={node=>{tabRefs.current[id]=node}}>{labels[id]} <span aria-hidden="true">{id==='skills'?COACH_SKILL_KEYS.length:id==='characteristics'?COACH_CHARACTER_FIELDS.length:5}</span></button>)}
  </div>
  <div role="tabpanel" id={uid+'-panel-skills'} aria-labelledby={uid+'-tab-skills'} data-coach-settings-section="skills" className={styles.tabPanel} hidden={tab!=='skills'}>
  {COACH_SKILL_GROUPS.map((group,i)=><details key={group}><summary>{t.groups[i].replace(/ · \d+$/,'')} <span className={styles.groupCount}>{COACH_V4_GROUPS[group].length}</span></summary>
   {COACH_V4_GROUPS[group].map(key=>{const meaning=coachSkillMeaning(key,values[key]);return <label key={key} className={styles.skillRow}>
    <span style={{display:'flex',justifyContent:'space-between',gap:'8px'}}><strong>{COACH_SKILL_CATALOG[key].labels[lang]}</strong><output>{values[key]+' / 10'}</output></span>
    <input type="range" min="1" max="10" step="1" disabled={disabled} value={values[key]} onChange={event=>onChange({...overrides,[key]:Number(event.target.value)})}/>
    <small>{COACH_SKILL_CATALOG[key].description[lang]}</small>
    <small lang={coachSkillLocalizedInstruction(key,values[key],lang)?lang:'en'}>{coachSkillLocalizedInstruction(key,values[key],lang)||meaning.instruction}</small>
   </label>})}
  </details>)}
  </div>
  <div role="tabpanel" id={uid+'-panel-characteristics'} aria-labelledby={uid+'-tab-characteristics'} data-coach-settings-section="characteristics" className={styles.tabPanel} hidden={tab!=='characteristics'}>
   <CoachCharacterCharacteristics personaId={personaId} locale={lang} choices={preference?.characteristics||{}} onChange={preference?.changeCharacteristics} disabled={disabled||!preference}/>
  </div>
  <div role="tabpanel" id={uid+'-panel-voice'} aria-labelledby={uid+'-tab-voice'} data-coach-settings-section="voice" className={styles.tabPanel} hidden={tab!=='voice'}>
   <CoachVoiceSettings locale={lang} values={preference?.voicePreferences||{}} onChange={preference?.changeVoicePreferences} disabled={disabled||!preference}/>
  </div>
  {!readOnly&&<div className={styles.actions} data-coach-settings-actions>
   {preference&&<button type="button" data-coach-skill-save disabled={disabled} onClick={preference.save}>{preference.busy?labels.busy:labels.save}</button>}
   <button type="button" disabled={disabled} onClick={preference?.reset||(()=>onChange({}))}>{t.reset}</button>
   {preference&&<><button type="button" disabled={disabled||!preference.settings} onClick={preference.clear}>{t.clear}</button>
    {preference.message&&<p role="status">{t[preference.message]}</p>}{preference.message==='conflict'&&<button type="button" onClick={preference.reload}>{t.retry}</button>}</>}
  </div>}
 </Container>
}

const dialogCopy={
 en:{title:'Coach settings',close:'Close settings',format:'Conversation format',balanced:'General',relax:'Relax',money:'Goals & strategy',guest:'Sign in to adjust and privately save your preferences. Default profile:'},
 ru:{title:'Настройки коуча',close:'Закрыть настройки',format:'Формат общения',balanced:'Общий',relax:'Релакс',money:'Цели и стратегия',guest:'Войдите в аккаунт, чтобы изменить и сохранить настройки. Ниже базовый профиль.'},
 es:{title:'Ajustes del coach',close:'Cerrar ajustes',format:'Formato de conversación',balanced:'General',relax:'Relajación',money:'Metas y estrategia',guest:'Inicia sesión para ajustar y guardar tus preferencias. Perfil predeterminado:'}
}
function AccountSkills({accountId,personaId,locale,mode}){
 const preference=useCoachSkillPreference(accountId,personaId,mode)
 return <MyCoachDialogueSkills locale={locale} personaId={personaId} mode={mode} overrides={preference.values} onChange={preference.change} preference={preference} panel/>
}
export function MyCoachSettingsDialog({accountId,personaId,name,locale,initialMode,onClose}){
 const lang=dialogCopy[locale]?locale:'en',t=dialogCopy[lang]
 const dialog=useRef(null),closeRef=useRef(null)
 const mode=['balanced','relax','money'].includes(initialMode)?initialMode:'balanced'
 useEffect(()=>{
  const node=dialog.current
  if(node&&!node.open)node.showModal()
  closeRef.current?.focus({preventScroll:true})
  return()=>{if(node?.open)node.close()}
 },[])
 return <dialog ref={dialog} className={styles.dialog} data-coach-settings-dialog aria-labelledby="hh-coach-settings-title" onCancel={event=>{event.preventDefault();onClose()}}>
  <header className={styles.header}><Settings size={25} aria-hidden="true"/><div><h2 id="hh-coach-settings-title">{t.title}</h2><p>{name}</p></div><button ref={closeRef} type="button" className={styles.close} aria-label={t.close} onClick={onClose}><X size={24} aria-hidden="true"/></button></header>
  <div className={styles.body}>
   {accountId?<AccountSkills key={accountId+':'+personaId+':'+mode} accountId={accountId} personaId={personaId} locale={lang} mode={mode}/>:<><p role="note">{t.guest}</p><MyCoachDialogueSkills locale={lang} personaId={personaId} mode={mode} overrides={{}} onChange={()=>{}} panel readOnly/></>}
  </div>
 </dialog>
}
