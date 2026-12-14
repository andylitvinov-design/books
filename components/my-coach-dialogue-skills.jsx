'use client'
import {useEffect,useId,useRef,useState} from 'react'
import {X,Play,Pause,SlidersHorizontal} from 'lucide-react'
import {coachModuleMotionMedia} from '@/lib/coaching/coach-module-media.mjs'
import {MY_COACH_STATIC_ARTWORK} from '@/lib/coaching/my-coach-static-artwork.mjs'
import {coachIntroAudioPath,startDirectCoachIntroAudio} from '@/lib/personal-coaching/direct-coach-intro-audio.mjs'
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
 en:{title:'Character & dialogue skills',note:'Adjust this character. Save once to apply the same settings in every future conversation with this character on your account. These are style preferences, not clinical scores.',base:'Character',mode:'Format',reset:'Reset changes',save:'Save for all conversations',clear:'Delete profile',loading:'Loading saved settings…',error:'Could not load saved settings.',retry:'Retry',fallback:'Use defaults for this conversation',saved:'Saved privately.',unsaved:'Unsaved changes.',unconfirmed:'Save unconfirmed. Reload settings to check.',cleared:'Saved preset deleted.',conflict:'Settings changed elsewhere. Reload before saving.',active:'Saved preset active',groups:['Personal qualities · 16','Professional skills · 20','Methods · 10','Dialogue settings · 3']},
 ru:{title:'Личность и навыки диалога',note:'Настройте персонажа. Сохраните один раз, чтобы эти параметры применялись во всех следующих разговорах с этим персонажем в вашем аккаунте. Это предпочтения, а не клинические оценки.',base:'Персонаж',mode:'Формат',reset:'Сбросить изменения',save:'Сохранить для всех разговоров',clear:'Удалить профиль',loading:'Загружаем сохранённые настройки…',error:'Не удалось загрузить настройки.',retry:'Повторить',fallback:'Начать с базовыми настройками',saved:'Настройки сохранены приватно.',unsaved:'Есть несохранённые изменения.',unconfirmed:'Сохранение не подтверждено. Загрузите настройки повторно для проверки.',cleared:'Сохранённый профиль удалён.',conflict:'Настройки изменились в другом окне. Перезагрузите их.',active:'Сохранённый профиль активен',groups:['Личные качества · 16','Профессиональные качества · 20','Методы работы · 10','Настройки диалога · 3']},
 es:{title:'Personalidad y habilidades',note:'Ajusta este personaje. Guarda una vez para aplicar estos valores en todas las conversaciones futuras con este personaje en tu cuenta. Son preferencias, no puntuaciones clínicas.',base:'Personaje',mode:'Formato',reset:'Restaurar cambios',save:'Guardar para todas las conversaciones',clear:'Eliminar perfil',loading:'Cargando ajustes…',error:'No se pudieron cargar los ajustes.',retry:'Reintentar',fallback:'Usar valores predeterminados',saved:'Guardado de forma privada.',unsaved:'Cambios sin guardar.',unconfirmed:'No se pudo confirmar el guardado. Vuelve a cargar los ajustes para comprobarlo.',cleared:'Perfil eliminado.',conflict:'Los ajustes cambiaron. Recarga antes de guardar.',active:'Perfil guardado activo',groups:['Cualidades personales · 16','Competencias profesionales · 20','Métodos · 10','Ajustes del diálogo · 3']}
}
const tabCopy={
 en:{label:'Coach profile sections',skills:'Skills',characteristics:'Characteristics',voice:'Voice',save:'Apply & save',busy:'Saving…'},
 ru:{label:'Разделы настроек коуча',skills:'Скиллы',characteristics:'Характеристики',voice:'Голос',save:'Применить и сохранить',busy:'Сохранение…'},
 es:{label:'Secciones del perfil',skills:'Habilidades',characteristics:'Características',voice:'Voz',save:'Aplicar y guardar',busy:'Guardando…'}
}
const tabs=['skills','characteristics','voice']

