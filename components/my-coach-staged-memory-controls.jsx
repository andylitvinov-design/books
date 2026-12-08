'use client'

import {useEffect,useRef,useState} from 'react'
import dynamic from 'next/dynamic'
import {coachPrivateMemoryRecipient} from '@/lib/coaching/coach-staged-memory.mjs'
import styles from './my-coach-live-dialogue.module.css'

const CoachAssessmentReview=dynamic(()=>import('./app/coach-assessment-review'))

export const coachContextTopicOptions=[
 ['body_health','Body & Health','Тело и здоровье','Cuerpo y salud'],
 ['emotional_wellbeing','Emotional wellbeing','Эмоциональное благополучие','Bienestar emocional'],
 ['relationships','Relationships','Отношения','Relaciones'],
 ['career_business','Career & business','Карьера и бизнес','Carrera y negocios'],
 ['finance','Finances','Финансы','Finanzas'],
 ['personal_growth','Personal growth','Личностный рост','Crecimiento personal'],
 ['lifestyle','Lifestyle','Образ жизни','Estilo de vida'],
 ['meaning_purpose','Meaning & purpose','Смыслы и цели','Sentido y propósito'],
]
const copy={
 ru:{title:'Память коуча · по вашему разрешению',prior:'Проверить прошлые сессии и вспомнить моё имя и краткие итоги',
   extra:'Сохранённые сведения доступны для вашего личного просмотра.',
   other:'Сохранённые сведения передаются выбранному провайдеру только с этим разрешением.',
   loading:'Проверяю сохранённые данные…',found:'Сохранённая сессия найдена',none:'Ранее сохранённых коучинг-сессий нет',
   name:'Имя',recap:'Вывод',step:'Следующий шаг',unavailable:'Память недоступна; сессия продолжается без неё.',
   goals:'Подключить подтверждённые цели, действия и разрешённые фрагменты дневника',profile:'Проверить сохранённые смысловые оси (приватно)',
   tests:'Подключить отдельно разрешённые результаты тестов',topic:'Тема сохранённого контекста',
   choose:'Выберите тему',details:'Цели и профиль · после знакомства',approved:'Разрешённые записи',
   empty:'Разрешённых записей по выбранной теме пока нет',share:'Передать только отдельно разрешённые записи, не весь профиль',
   sharePrior:'Отдельно разрешаю передать этому AI-коучу моё имя, краткий итог первой сохранённой сессии и до двух последних, включая статусы проверенных пунктов и незакрытых вопросов',
   shareAxes:'Отдельно разрешаю передать подтверждённые оценки восьми смысловых осей (0–10) выбранному AI.'},
 en:{title:'Coach memory · only with your permission',prior:'Check for previous coaching sessions and recall my preferred name and brief conclusions',
   extra:'Saved information is available for your private review.',
   other:'Only the selected information may be sent to the chosen model provider with this permission.',
   loading:'Checking saved information…',found:'Saved previous session found',none:'No earlier saved coaching session',
   name:'Preferred name',recap:'Conclusion',step:'Next step',unavailable:'Saved memory unavailable; the session can continue without it.',
   goals:'Use confirmed goals, agreed actions and approved Daybook excerpts',profile:'Review my saved meaning axes privately',
   tests:'Use separately approved test results',topic:'Saved context topic',
   choose:'Choose a topic',details:'Goals and profile · after introductions',approved:'Approved items',
   empty:'No approved items for this topic yet',share:'Share individually approved items, not the full profile',
   sharePrior:'Separately allow this AI coach to receive my name, first saved session recap and up to two recent recaps, including reviewed checkpoint and unresolved-question status',
   shareAxes:'Separately allow the selected AI to receive my reviewed 0–10 meaning-axis ratings.'},
 es:{title:'Memoria del coach · solo con tu permiso',prior:'Buscar sesiones anteriores y recordar mi nombre y sus conclusiones breves',
   extra:'La información guardada está disponible para tu consulta privada.',
   other:'Solo la información seleccionada puede enviarse al proveedor con tu permiso.',
   loading:'Revisando datos guardados…',found:'Hay una sesión anterior guardada',none:'No hay sesiones de coaching anteriores guardadas',
   name:'Nombre',recap:'Conclusión',step:'Siguiente paso',unavailable:'Memoria no disponible; la sesión puede continuar sin ella.',
   goals:'Usar metas confirmadas, acciones acordadas y fragmentos autorizados del diario',profile:'Revisar mis ejes guardados en privado',
   tests:'Usar resultados de pruebas aprobados por separado',topic:'Tema del contexto guardado',
   choose:'Selecciona un tema',details:'Metas y perfil · después de conocernos',approved:'Datos aprobados',
   empty:'Todavía no hay datos aprobados para este tema',share:'Compartir solo elementos aprobados, no todo el perfil',
   sharePrior:'Autorizo al coach IA a recibir mi nombre, el primer resumen guardado y hasta dos resúmenes recientes, incluidos los estados de revisión y las preguntas pendientes',
   shareAxes:'Autorizo por separado a la IA a recibir mis puntuaciones revisadas de los ocho ejes (0–10).'},
}

