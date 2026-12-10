'use client'
import {useEffect,useRef,useState} from 'react'
import {dreamsIntroScenario,DREAMS_INTRO_COPY,DREAMS_INTRO_ID,dreamsIntroFieldValue,dreamsIntroControlValue,dreamsIntroCanFinish,dreamsIntroArchiveProtocol,dreamsIntroCompletedRecord} from '@/lib/coaching/dreams-balance-intro.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {useGooglePageAction} from './use-google-page-action'
import {ReikiJoinDialog} from './reiki-join-dialog'
import s from './dreams-safe-place-practice.module.css'

const copy={
 ru:{back:'К коучу',free:'20 мин · бесплатно',unavailable:'Живой приватный голос пока недоступен. Можно самостоятельно пройти авторские вопросы в тексте.',privacy:'До сохранения ответы остаются только в этой вкладке. При выходе или обновлении они исчезнут. Внешний ИИ и микрофон не используются.',sign:'Войти для сохранения',guest:'Начать без сохранения',begin:'Начать текстовую сессию',ready:'Вход выполнен',prev:'Назад',next:'Далее',score:'Выберите оценку',optional:'Необязательный вопрос',stop:'Выйти без завершения',review:'Проверьте ответы',consent:'Согласен(на) сохранить этот протокол в моём личном кабинете',save:'Сохранить протокол',saving:'Сохраняем…',saved:'Протокол сохранён и проверен.',notSaved:'Ответы не сохранены.',error:'Не удалось подтвердить сохранение. Повторите попытку.',authError:'Не удалось подтвердить вход.',report:'Открыть протокол',decline:'Не сейчас'},
 en:{back:'Back to coach',free:'20 min · Free',unavailable:'Private live voice is not available yet. You can work through the authored questions in self-guided text.',privacy:'Until saved, answers stay only in this tab and disappear if you leave or refresh. No external AI or microphone is used.',sign:'Sign in to save',guest:'Start without saving',begin:'Start text session',ready:'Signed in',prev:'Back',next:'Next',score:'Choose a rating',optional:'Optional question',stop:'Leave without completing',review:'Review your answers',consent:'I agree to save this protocol in my private account',save:'Save protocol',saving:'Saving…',saved:'Protocol saved and verified.',notSaved:'Answers have not been saved.',error:'Could not verify the save. Try again.',authError:'Could not verify sign-in.',report:'Open protocol',decline:'Not now'},
 es:{back:'Volver al coach',free:'20 min · Gratis',unavailable:'La voz privada en directo aún no está disponible. Puedes seguir las preguntas originales en texto autónomo.',privacy:'Hasta guardar, las respuestas quedan solo en esta pestaña y se pierden al salir o recargar. No se usa IA externa ni micrófono.',sign:'Iniciar sesión para guardar',guest:'Empezar sin guardar',begin:'Iniciar sesión de texto',ready:'Sesión iniciada',prev:'Atrás',next:'Siguiente',score:'Elige una valoración',optional:'Pregunta opcional',stop:'Salir sin finalizar',review:'Revisa tus respuestas',consent:'Acepto guardar este protocolo en mi cuenta privada',save:'Guardar protocolo',saving:'Guardando…',saved:'Protocolo guardado y verificado.',notSaved:'Las respuestas no se han guardado.',error:'No se pudo verificar el guardado. Inténtalo de nuevo.',authError:'No se pudo verificar el inicio de sesión.',report:'Abrir protocolo',decline:'Ahora no'}
}
export default function DreamsBalanceIntroPractice({locale,coachId}){
 const t={...copy[locale],...DREAMS_INTRO_COPY[locale]},scenario=dreamsIntroScenario(locale)
 const [owner,setOwner]=useState(null),[index,setIndex]=useState(-1),[answers,setAnswers]=useState({}),[value,setValue]=useState('')
 const [complete,setComplete]=useState(false),[consent,setConsent]=useState(false),[saving,setSaving]=useState(false),[saved,setSaved]=useState(false),[error,setError]=useState(false)
 const state=useRef(null),snapshot=useRef(null),busy=useRef(false),mounted=useRef(true)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
 const gate=useGooglePageAction({locale,continuation:'my-coach-action',kind:'coach-topic',onAuthorized:async action=>{
  if(action.id!==DREAMS_INTRO_ID||action.locale!==locale||state.current)return
  const profile=await appFetch('bootstrap?view=portrait')
  if(!mounted.current||state.current)return
  if(!profile?.account?.id)throw Error('ACCOUNT_REQUIRED')
  setOwner(profile.account.id)
 }})
 const back='/'+locale+'/coaching/sessions?coach='+encodeURIComponent(coachId)
 const name=localCoachText(getCoachPersona(coachId)?.name,locale)
 const field=scenario?.fields[index],review=index===scenario?.fields.length
 const ratings=scenario?.fields.filter(f=>f.kind==='rating')||[]
 function begin(){
  if(state.current||gate.busy)return
  state.current={id:crypto.randomUUID(),startedAt:new Date().toISOString(),start:performance.now(),owner}
  setIndex(0)
 }
 function go(i,nextAnswers=answers){setIndex(i);setValue(nextAnswers[scenario.fields[i]?.id]??'')}
 function confirm(nextValue){
  if(!field||complete)return
  if(nextValue===''&&field.required)return
  if(nextValue!==''&&dreamsIntroFieldValue(field,nextValue,locale)!==nextValue)return
  if(field.requiresConsent&&answers[field.requiresConsent]!==t.yes)return
  if(field.id==='balance_review'&&ratings.some(f=>dreamsIntroFieldValue(f,answers[f.id],locale)===null))return
  const next={...answers,[field.id]:nextValue}
  if(nextValue!==answers[field.id]){
   if(field.kind==='rating')delete next.balance_review
   if(field.id!=='reviewed_summary')delete next.reviewed_summary
  }
  setAnswers(next);go(index+1,next)
 }
 function finish(){
  if(!review||complete||!state.current||!dreamsIntroCanFinish(locale,answers))return
  try{
   snapshot.current=dreamsIntroArchiveProtocol({id:state.current.id,personaId:coachId,locale,startedAt:state.current.startedAt,completedAt:new Date().toISOString(),durationSeconds:Math.min(7200,Math.floor((performance.now()-state.current.start)/1000)),answers})
   setComplete(true)
  }catch{setError(true)}
 }
 async function save(){
  if(busy.current||saved||!complete||!consent||!state.current?.owner||!snapshot.current)return
  busy.current=true;setSaving(true);setError(false)
  try{
   const accountId=state.current.owner,protocol=snapshot.current
   const receipt=await appFetch('my-coach/protocol',{action:'save',consent:true,protocol},'POST',{accountId})
   if(receipt?.saved!==true||receipt.id!==protocol.id)throw Error('SAVE_NOT_ACKNOWLEDGED')
   const read=await appFetch('my-coach/protocol?view=page&id='+encodeURIComponent(protocol.id),undefined,'GET',{accountId})
   if(read?.kind!=='saved'||read.protocol?.id!==protocol.id||!dreamsIntroCompletedRecord(read.protocol))throw Error('SAVE_NOT_VERIFIED')
   if(mounted.current)setSaved(true)
  }catch{if(mounted.current)setError(true)}finally{busy.current=false;if(mounted.current)setSaving(false)}
 }
 if(!scenario)return null
 const summary=()=> <dl>{scenario.fields.filter(f=>f.id!=='reviewed_summary').map(f=><div key={f.id}><dt>{f.label}</dt><dd>{answers[f.id]||t.skipped}</dd></div>)}</dl>
 const valid=field&&dreamsIntroFieldValue(field,value.trim(),locale)!==null
 return <main className={s.page} lang={locale} data-dreams-balance-intro data-scenario-release={scenario.sourceRelease}>
  <header className={s.hero}><a href={back}>{t.back}</a><small>MY COACH · {t.free}</small><h1>{scenario.title}</h1><p>{name} · {t.intro}</p></header>
  {index<0?<section className={s.panel}><p>{scenario.description}</p><p>{t.unavailable}</p><p>{t.privacy}</p>
   {!owner?<><button disabled={gate.busy} onClick={()=>void gate.begin({id:DREAMS_INTRO_ID,locale})}>{t.sign}</button><button className={s.secondary} disabled={gate.busy} onClick={begin}>{t.guest}</button></>:<><p>{t.ready}</p><button onClick={begin}>{t.begin}</button></>}
   {gate.error&&!gate.open&&<p role="alert">{t.authError}</p>}{gate.open&&<ReikiJoinDialog mode="coach" locale={locale} busy={gate.busy} error={gate.error?t.authError:''} onGoogle={()=>void gate.signIn()} onDismiss={gate.dismiss}/>}
  </section>:complete?<section className={s.panel} data-dreams-intro-completion><h2>{t.thanks}</h2><p role="status">{saved?t.saved:t.notSaved}</p>
   {summary()}{state.current?.owner&&!saved&&<><label className={s.check}><input type="checkbox" disabled={saving} checked={consent} onChange={e=>setConsent(e.target.checked)}/>{t.consent}</label><button disabled={!consent||saving} onClick={()=>void save()}>{saving?t.saving:t.save}</button></>}
   {saved&&<a className={s.primary} href={'/'+locale+'/app/protocols/'+snapshot.current.id}>{t.report}</a>}<a className={s.primary} href={back}>{t.back}</a>
  </section>:<section className={s.panel}><progress aria-label={t.free} max={scenario.fields.length} value={index}/><p className={s.timing}>{Math.min(index+1,scenario.fields.length)} / {scenario.fields.length}</p>
   {review?<><h2>{t.review}</h2>{summary()}<p>{t.finishQuestion}</p><button disabled={!dreamsIntroCanFinish(locale,answers)} onClick={finish}>{t.finish}</button></>:field&&<>
    <h2>{field.question}</h2>{field.id==='balance_review'&&<dl>{ratings.map(f=><div key={f.id}><dt>{f.label}</dt><dd>{answers[f.id]??'—'}</dd></div>)}</dl>}{field.id==='reviewed_summary'&&summary()}
    {!field.required&&<p className={s.muted}>{t.optional}</p>}
    {field.kind==='control'?<><button onClick={()=>confirm(dreamsIntroControlValue(field,locale))}>{dreamsIntroControlValue(field,locale)}</button>{field.id==='balance_consent'&&<a className={s.exit} href={back}>{t.decline}</a>}</>:<>
     <div className={s.field}>{field.kind==='rating'?<select aria-label={field.label} value={value} onChange={e=>setValue(e.target.value)}><option value="">{t.score}</option>{Array.from({length:11},(_,i)=><option key={i} value={String(i)}>{i}</option>)}</select>:<textarea aria-label={field.label} value={value} maxLength={1200} onChange={e=>setValue(e.target.value)}/>}</div>
     <button disabled={!valid} onClick={()=>confirm(dreamsIntroFieldValue(field,value.trim(),locale))}>{t.confirm}</button>{!field.required&&<button className={s.secondary} onClick={()=>confirm('')}>{t.skip}</button>}
    </>}
   </>}
   {index>0&&<button className={s.secondary} onClick={()=>go(index-1)}>{t.prev}</button>}<a className={s.exit} href={back}>{t.stop}</a>
  </section>}
  {error&&<p role="alert">{t.error}</p>}
 </main>
}