const quickKeys=['emotion','sexuality','empathy','humor','structure']
const quickCopy={
 ru:{note:'Для будущих разговоров',qualities:'Характер и стиль',skills:'Компетенции',methods:'Методы и диалог',voice:'Голос',depth:'Глубина',action:'Действия',imagery:'Образы',reply_length:'Длина ответа',pace:'Темп речи',warmth:'Теплота',advanced:'Все настройки',back:'Основные настройки',preview:'Оригинал голоса',stop:'Остановить',unavailable:'Запись недоступна',wait:'Дождитесь окончания приветствия',defaultVoice:'Оригинальный голос'},
 en:{note:'For future conversations',qualities:'Character & style',skills:'Skills',methods:'Methods & dialogue',voice:'Voice',depth:'Depth',action:'Action',imagery:'Imagery',reply_length:'Reply length',pace:'Speech pace',warmth:'Warmth',advanced:'All settings',back:'Quick settings',preview:'Original voice',stop:'Stop',unavailable:'Recording unavailable',wait:'Wait for the greeting to finish',defaultVoice:'Original voice'},
 es:{note:'Para futuras conversaciones',qualities:'Carácter y estilo',skills:'Competencias',methods:'Métodos y diálogo',voice:'Voz',depth:'Profundidad',action:'Acción',imagery:'Imágenes',reply_length:'Longitud',pace:'Ritmo de voz',warmth:'Calidez',advanced:'Todos los ajustes',back:'Ajustes básicos',preview:'Voz original',stop:'Detener',unavailable:'Grabación no disponible',wait:'Espera a que termine el saludo',defaultVoice:'Voz original'}
}
function coachSettingsPortrait(id){
 return coachModuleMotionMedia(id)?.poster||(id==='harry'?'/images/holistic-house/my-coach-motion/harry-soft-still.webp':id==='genie'?MY_COACH_STATIC_ARTWORK.genie256:id==='caesar'?'/images/holistic-house/my-coach-motion/caesar-emblem.svg':'/images/holistic-house/my-coach-motion/'+id+'-still.webp')
}
function QuickScore({label,value,min=1,disabled,onChange,field}){
 return <label className={styles.quickScore}><span>{label}</span><select data-coach-quick-score={field} aria-label={label} value={value} disabled={disabled} onChange={e=>onChange(Number(e.target.value))}>{Array.from({length:11-min},(_,i)=>i+min).map(n=><option key={n} value={n}>{n}</option>)}</select></label>
}
function OriginalVoice({personaId,lang,allowed}){
 const t=quickCopy[lang],url=coachIntroAudioPath(personaId,lang),handle=useRef(null),[playing,setPlaying]=useState(false),[failed,setFailed]=useState(false)
 useEffect(()=>()=>handle.current?.cancel(),[])
 useEffect(()=>{if(!allowed){handle.current?.cancel();handle.current=null;setPlaying(false)}},[allowed])
 function toggle(){
  if(handle.current){handle.current.cancel();handle.current=null;setPlaying(false);return}
  setFailed(false)
  let settled=false
  const end=()=>{settled=true;handle.current=null;setPlaying(false)}
  const fail=()=>{end();setFailed(true)}
  try{setPlaying(true);const next=startDirectCoachIntroAudio(url,{archiveOnly:true,onEnd:end,onError:fail,onBlocked:fail});if(!settled)handle.current=next;else next.cancel()}catch{fail()}
 }
 return <div className={styles.voicePreview}><button type="button" disabled={!allowed||!url} aria-label={playing?t.stop:t.preview} title={!allowed?t.wait:t.defaultVoice} onClick={toggle}>{playing?<Pause size={21} aria-hidden="true"/>:<Play size={21} aria-hidden="true"/>}</button>{failed&&<span role="status">{t.unavailable}</span>}</div>
}
function QuickSettings({lang,personaId,values,overrides,onChange,preference,disabled,allowVoicePreview,advancedToggle}){
 const t=quickCopy[lang],voice=preference?.voicePreferences||{}
 const skill=(key,label=t[key])=><QuickScore key={key} field={key} label={label} value={values[key]} disabled={disabled} onChange={n=>onChange({...overrides,[key]:n})}/>
 const acoustic=key=><QuickScore key={key} field={'voice-'+key} label={t[key]} value={voice[key]??5} min={0} disabled={disabled||!preference} onChange={n=>preference?.changeVoicePreferences({...voice,[key]:n})}/>
 return <div className={styles.quick} data-coach-settings-quick>
  <section className={styles.quickCard} aria-label={t.qualities}><div className={styles.quickHeading}><h3>{t.qualities}</h3>{advancedToggle}</div>
   {quickKeys.map(key=><label className={styles.quickSlider} key={key}><span>{COACH_SKILL_CATALOG[key].labels[lang]}</span><input type="range" data-coach-quick-skill={key} aria-label={COACH_SKILL_CATALOG[key].labels[lang]} min="1" max="10" step="1" value={values[key]} style={{'--hh-range-fill':((values[key]-1)/9*100)+'%'}} disabled={disabled} onChange={e=>onChange({...overrides,[key]:Number(e.target.value)})}/><output>{values[key]}</output></label>)}
  </section>
  <section className={styles.quickCard} aria-label={t.skills+' · '+t.methods}><h3>{t.skills} · {t.methods}</h3><div className={styles.quickGrid}>{skill('depth')}{skill('action')}{skill('imagery')}{skill('reply_length')}</div></section>
  <section className={styles.quickCard} aria-label={t.voice}><h3>{t.voice}</h3><div className={styles.voiceGrid}>{acoustic('pace')}{acoustic('warmth')}<OriginalVoice key={personaId+':'+lang} personaId={personaId} lang={lang} allowed={allowVoicePreview}/></div></section>
 </div>
}
export default function MyCoachDialogueSkills({locale='en',personaId,mode,overrides,onChange,preference,panel=false,readOnly=false,allowVoicePreview=false}){
 const [tab,setTab]=useState('skills'),[advanced,setAdvanced]=useState(false),uid=useId(),tabRefs=useRef({})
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
 const advancedToggle=<button type="button" className={styles.advancedToggle} data-coach-settings-advanced aria-expanded={advanced} aria-controls={uid+'-advanced'} onClick={()=>setAdvanced(v=>!v)}><SlidersHorizontal size={16} aria-hidden="true"/>{advanced?quickCopy[lang].back:quickCopy[lang].advanced+' · '+(COACH_SKILL_KEYS.length+COACH_CHARACTER_FIELDS.length+5)}</button>
 return <Container data-coach-dialogue-skills data-coach-skill-panel={panel?'true':undefined} className={styles.editor} {...(!panel?{open:preference?.status==='error'||undefined,style:{marginBlock:'12px',padding:'12px',border:'1px solid currentColor',borderRadius:'12px'}}:{})}>
  {!panel&&<summary style={{cursor:'pointer',fontWeight:600}}>{t.title} · {mode==='relax'?'Relax Coach':mode==='money'?'Money Coach':t.base}</summary>}
  {(!panel||advanced)&&<p>{t.note}</p>}
  {(!panel||advanced)&&<p>{({ru:'Сохраните изменения до начала разговора. Несохранённые изменения не применяются.',en:'Save changes before starting a conversation. Unsaved edits do not apply.',es:'Guarda los cambios antes de empezar. Los cambios no guardados no se aplican.'})[lang]}</p>}
  {preference?.status==='loading'&&<p role="status">{t.loading}</p>}
  {preference?.status==='error'&&<p role="alert">{t.error} <button type="button" onClick={preference.reload}>{t.retry}</button></p>}
  {preference?.status==='fallback'&&<button type="button" onClick={preference.reload}>{t.retry}</button>}
  {preference?.settings&&(!preference.message||preference.message==='saved')&&(!panel||advanced)&&<p>{t.active}</p>}
  {panel&&!advanced&&<QuickSettings lang={lang} personaId={personaId} values={values} overrides={overrides} onChange={onChange} preference={preference} disabled={disabled} allowVoicePreview={allowVoicePreview} advancedToggle={advancedToggle}/>}
  {panel&&advanced&&advancedToggle}
  <div id={uid+'-advanced'} hidden={panel&&!advanced}>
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
  </div>
  {!readOnly&&<div className={styles.actions} data-coach-settings-actions>
   {preference&&<button type="button" data-coach-skill-save disabled={disabled} onClick={preference.save}>{preference.busy?labels.busy:labels.save}</button>}
   <button type="button" disabled={disabled} onClick={preference?.reset||(()=>onChange({}))}>{t.reset}</button>
   {preference&&<><button type="button" disabled={disabled||!preference.settings} onClick={preference.clear}>{t.clear}</button>
    {preference.message&&<p role="status">{t[preference.message]}</p>}{['conflict','unconfirmed'].includes(preference.message)&&<button type="button" onClick={preference.reload}>{t.retry}</button>}</>}
  </div>}
 </Container>
}