export default function MyCoachStagedMemoryControls({locale='en',provider='gemini_free',
 invitationAccepted=false,identityConfirmed=false,focusConfirmed=false,priorAllowed=false,onPriorAllowed,
 topicKey='',onTopicKey,assessmentsAllowed=false,onAssessmentsAllowed,onMemoryChange,
 contextSessionToken,contextAccountId,contextRevision=0,reviewedSessionActive=false,onReviewedFieldsWithdraw,children}){
 const lang=copy[locale]?locale:'en',t=copy[lang]
 const [allowGoals,setAllowGoals]=useState(false)
 const [allowProfile,setAllowProfile]=useState(false)
 const [sharePersonal,setSharePersonal]=useState(false)
 const [sharePrior,setSharePrior]=useState(false)
 const [reviewedFieldProof,setReviewedFieldProof]=useState('')
 const [reviewedFieldNotice,setReviewedFieldNotice]=useState('')
 const [reviewedGrant,setReviewedGrant]=useState(null)
 const [reviewedBusy,setReviewedBusy]=useState(false)
 const [reviewedError,setReviewedError]=useState(false)
 const [shareAxes,setShareAxes]=useState(false)
 const [identity,setIdentity]=useState(null)
 const [stageToken,setStageToken]=useState('')
 const [personal,setPersonal]=useState(null)
 const [loadingIdentity,setLoadingIdentity]=useState(false)
 const [loadingPersonal,setLoadingPersonal]=useState(false)
 const [failed,setFailed]=useState(false)
 const [focusRevision,setFocusRevision]=useState(0)
 const lastCallback=useRef(onMemoryChange)
 lastCallback.current=onMemoryChange
 const sharingEligible=coachPrivateMemoryRecipient(provider)
 const wantsMemory=priorAllowed||allowGoals||allowProfile||assessmentsAllowed
 const effectiveTopicKey=topicKey||(allowProfile?'meaning_purpose':'')
 const shareReviewedFields=Boolean(reviewedSessionActive&&reviewedGrant&&reviewedGrant.stageToken===stageToken&&
   reviewedGrant.sessionToken===contextSessionToken&&reviewedGrant.expiresAt>Date.now())

 useEffect(()=>{
   if(!invitationAccepted||!priorAllowed)setSharePrior(false)
 },[invitationAccepted,priorAllowed])
 useEffect(()=>{
   setIdentity(null);setStageToken('');setPersonal(null);setReviewedFieldProof('');setReviewedFieldNotice('');setReviewedGrant(null)
   if(!invitationAccepted||!wantsMemory){setLoadingIdentity(false);return}
   const controller=new AbortController()
   setLoadingIdentity(true);setFailed(false)
   void fetch('/api/app/my-coach/staged-memory',{
     method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,
     headers:{'Content-Type':'application/json'},body:JSON.stringify({stage:'identity',provider,
       consent:{sessionAccepted:true,priorSessions:priorAllowed,providerSharing:true}}),
   }).then(async response=>{
     if(!response.ok)throw Error('UNAVAILABLE')
     const value=await response.json()
     if(value?.schema!=='hh-my-coach-staged-memory-v1'||value.stage!=='identity'||
        typeof value.stageToken!=='string'||value.stageToken.length>140)throw Error('INVALID')
     if(controller.signal.aborted)return
     setIdentity(value.prior||null);setStageToken(value.stageToken)
     if(typeof value.reviewedFieldProof==='string'&&/^[0-9a-f]{64}$/.test(value.reviewedFieldProof))
       setReviewedFieldProof(value.reviewedFieldProof)
     if(typeof value.reviewedFieldNotices?.[lang]==='string')setReviewedFieldNotice(value.reviewedFieldNotices[lang])
   }).catch(()=>{if(!controller.signal.aborted)setFailed(true)})
     .finally(()=>{if(!controller.signal.aborted)setLoadingIdentity(false)})
   return()=>controller.abort()
 },[provider,invitationAccepted,wantsMemory,priorAllowed,focusRevision,lang])

 useEffect(()=>{
   if(!reviewedGrant)return
   const timer=setTimeout(()=>setReviewedGrant(current=>current===reviewedGrant?null:current),
     Math.max(0,reviewedGrant.expiresAt-Date.now()))
   return()=>clearTimeout(timer)
 },[reviewedGrant])

 async function changeReviewedPermission(enabled){
   if(!reviewedSessionActive||!contextSessionToken||!contextAccountId||reviewedBusy)return
   if(!enabled){onReviewedFieldsWithdraw?.();setReviewedGrant(null)}
   setReviewedBusy(true);setReviewedError(false)
   try{
     const response=await fetch('/api/app/my-coach/staged-memory',{
       method:'POST',credentials:'same-origin',cache:'no-store',
       headers:{'Content-Type':'application/json','X-HH-Account-ID':contextAccountId},
       body:JSON.stringify({stage:'reviewed_fields',provider:'groq',decision:enabled?'grant':'revoke',
         contextSessionToken,...(enabled?{stageToken,reviewProof:reviewedFieldProof,confirmed:true}:{})}),
     })
     if(!response.ok)throw Error('UNAVAILABLE')
     const result=await response.json()
     if(enabled){
       if(result.granted!==true||!Number.isSafeInteger(result.expiresAt)||result.expiresAt<=Date.now())
         throw Error('UNAVAILABLE')
       setReviewedGrant({stageToken,sessionToken:contextSessionToken,expiresAt:result.expiresAt})
     }
   }catch{setReviewedError(true)}
   finally{setReviewedBusy(false)}
 }

 useEffect(()=>{
   setPersonal(null);setSharePersonal(false);setShareAxes(false)
   if(!identityConfirmed||!focusConfirmed||!stageToken||!effectiveTopicKey||!(allowGoals||allowProfile||assessmentsAllowed)){
     setLoadingPersonal(false);return
   }
   const controller=new AbortController()
   setLoadingPersonal(true)
   void fetch('/api/app/my-coach/staged-memory',{
     method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,
     headers:{'Content-Type':'application/json'},body:JSON.stringify({stage:'personal',provider,
       topicKey:effectiveTopicKey,stageToken,...(contextSessionToken?{contextSessionToken}:{}),consent:{sessionAccepted:true,providerSharing:true,
         goals:allowGoals,profile:allowProfile,assessments:assessmentsAllowed}}),
   }).then(async response=>{
     if(!response.ok)throw Error('UNAVAILABLE')
     const value=await response.json()
     if(value?.schema!=='hh-my-coach-staged-memory-v1'||value.stage!=='personal')throw Error('INVALID')
     if(!controller.signal.aborted)setPersonal(value)
   }).catch(()=>{if(!controller.signal.aborted)setFailed(true)})
     .finally(()=>{if(!controller.signal.aborted)setLoadingPersonal(false)})
   return()=>controller.abort()
 },[identityConfirmed,focusConfirmed,stageToken,provider,effectiveTopicKey,allowGoals,allowProfile,assessmentsAllowed,contextSessionToken,contextRevision])

 useEffect(()=>{
   const invalidate=()=>setFocusRevision(value=>value+1)
   window.addEventListener('focus',invalidate)
   return()=>window.removeEventListener('focus',invalidate)
 },[])

 useEffect(()=>{
   lastCallback.current?.({provider,prior:priorAllowed?identity:null,stageToken,personal,
     allowGoals,allowProfile,assessmentsAllowed,sharePersonal,sharePrior,shareAxes,topicKey,invitationAccepted,
     shareReviewedFields:provider==='groq'&&sharePrior&&shareReviewedFields,
     loading:loadingIdentity||loadingPersonal})
 },[provider,identity,stageToken,personal,priorAllowed,allowGoals,allowProfile,
   assessmentsAllowed,sharePersonal,sharePrior,shareAxes,topicKey,invitationAccepted,loadingIdentity,loadingPersonal,shareReviewedFields])

 return <section className={styles.goalPrivacy} data-coach-staged-memory aria-label={t.title}>
   <label data-coach-prior-session-opt-in>
     <input type="checkbox" checked={priorAllowed} disabled={reviewedBusy} onChange={event=>{
       if(!event.target.checked){if(shareReviewedFields)void changeReviewedPermission(false);setSharePrior(false)}
       onPriorAllowed?.(event.target.checked)
     }}/>
     {' '}{t.prior}
   </label>
   <small>{sharingEligible?t.other:t.extra}</small>
   {invitationAccepted&&wantsMemory&&loadingIdentity?<p role="status">{t.loading}</p>:null}
   {invitationAccepted&&priorAllowed&&identity&&!loadingIdentity?<div data-coach-prior-summary>
     <p>{identity.hasPreviousSession?t.found:t.none}
       {identity.preferredName?' · '+t.name+': '+identity.preferredName:''}</p>
     {identity.hasPreviousSession&&<p>{identity.previous?.[0]?.date||''} · {identity.previous?.[0]?.topic||''}</p>}
     {identityConfirmed&&identity.hasPreviousSession&&<div>
       {identity.foundation&&<p>{(identity.foundationKind==='introductory'?
       (identity.foundationSearchComplete?{ru:'Вводная сессия',en:'Introductory session',es:'Sesión introductoria'}:
       {ru:'Найдена вводная сессия (самая ранняя ещё не проверена)',en:'Introductory session found (earliest not yet verified)',es:'Sesión introductoria encontrada (la primera aún no está verificada)'}):
       {ru:'Самая ранняя сохранённая сессия (не подтверждена как вводная)',en:'Earliest saved session (not verified as introductory)',es:'Primera sesión guardada (no verificada como introductoria)'})[lang]}: {[identity.foundation.date,identity.foundation.topic,identity.foundation.clientConclusions,identity.foundation.clientNextStep].filter(Boolean).join(' · ')}</p>}
       {identity.previous?.[1]&&<p>{[identity.previous[1].date,identity.previous[1].topic,identity.previous[1].clientConclusions,identity.previous[1].clientNextStep].filter(Boolean).join(' · ')}</p>}
       {identity.previous?.[0]?.clientConclusions&&<p>{t.recap}: {identity.previous[0].clientConclusions}</p>}
       {identity.previous?.[0]?.clientNextStep&&<p>{t.step}: {identity.previous[0].clientNextStep}</p>}
       {identity.reviewedFields?.fields?.length>0&&<details data-coach-reviewed-history>
         <summary>{({ru:'Зафиксированные ответы прошлой сессии',en:'Reviewed answers from the previous session',es:'Respuestas revisadas de la sesión anterior'})[lang]}</summary>
         <small>{identity.reviewedFields.date} · {({ru:'Исторические данные, не текущие ответы',en:'Historical data, not current answers',es:'Datos históricos, no respuestas actuales'})[lang]}</small>
         <dl>{identity.reviewedFields.fields.map(field=><div key={field.id}><dt>{field.label}</dt><dd style={{overflowWrap:'anywhere',whiteSpace:'pre-wrap'}}>{field.answer}</dd></div>)}</dl>
       </details>}
     </div>}
   </div>:null}
   {sharingEligible&&invitationAccepted&&priorAllowed&&identity&&!loadingIdentity&&
     <label data-coach-prior-provider-sharing>
       <input type="checkbox" checked={sharePrior} disabled={reviewedBusy} onChange={event=>{
         if(!event.target.checked&&shareReviewedFields)void changeReviewedPermission(false)
         setSharePrior(event.target.checked)
       }}/>
       {' '}{t.sharePrior}
     </label>}
   {invitationAccepted&&identityConfirmed&&priorAllowed&&sharePrior&&provider==='groq'&&!loadingIdentity&&
     reviewedFieldProof&&reviewedFieldNotice&&reviewedSessionActive&&contextSessionToken&&contextAccountId&&identity?.reviewedFields?.fields?.length>0&&
     <label data-coach-reviewed-fields-sharing>
       <input type="checkbox" checked={shareReviewedFields} disabled={reviewedBusy} onChange={event=>void changeReviewedPermission(event.target.checked)}/>
       {' '}{({ru:'Разрешаю Groq получить до трёх коротких подтверждённых ответов из этого протокола для текущей текстовой беседы.',en:'Allow Groq to receive up to three short reviewed answers from this protocol for the current text conversation.',es:'Autorizo a Groq a recibir hasta tres respuestas breves revisadas de este protocolo para la conversación de texto actual.'})[lang]}
       <small>{reviewedFieldNotice}</small>
     </label>}
   {reviewedError&&<p role="status">{({ru:'Не удалось обновить разрешение на отправку ответов.',en:'Could not update permission to share reviewed answers.',es:'No se pudo actualizar el permiso para compartir respuestas revisadas.'})[lang]}</p>}
   {identityConfirmed&&focusConfirmed&&<details className={styles.voicePrivacyDetails} data-coach-memory-personal>
     <summary>{t.details}</summary>
     {children}
     <label><input type="checkbox" checked={allowGoals} onChange={event=>{setSharePersonal(false);setAllowGoals(event.target.checked)}}/>{' '}{t.goals}</label>
     <label><input type="checkbox" checked={allowProfile} onChange={event=>{setSharePersonal(false);setAllowProfile(event.target.checked)}}/>{' '}{t.profile}</label>
     <label><input type="checkbox" checked={assessmentsAllowed} onChange={event=>{setSharePersonal(false);onAssessmentsAllowed?.(event.target.checked)}}/>{' '}{t.tests}</label>
     <label>{t.topic}
       <select value={topicKey} onChange={event=>{setSharePersonal(false);onTopicKey?.(event.target.value)}}>
         <option value="">{t.choose}</option>
         {coachContextTopicOptions.map(([key,en,ru,es])=><option value={key} key={key}>{lang==='ru'?ru:lang==='es'?es:en}</option>)}
       </select>
     </label>
     {loadingPersonal?<p role="status">{t.loading}</p>:null}
     {allowProfile&&personal?.profileAudit?.status==='available'&&
      <div data-coach-profile-audit role="status" aria-label={lang==='ru'?'Проверка профиля':lang==='es'?'Revisión del perfil':'Profile review'}>
        <strong>{lang==='ru'?'Смысловые оси':lang==='es'?'Ejes de sentido':'Meaning axes'} · {personal.profileAudit.summary.present}/8</strong>
        <ul>{personal.profileAudit.axes.map((axis,index)=><li key={axis.id}>
          <span>{({
            ru:['Опора','Связь','Свобода','Сила','Любовь','Достоинство','Самореализация','Признание'],
            en:['Support','Connection','Freedom','Agency','Love','Dignity','Self-realization','Recognition'],
            es:['Apoyo','Vínculo','Libertad','Acción','Amor','Dignidad','Autorrealización','Reconocimiento']
          })[lang][index]}: </span>
          <span>{axis.current===null?'—':axis.current} → {axis.desired===null?'—':axis.desired}</span>
        </li>)}</ul>
        {personal.profileAudit.goals?.status==='available'&&<p>
          {lang==='ru'?'Целей':lang==='es'?'Metas':'Goals'}: {personal.profileAudit.goals.count};
          {' '}{lang==='ru'?'без результата':lang==='es'?'sin resultado':'missing outcome'}: {personal.profileAudit.goals.missingOutcome}
        </p>}
        {personal.profileAudit.measurements?.status==='available'&&<p>
          {lang==='ru'?'Записанных измерений':lang==='es'?'Mediciones registradas':'Recorded measurements'}:
          {' '}{personal.profileAudit.measurements.count===null?'50+':personal.profileAudit.measurements.count}
          {' · '}{lang==='ru'?'не оценки смысловых осей':lang==='es'?'no son ejes':'not axis ratings'}
        </p>}
        <small>{lang==='ru'?'Данные не передаются модели автоматически. Пусто не равно нулю.':
          lang==='es'?'No se envía a IA automáticamente. Vacío no es cero.':
          'Not sent to AI automatically. Blank is not zero.'}</small>
      </div>}
    {allowProfile&&contextAccountId&&<CoachAssessmentReview key={contextAccountId+':'+(contextSessionToken||'')+':'+lang} accountId={contextAccountId} locale={lang}/>}
    {sharingEligible&&allowProfile&&personal?.profileAudit?.status==='available'&&
      <label data-coach-axes-provider-sharing>
        <input type="checkbox" checked={shareAxes}
          onChange={event=>{setSharePersonal(false);setShareAxes(event.target.checked)}}/>
        {' '}{t.shareAxes}
      </label>}
    {allowProfile&&personal?.profileAudit?.status==='unavailable'&&
      <p role="status">{lang==='ru'?'Профиль недоступен — это не значит, что он пустой.':
       lang==='es'?'Perfil no disponible; no significa que esté vacío.':
       'Profile unavailable; that does not mean it is empty.'}</p>}
    {personal?<div data-coach-personal-memory-preview><strong>{t.approved}</strong>
       {personal.context?.items?.length?
         <ul>{personal.context.items.map((item,index)=><li key={index}>{item.text}</li>)}</ul>:
         <p>{t.empty}</p>}
     </div>:null}
     {sharingEligible&&personal&&(personal.context?.items?.length||personal.profile?.preferredLanguage)&&
       <label data-coach-memory-final-sharing>
         <input type="checkbox" checked={sharePersonal} onChange={event=>setSharePersonal(event.target.checked)}/>
         {' '}{t.share}
       </label>}
   </details>}
   {failed?<p role="status">{t.unavailable}</p>:null}
 </section>
}
