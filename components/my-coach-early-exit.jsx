'use client'
import {useEffect,useRef} from 'react'
import {BookOpen,Check,Clock3,FileCheck,Hourglass,Layers,LogOut,MessageCircle,Pause,Play,PhoneOff,Sprout,UsersRound,X} from 'lucide-react'
import styles from './my-coach-early-exit.module.css'
import {expressRelaxPracticeCourseHref} from '@/lib/coaching/express-relax-completion.mjs'
import {ExpressRelaxNextLesson} from './express-relax-completion'
const copy={
 en:{title:'Leave this session?',subtitle:'Your session is not completed yet.',time:'Session time',min:'min',exit:'Exit',change:'Choose another coach',close:'Back to session',saved:'Your private draft and elapsed time will be saved. You can choose another coach on the course page. Direct cross-coach resume is not yet available.',unsaved:'Private saving is off. Leaving will not retain this conversation.',error:'Could not confirm the latest private checkpoint. Please retry or return to your session.',saving:'Saving…'},
 ru:{title:'Выйти из сессии?',subtitle:'Ваша сессия ещё не завершена.',time:'Время сессии',min:'мин',exit:'Выйти',change:'Выбрать другого коуча',close:'Вернуться к сессии',saved:'Черновик и пройденное время сохранятся в профиле. На странице курса можно выбрать другого коуча. Прямое продолжение с другим коучем пока недоступно.',unsaved:'Приватное сохранение выключено. При выходе диалог не сохранится.',error:'Не удалось подтвердить сохранение. Повторите попытку или вернитесь к сессии.',saving:'Сохраняем…'},
 es:{title:'¿Salir de esta sesión?',subtitle:'Tu sesión aún no ha terminado.',time:'Tiempo de sesión',min:'min',exit:'Salir',change:'Elegir otro coach',close:'Volver a la sesión',saved:'Se guardarán tu borrador privado y el tiempo transcurrido. Puedes elegir otro coach en la página del curso. La continuación directa con otro coach aún no está disponible.',unsaved:'El guardado privado está desactivado. Al salir no se conservará la conversación.',error:'No se pudo confirmar el último guardado. Reintenta o vuelve a la sesión.',saving:'Guardando…'}
}
const completionCopy={
 en:{title:'Session Completed!',partial:'Ready to finish?',subtitle:'Thank you for this meaningful conversation.',saved:'Your session record is saved privately. Review the available results in your Daybook.',pending:'Your private draft will be kept when you exit or go to Daybook. Open Session Results to review and explicitly save a report.',unsaved:'Private saving is off or there is no recorded client response. Open the results to review available information before leaving.',materials:'Explore in your Daybook:',results:'Session Results',next:'Recommendations & Next Steps',practice:'Practices & Materials',open:'Open Session Results',daybook:'Go to My Daybook',partialNote:'Results may be partial; only confirmed information is included.',error:'Could not confirm the session save. Retry or open the results to review.'},
 ru:{title:'Сессия завершена!',partial:'Готовы завершить сессию?',subtitle:'Спасибо за эту содержательную беседу.',saved:'Запись сессии сохранена приватно. Доступные итоги можно посмотреть в дневнике.',pending:'При выходе или переходе в дневник сохранится приватный черновик. Откройте итоги, чтобы проверить и отдельно сохранить отчёт.',unsaved:'Приватное сохранение выключено или ответов ещё нет. Перед выходом можно посмотреть доступные итоги.',materials:'В вашем дневнике:',results:'Итоги сессии',next:'Рекомендации и шаги',practice:'Практики и материалы',open:'Открыть итоги сессии',daybook:'Перейти в мой дневник',partialNote:'Итоги могут быть неполными: только подтверждённые сведения.',error:'Не удалось подтвердить сохранение. Повторите попытку или откройте итоги.'},
 es:{title:'¡Sesión completada!',partial:'¿Listo para terminar?',subtitle:'Gracias por esta conversación tan significativa.',saved:'Tu sesión se guardó de forma privada. Consulta los resultados disponibles en tu diario.',pending:'Se conservará tu borrador privado al salir o ir al diario. Abre los resultados para revisar y guardar explícitamente el informe.',unsaved:'El guardado privado está desactivado o aún no hay respuestas registradas. Revisa los resultados disponibles antes de salir.',materials:'Explora en tu diario:',results:'Resultados de la sesión',next:'Recomendaciones y próximos pasos',practice:'Prácticas y materiales',open:'Abrir resultados',daybook:'Ir a mi diario',partialNote:'Los resultados pueden ser parciales: solo incluyen datos confirmados.',error:'No se pudo confirmar el guardado. Reintenta o abre los resultados.'}
}
const nativeCopy={
 ru:{title:'Спасибо за практику!',subtitle:'Практика завершена. Что вы хотите сделать дальше?',time:'Время разговора',results:'Посмотреть протокол и итоги',daybook:'Перейти в мой дневник',switch:'Выбрать другого коуча',exit:'На главную',close:'Закрыть',note:'Микрофон выключен. В протоколе можно проверить, что сохранилось.',error:'Не удалось подтвердить сохранение проверенных данных. Повторите или посмотрите протокол.',saving:'Сохраняем проверенные данные…'},
 en:{title:'Thank you for your practice!',subtitle:'Your conversation has ended. What would you like to do next?',time:'Conversation time',results:'Review protocol and results',daybook:'Go to My Daybook',switch:'Choose another coach',exit:'Go to homepage',close:'Close',note:'The microphone is off. Open the protocol to see what was saved.',error:'Could not confirm saving reviewed data. Retry or review the protocol.',saving:'Saving reviewed data…'},
 es:{title:'¡Gracias por tu práctica!',subtitle:'Tu conversación ha terminado. ¿Qué te gustaría hacer ahora?',time:'Tiempo de conversación',results:'Ver protocolo y resultados',daybook:'Ir a mi diario',switch:'Elegir otro coach',exit:'Ir al inicio',close:'Cerrar',note:'El micrófono está apagado. Abre el protocolo para ver qué se ha guardado.',error:'No se pudo confirmar el guardado de datos revisados. Reintenta o consulta el protocolo.',saving:'Guardando datos revisados…'}
}
// Approved terminal voice-session action labels; Express handoff and paused states keep their own copy.
const nativeFinalActions={
 en:{switch:'Continue with another coach',daybook:'Check my practical exercise',exit:'Close chat, go to homepage'},
 ru:{switch:'Продолжить с другим коучем',daybook:'Посмотреть моё практическое упражнение',exit:'Закрыть чат и перейти на главную'},
 es:{switch:'Continuar con otro coach',daybook:'Consultar mi ejercicio práctico',exit:'Cerrar el chat e ir al inicio'}
}
const nativePauseCopy={
 ru:{title:'Сессия на паузе',interrupted:'Связь прервалась',subtitle:'Вы можете продолжить с того места, где остановились.',resume:'Продолжить сессию',end:'Завершить разговор',change:'Перейти к другому коучу',note:'Микрофон выключен. Время на паузе не учитывается в продолжительности разговора.',recovery:'Сессия не завершена. Продолжение зависит от доступности канала. Новый звонок возможен после подтверждения освобождения канала.',leaveInterrupted:'Выйти из прерванной сессии',chooseInterrupted:'Выбрать другого коуча'},
 en:{title:'Session paused',interrupted:'Connection interrupted',subtitle:'You can continue where you left off.',resume:'Continue session',end:'End conversation',change:'Switch to another coach',note:'The microphone is off. Paused time is not counted as conversation time.',recovery:'Your session is unfinished. Resuming depends on channel availability. A new call requires confirmed release of the voice channel.',leaveInterrupted:'Leave interrupted session',chooseInterrupted:'Choose another coach'},
 es:{title:'Sesión en pausa',interrupted:'Conexión interrumpida',subtitle:'Puedes continuar donde te quedaste.',resume:'Continuar sesión',end:'Finalizar conversación',change:'Cambiar a otro coach',note:'El micrófono está apagado. El tiempo en pausa no cuenta como tiempo de conversación.',recovery:'Tu sesión no ha terminado. La continuación depende de la disponibilidad del canal. Una llamada nueva requiere confirmar que el canal esté libre.',leaveInterrupted:'Salir de la sesión interrumpida',chooseInterrupted:'Elegir otro coach'}
}
const formatNativeTime=value=>Math.floor(value/60)+':'+String(Math.floor(value%60)).padStart(2,'0')
export default function MyCoachEarlyExit({locale,seconds,nativeEnd=false,chatAvailable=false,nextLessonCoachId=null,releaseId,expressFeedback=null,nativePaused=false,nativeInterrupted=false,resumeDisabled=false,voiceNotice='',voiceWaitSeconds=0,checkingVoice=false,onCheckVoice,onResume,onFinish,onReviewProtocol,sessionSeconds=1200,completion=false,earlyReviewAvailable=false,reviewComplete=false,saving,error,privateSave,saved=false,locked=false,claritySession=false,verifiedTime=false,crossCoach=false,onDismiss,onChoice}){
 const t=copy[locale]||copy.en,c=completionCopy[locale]||completionCopy.en,dialog=useRef(null)
 useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close()}},[])
 const chatLabel=({ru:'Открыть чат с коучем',en:'Open coach chat',es:'Abrir chat con el coach'})[locale]||'Open coach chat'
 const elapsed=Math.max(0,Number.isFinite(seconds)?seconds:0),value=Math.min(1200,elapsed)
 if(nativeEnd){
  const d=nativeCopy[locale]||nativeCopy.en,total=Number.isFinite(sessionSeconds)&&sessionSeconds>0?sessionSeconds:1200,spent=Math.min(elapsed,total)
  const p=nativePauseCopy[locale]||nativePauseCopy.en,canContinue=nativePaused||nativeInterrupted
  const expressModal=!canContinue&&Boolean(nextLessonCoachId)
  const finalActions=nativeFinalActions[locale]||nativeFinalActions.en
  const short=({ru:{results:'Протокол',switch:'Другой коуч',daybook:'Дневник',exit:'Главная',exercises:'Упражнения',cabinet:'Кабинет'},en:{results:'Protocol',switch:'Other coach',daybook:'Daybook',exit:'Home',exercises:'Exercises',cabinet:'My cabinet'},es:{results:'Protocolo',switch:'Otro coach',daybook:'Diario',exit:'Inicio',exercises:'Ejercicios',cabinet:'Mi espacio'}})[locale]||{results:'Protocol',switch:'Other coach',daybook:'Daybook',exit:'Home',exercises:'Exercises',cabinet:'My cabinet'}
  return <dialog ref={dialog} className={styles.dialog} data-completion={canContinue?undefined:"true"} data-coach-native-end-actions data-express-relax-modal={expressModal?'true':undefined} data-coach-native-paused={nativePaused||undefined} data-coach-native-interrupted={nativeInterrupted||undefined} aria-labelledby="coach-exit-title" aria-describedby="coach-exit-description" onCancel={event=>{event.preventDefault();if(!saving)onDismiss()}}>
   <button type="button" className={styles.close} aria-label={d.close} onClick={onDismiss} disabled={saving}><X size={23}/></button>
   {!expressModal&&<><div className={styles.art} aria-hidden="true"><span>{canContinue?<Pause size={45} strokeWidth={2}/>:<Check size={53} strokeWidth={2.5}/>}</span><i>✧</i><i>✦</i></div>
   <h2 id="coach-exit-title">{nativeInterrupted?p.interrupted:nativePaused?p.title:d.title}</h2><p id="coach-exit-description" className={styles.subtitle}>{canContinue?p.subtitle:d.subtitle}</p>
   <div className={styles.time}><Clock3 size={28} aria-hidden="true"/><div><strong>{d.time}: {formatNativeTime(spent)} / {formatNativeTime(total)}</strong><progress max={total} value={spent} aria-label={d.time}/></div></div>
   <p className={styles.note}>{nativeInterrupted?p.recovery:nativePaused?p.note:d.note}</p></>}
   {canContinue&&voiceNotice&&<p role="status" className={styles.note} data-native-interruption-detail>{voiceNotice}</p>}
   {nativeInterrupted&&voiceWaitSeconds>0&&<p className={styles.note} data-native-recovery-wait>{({ru:'Проверка резерва через',en:'Reservation recheck in',es:'Comprobación de reserva en'})[locale]||'Reservation recheck in'} {formatNativeTime(voiceWaitSeconds)}</p>}
   {error&&<p role="alert" className={styles.error}>{d.error}</p>}{saving&&<p role="status">{d.saving}</p>}
   {expressModal&&(expressFeedback||<ExpressRelaxNextLesson coachId={nextLessonCoachId} locale={locale} releaseId={releaseId} busy={saving} compact onContinue={()=>onChoice('next-lesson')}/>)}
   {expressModal?<><button type="button" className={styles.handoffSwitch} disabled={saving} onClick={()=>onChoice('switch')} data-native-end-switch><UsersRound size={23}/>{d.switch}</button>
    {expressRelaxPracticeCourseHref(locale,nextLessonCoachId)&&<button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('exercises')} data-native-end-exercises><Sprout size={21}/>{short.exercises}</button>}
   <details className={styles.handoffMore}><summary>{({ru:'Протокол, дневник и другие действия',en:'Protocol, Daybook and more',es:'Protocolo, diario y más'})[locale]||'Protocol, Daybook and more'}</summary><div className={styles.actions}>
    <button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('results')} data-native-end-results aria-label={d.results}><FileCheck size={21}/>{short.results}</button>
    {chatAvailable&&<button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('chat')} data-native-end-chat><MessageCircle size={21}/>{chatLabel}</button>}
    <button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('daybook')} data-native-end-daybook aria-label={d.daybook}><BookOpen size={21}/>{short.daybook}</button>
    <button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('cabinet')} data-native-end-cabinet><Layers size={21}/>{short.cabinet}</button>
    <button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('exit')} data-native-end-home aria-label={d.exit}><LogOut size={21}/>{short.exit}</button>
   </div></details></>:<div className={styles.actions}>
    {canContinue?<><button type="button" className={styles.switch} disabled={saving||resumeDisabled} onClick={onResume} data-native-resume-session><Play size={26}/>{p.resume}</button>
    {nativeInterrupted&&onCheckVoice&&<button type="button" className={styles.exit} disabled={saving||checkingVoice} onClick={onCheckVoice} data-native-recovery-recheck>{checkingVoice?({ru:'Проверяем…',en:'Checking…',es:'Comprobando…'})[locale]||'Checking…':({ru:'Проверить доступность',en:'Check availability',es:'Comprobar disponibilidad'})[locale]||'Check availability'}</button>}
    {onReviewProtocol&&<button type="button" className={styles.exit} disabled={saving} onClick={onReviewProtocol} data-native-paused-protocol><FileCheck size={24}/>{short.results}</button>}
    {nativePaused&&<button type="button" className={styles.exit} disabled={saving} onClick={onFinish} data-native-finish-paused><PhoneOff size={26}/>{p.end}</button>}
    {nativePaused&&<button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('switch')} data-native-pause-switch><UsersRound size={26}/>{p.change}</button>}
    {nativeInterrupted&&<><button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('switch')} data-native-interrupted-switch><UsersRound size={26}/>{p.chooseInterrupted}</button>
    <button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('exit')} data-native-interrupted-exit><LogOut size={26}/>{p.leaveInterrupted}</button></>}</>:<>
    <button type="button" className={styles.switch} disabled={saving} onClick={()=>onChoice('results')} data-native-end-results aria-label={d.results}><FileCheck size={26}/>{expressModal?short.results:d.results}</button>
    {chatAvailable&&<button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('chat')} data-native-end-chat><MessageCircle size={26}/>{chatLabel}</button>}
    <button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('switch')} data-native-end-switch aria-label={finalActions.switch}><UsersRound size={26}/>{finalActions.switch}</button>
    <button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('daybook')} data-native-end-daybook aria-label={finalActions.daybook}><BookOpen size={26}/>{finalActions.daybook}</button>
    <button type="button" className={styles.closeChat} disabled={saving} onClick={()=>onChoice('exit')} data-native-end-home aria-label={finalActions.exit}><LogOut size={26}/>{finalActions.exit}</button>
    </>}
   </div>}
  </dialog>
 }
 const completeTitle=reviewComplete===true
 const clarityCopy=({
  en:{unknown:'Session time not verified',saved:'Your private dialogue will remain saved. Verified minutes are retained by the server.',handoff:' You can select another coach for this same course day and review the saved session before continuing.',pending:' You can choose another coach; voice continuation is not available yet.'},
  ru:{unknown:'Время сессии не подтверждено',saved:'Приватный диалог останется в кабинете. Подтверждённые минуты сохраняются на сервере.',handoff:' Вы можете выбрать другого коуча для этого дня курса и ознакомиться с сохранённой сессией перед продолжением.',pending:' Можно выбрать другого коуча; голосовое продолжение пока недоступно.'},
  es:{unknown:'Tiempo de sesión no verificado',saved:'Tu diálogo privado quedará guardado. El servidor conserva los minutos verificados.',handoff:' Puedes elegir otro coach para este mismo día del curso y revisar la sesión guardada antes de continuar.',pending:' Puedes elegir otro coach; la continuación por voz aún no está disponible.'}
 })[locale]||{unknown:'Session time not verified',saved:'Your private dialogue will remain saved.',handoff:'',pending:' Voice continuation is not available yet.'}
 const unknown=claritySession&&!verifiedTime
 const note=completion?(saved?c.saved:privateSave?c.pending:c.unsaved):privateSave?(claritySession?clarityCopy.saved+(crossCoach?clarityCopy.handoff:clarityCopy.pending):t.saved):t.unsaved
 return <dialog ref={dialog} className={styles.dialog} data-completion={completion?'true':undefined} aria-labelledby="coach-exit-title" aria-describedby="coach-exit-description" onCancel={event=>{event.preventDefault();if(!locked)onDismiss()}} data-coach-early-exit={completion?undefined:true} data-coach-completion={completion?true:undefined}>
  <button type="button" className={styles.close} aria-label={t.close} onClick={onDismiss} disabled={saving||locked}><X size={23}/></button>
  <div className={styles.art} aria-hidden="true"><span>{completion?<Check size={53} strokeWidth={2.5}/>:<Hourglass size={53} strokeWidth={1.45}/>}</span><i>✧</i><i>✦</i></div>
  <h2 id="coach-exit-title">{completion?(completeTitle?c.title:c.partial):t.title}</h2><p className={styles.subtitle} id="coach-exit-description">{completion?c.subtitle:t.subtitle}</p>
  <div className={styles.ornament} aria-hidden="true">✧</div>
  <div className={styles.time}><Clock3 size={28} aria-hidden="true"/><div><strong data-coach-exit-time-verified={claritySession?String(verifiedTime):undefined}>{unknown?clarityCopy.unknown:t.time+': '+Math.floor(elapsed/60)+' / 20 '+t.min}</strong>{!unknown&&<progress max={1200} value={value} aria-label={t.time}/>}</div></div>
  <p className={styles.note}>{note}</p>
  {completion&&<><p className={styles.partialNote}>{c.partialNote}</p><div className={styles.materials}><strong>{c.materials}</strong><div><span><FileCheck size={27} aria-hidden="true"/>{c.results}</span><span><Sprout size={27} aria-hidden="true"/>{c.next}</span><span><Layers size={27} aria-hidden="true"/>{c.practice}</span></div></div></>}
  {error&&<p role="alert" className={styles.error}>{completion?c.error:t.error}</p>}
  {saving&&<p role="status">{t.saving}</p>}
  <div className={styles.actions}>
   {completion?<><button type="button" className={styles.switch} onClick={()=>onChoice('results')} disabled={saving} data-coach-completion-results><FileCheck size={26}/>{c.open}</button>
   {chatAvailable&&<button type="button" className={styles.exit} disabled={saving} onClick={()=>onChoice('chat')} data-coach-completion-chat><MessageCircle size={26}/>{chatLabel}</button>}
   <button type="button" className={styles.exit} onClick={()=>onChoice('daybook')} disabled={saving} data-coach-completion-daybook><BookOpen size={26}/>{c.daybook}</button>
   <button type="button" className={styles.exit} onClick={()=>onChoice('exit')} disabled={saving} data-coach-completion-exit><LogOut size={26}/>{t.exit}</button></>:<>{earlyReviewAvailable&&<button type="button" className={styles.switch} onClick={()=>onChoice('results')} disabled={saving} data-coach-early-results><FileCheck size={26}/>{c.open}</button>}
   <button type="button" className={styles.exit} onClick={()=>onChoice('exit')} disabled={saving}><LogOut size={26}/>{t.exit}</button>
   <button type="button" className={styles.switch} onClick={()=>onChoice('switch')} disabled={saving}><UsersRound size={27}/>{t.change}</button></>}
  </div>
 </dialog>
}