const dialogCopy={
 en:{title:'Coach settings',close:'Close settings',format:'Conversation format',balanced:'General',relax:'Relax',money:'Goals & strategy',guest:'Sign in to adjust and privately save your preferences. Default profile:'},
 ru:{title:'Настройки коуча',close:'Закрыть настройки',format:'Формат общения',balanced:'Общий',relax:'Релакс',money:'Цели и стратегия',guest:'Войдите в аккаунт, чтобы изменить и сохранить настройки. Ниже базовый профиль.'},
 es:{title:'Ajustes del coach',close:'Cerrar ajustes',format:'Formato de conversación',balanced:'General',relax:'Relajación',money:'Metas y estrategia',guest:'Inicia sesión para ajustar y guardar tus preferencias. Perfil predeterminado:'}
}
export function MyCoachSettingsDialog({accountId,personaId,name,locale,initialMode,onClose,allowVoicePreview=false}){
 const lang=dialogCopy[locale]?locale:'en',t=dialogCopy[lang]
 const dialog=useRef(null),closeRef=useRef(null)
 const mode=['balanced','relax','money'].includes(initialMode)?initialMode:'balanced'
 // Closing unmounts the hook and aborts outstanding requests. Both dismissal
 // paths must wait for the write, while guest and read-only views stay closable.
 const preference=useCoachSkillPreference(accountId,personaId,mode)
 useEffect(()=>{
  const node=dialog.current
  if(node&&!node.open)node.showModal()
  closeRef.current?.focus({preventScroll:true})
  return()=>{if(node?.open)node.close()}
 },[])
 return <dialog ref={dialog} className={styles.dialog} data-coach-settings-dialog aria-labelledby="hh-coach-settings-title" onCancel={event=>{event.preventDefault();if(!preference.busy)onClose()}}>
  <header className={styles.header}><img className={styles.portrait} src={coachSettingsPortrait(personaId)} alt="" width="68" height="68"/><div><h2 id="hh-coach-settings-title">{t.title}</h2><p>{name} <span className={styles.headerNote}>· {quickCopy[lang].note}</span></p></div><button ref={closeRef} type="button" disabled={preference.busy} className={styles.close} aria-label={t.close} onClick={onClose}><X size={24} aria-hidden="true"/></button></header>
  <div className={styles.body}>
   {accountId?<MyCoachDialogueSkills key={accountId+':'+personaId+':'+mode} personaId={personaId} locale={lang} mode={mode} overrides={preference.values} onChange={preference.change} preference={preference} allowVoicePreview={allowVoicePreview} panel/>:<><p role="note">{t.guest}</p><MyCoachDialogueSkills locale={lang} personaId={personaId} mode={mode} overrides={{}} onChange={()=>{}} allowVoicePreview={allowVoicePreview} panel readOnly/></>}
  </div>
 </dialog>
}
