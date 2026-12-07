'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {ProgramStartLink} from './clarity-program'
import {GAD7_RU_V1} from '@/data/assessments/gad7-ru-v1'
import {PHQ_RU,PHQ_ANCHORS_RU,sumComplete,level,importedWho,safety,ranges,wellbeingSnapshot,wellbeingReportText,WELLBEING_REPORT_TAG,previousWellbeingReport,wellbeingChanges,wellbeingAnswerTransition} from '@/lib/app/wellbeing-golden.mjs'
import styles from './discovery-golden-frame.module.css'
import AssessmentVoice from './assessment-voice'
import DiscoveryWelcome from './discovery-welcome'
import {DISCOVERY_WELLBEING_WELCOME} from '@/lib/app/discovery-coach-profile.mjs'
import {Flower2} from 'lucide-react'

const COURSE='/ru/app/daybook/self-discovery?version=13'
const WHO='https://www.who.int/ru/publications/m/item/WHO-UCN-MSD-MHE-2024.01'
const PHQ='https://www.phqscreeners.com/select-screener'
const TITLES=['Настроение','Тревога','Ресурсы','Результаты']
const INSTRUMENTS=[
 {key:'phq',code:'PHQ-9',title:'Настроение и силы',questions:PHQ_RU,anchors:PHQ_ANCHORS_RU,max:27,intro:'Вспомните последние две недели — не только сегодняшний день. Отметьте, как часто вас беспокоили перечисленные состояния.'},
 {key:'gad',code:'GAD-7',title:'Тревога и напряжение',questions:GAD7_RU_V1.questions.map(q=>q.text),anchors:GAD7_RU_V1.responseAnchors,max:21,intro:'Теперь обратим внимание на беспокойство. Не нужно искать причины — только вспомнить частоту переживаний.'},
 {key:'who',code:'WHO-5',title:'Внутреннее благополучие',max:100,intro:'А теперь обратим внимание на другую сторону вашего самочувствия: благополучие и восстановление.'}
]
const STEPS=[{kind:'cover',stage:0},{kind:'intro',stage:0},...PHQ_RU.map((q,i)=>({kind:'question',stage:0,i,q})),{kind:'impact',stage:0},{kind:'intro',stage:1},...INSTRUMENTS[1].questions.map((q,i)=>({kind:'question',stage:1,i,q})),{kind:'who',stage:2},{kind:'summary',stage:3},...INSTRUMENTS.map((_,i)=>({kind:'detail',stage:3,i})),{kind:'plan',stage:3},{kind:'reflection',stage:3},{kind:'end',stage:3}]
const IMPACT=['Совсем не трудно','Немного трудно','Очень трудно','Чрезвычайно трудно']
const BAND={phq:['Минимальная выраженность','Лёгкая выраженность','Умеренная выраженность','Умеренно тяжёлая выраженность','Тяжёлая выраженность'],gad:['Минимальная выраженность','Лёгкая выраженность','Умеренная выраженность','Тяжёлая выраженность'],who:['Порог не пересечён','Сниженное благополучие']}
const FOCUS={phq:['Интерес к делам','Настроение','Сон','Силы','Аппетит','Отношение к себе','Концентрация','Темп движений и речи'],gad:['Тревога','Контроль беспокойства','Разные поводы для беспокойства','Расслабление','Двигательное беспокойство','Раздражительность','Страх']}
const COLORS=['#39855f','#bb9b3f','#ce8d3d','#b56845','#a44840']
const card={border:'1px solid #dfbd85',borderRadius:13,background:'#fffaf0',padding:12,margin:'9px 0'}
const small={fontSize:13,color:'#72502c'}
function Safety(){return <div role="alert"><h2 style={{fontSize:21}}>Сейчас важна ваша безопасность</h2><p>Этот ответ заслуживает внимания независимо от общего балла. Если вы можете причинить себе вред сейчас или не уверены, что в безопасности, обратитесь в местную экстренную службу или ближайшее отделение неотложной помощи.</p><p>В Канаде можно позвонить или написать <a href="https://988.ca/" target="_blank" rel="noreferrer">9-8-8</a>; при непосредственной опасности — 911. В других странах: <a href="https://findahelpline.com/" target="_blank" rel="noreferrer">найти кризисную помощь</a>.</p><p>Если непосредственной опасности нет, всё равно как можно скорее обсудите эти мысли с живым специалистом. Можно попросить доверенного человека побыть рядом. Сервис не следит за вашими ответами в реальном времени.</p></div>}
function Gauge({instrument,value,large=false}){
 const {key,max}=instrument,bounds=ranges[key],width=large?200:104
 const point=t=>[60+45*Math.cos(Math.PI*(1-t)),53-45*Math.sin(Math.PI*(1-t))]
 const colors=key==='who'?[COLORS[2],COLORS[0]]:COLORS
 return <svg viewBox="0 0 120 83" role="img" aria-label={value===null?'Не измерено':String(value)+' из '+max} style={{display:'block',width,maxWidth:'100%',margin:large?'auto':0,flexShrink:0}}>
 {bounds.slice(0,-1).map((lo,i)=>{const a=Math.max(0,(lo-(i?0.5:0))/max)+.009;const b=Math.min(1,(bounds[i+1]-.5)/max)-.009;const [x,y]=point(a),[X,Y]=point(b);return <path key={lo} d={'M'+x+' '+y+' A45 45 0 0 1 '+X+' '+Y} fill="none" stroke={value===null?'#d8c8a9':colors[i]} strokeWidth="8" strokeLinecap="round"/>})}
 {value!==null&&<><line x1="60" y1="53" x2={60+36*Math.cos(Math.PI*(1-value/max))} y2={53-36*Math.sin(Math.PI*(1-value/max))} stroke="#543c27" strokeWidth="2.6" strokeLinecap="round"/><circle cx="60" cy="53" r="3.3" fill="#543c27"/></>}
 <text x="60" y="71" fontSize="21" fontWeight="750" textAnchor="middle" fill="#392313">{value===null?'—':value}</text><text x="60" y="81" fontSize="9" textAnchor="middle" fill="#805a2c">из {max}</text></svg>
}
function interpretation(s,v){if(v===null)return 'Не измерено — недостаточно ответов или балл не внесён.'
 return BAND[s.key][level(s.key,v)]
}
function advice(s,v){
 if(v===null)return 'Если хотите, вернитесь к пропущенным ответам или внесите итог из официального бланка. Без полного измерения нельзя делать вывод.'
 if(s.key==='who')return v<52?'Стоит обсудить снижение благополучия со специалистом, особенно если оно сохраняется или мешает обычной жизни. Можно также обратить внимание на отдых и доступную поддержку.':'По этой шкале не достигнут порог сниженного благополучия. Это не исключает других трудностей; сохраняйте то, что поддерживает вас.'
 if(v>=15)return 'Симптомы выражены заметно. Организуйте консультацию врача или специалиста по психическому здоровью в ближайшее время; при ухудшении обратитесь раньше.'
 if(v>=10)return 'Симптомы могут заслуживать профессионального внимания. Обсудите результат с врачом или специалистом, особенно если страдает повседневная жизнь.'
 if(v>=5)return 'Отметьте, в какие моменты эти переживания усиливаются и что помогает. При сохраняющихся симптомах или трудностях в обычной жизни обсудите их со специалистом.'
 return 'По этой шкале выраженность симптомов минимальна. Поддерживайте полезные привычки; если есть беспокоящие симптомы, результат не отменяет обращения за помощью.'
}
function Coach(){return <div style={{display:'flex',alignItems:'center',gap:10,color:'#07553d',margin:'10px 0'}}><span aria-hidden="true" style={{borderRadius:'50%',background:'#f7e4bc',border:'1px solid #d9b16f',width:38,height:38,display:'grid',placeItems:'center',font:'bold 20px Georgia',color:'#654520'}}>М</span><span><strong>Мира</strong><br/><small style={small}>Ваш проводник</small></span></div>}
export default function WellbeingGolden(){
 const [auth,setAuth]=useState({status:'loading'}),[reload,setReload]=useState(0),[cursor,setCursor]=useState(0)
 const [voiceMode,setVoiceMode]=useState('text')
 const [answers,setAnswers]=useState([Array(9).fill(null),Array(7).fill(null)]),[impact,setImpact]=useState(null),[who,setWho]=useState('')
 const [consent,setConsent]=useState(false),[safetyAck,setSafetyAck]=useState(false),[plan,setPlan]=useState(''),[observation,setObservation]=useState(''),[action,setAction]=useState('')
 const [saveConsent,setSaveConsent]=useState(false),[saveState,setSaveState]=useState('idle'),[history,setHistory]=useState({status:'idle'})
 const owner=useRef(null),panel=useRef(null),saveRef=useRef(null),historyEpoch=useRef(0)
 const reset=useCallback(()=>{setVoiceMode('text');setCursor(0);setAnswers([Array(9).fill(null),Array(7).fill(null)]);setImpact(null);setWho('');setConsent(false);setSafetyAck(false);setPlan('');setObservation('');setAction('');setSaveConsent(false);setSaveState('idle');setHistory({status:'idle'});saveRef.current?.saver.discard();saveRef.current=null;historyEpoch.current++},[])
 useEffect(()=>{
  let alive=true,seq=0,channel
  const clear=(status)=>{owner.current=null;reset();setAuth({status})}
  async function check(){const request=++seq;try{
   const data=await appFetch('bootstrap')
   if(!alive||request!==seq)return
   if(!data.account?.id||data.account.onboardingState!=='active'){clear('guest');return}
   if(owner.current&&owner.current!==data.account.id)reset()
   owner.current=data.account.id;setAuth({status:'ready'})
  }catch(error){if(alive&&request===seq)clear(error.status===401||error.status===403?'guest':'error')}}
  function changed(){if(document.visibilityState==='visible'){setAuth({status:'loading'});void check()}else{seq++;setAuth({status:'loading'})}}
  function hide(){seq++;clear('loading')}
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out'){seq++;clear('guest')}}}catch{}
  void check();document.addEventListener('visibilitychange',changed);window.addEventListener('pagehide',hide);window.addEventListener('pageshow',changed)
  return()=>{alive=false;seq++;owner.current=null;saveRef.current?.saver.discard();saveRef.current=null;historyEpoch.current++;channel?.close();document.removeEventListener('visibilitychange',changed);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',changed)}
 },[reload,reset])
 useEffect(()=>{if(panel.current){panel.current.scrollTop=0;const h=panel.current.querySelector('h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}},[cursor])
 const step=STEPS[cursor],s=INSTRUMENTS[step.stage],risk=safety(answers[0])
 const values=[sumComplete(answers[0],9),sumComplete(answers[1],7),importedWho(who)]
 const completed=[answers[0].every(v=>v!==null),answers[1].every(v=>v!==null),values[2]!==null,cursor===STEPS.length-1]
 const answered=answers.flat().filter(v=>v!==null).length
 const go=i=>setCursor(Math.max(0,Math.min(STEPS.length-1,i)))
 const next=()=>{if(locked)return;if(step.kind==='cover')setConsent(true);if(STEPS[cursor+1]?.kind==='impact'&&!answers[0].some(v=>v>0))go(cursor+2);else go(cursor+1)}
 const back=()=>{if(STEPS[cursor-1]?.kind==='impact'&&!answers[0].some(v=>v>0))go(cursor-2);else go(cursor-1)}
 const pick=(value)=>{
  if(locked)return
  const transition=wellbeingAnswerTransition(STEPS,cursor,answers,value)
  if(!transition)return
  setAnswers(transition.answers)
  if(step.stage===0&&step.i===8)setSafetyAck(false)
  go(transition.cursor)
 }
 const chooseImpact=value=>{if(locked||step.kind!=='impact')return;setImpact(value);next()}
 const jump=(kind,i)=>{const index=STEPS.findIndex(x=>x.kind===kind&&(i===undefined||x.i===i));if(index>=0)go(index)}
 const priority=risk?'Приоритет — безопасность и поддержка живого специалиста.':values[0]>=15||values[1]>=15?'Рекомендуется консультация специалиста в ближайшее время.':values[0]>=10||values[1]>=10||values[2]!==null&&values[2]<52||impact>=2?'Стоит обсудить самочувствие со специалистом.':values.some(v=>v===null)?'Часть показателей не измерена. Выводы только по заполненным шкалам.':'Посмотрите, что уже помогает вам сохранять и восстанавливать силы.'
 const choices=risk?['Связаться с живым специалистом или кризисной службой','Попросить доверенного человека побыть рядом']:['Обсудить результат со специалистом','Выбрать время для сна и восстановления','Обратиться к близкому человеку за поддержкой','Запланировать посильную приятную активность','Повторить измерение через 14 дней','Свой небольшой шаг']
 const question=step.kind==='question',selected=question?answers[step.stage][step.i]:null
 const locked=auth.status!=='ready'
 const showManualNext=locked||!question&&step.kind!=='impact'||question&&step.stage===0&&step.i===8&&risk
 // Only authored static copy, never the chosen answer, result, plan or journal text.
 const voiceText=step.kind==='cover'?'Моё самочувствие. Мне интересно, как вы себя чувствовали в последнее время. Сегодня попробуем увидеть, что требует внимания, а что помогает вам восстанавливаться.':step.kind==='intro'?s.intro:step.kind==='question'?step.q:step.kind==='impact'?'Насколько трудно было справляться с обычными делами?':step.kind==='who'?s.intro:step.kind==='summary'?'Моя карта самочувствия. Последние 14 дней. Три независимых показателя.':step.kind==='detail'?INSTRUMENTS[step.i].title:step.kind==='plan'?'Что поможет мне сейчас?':step.kind==='reflection'?'Что вы сейчас лучше понимаете о своём самочувствии?':step.kind==='end'?'Занятие завершено. Моё самочувствие.':null
 const voiceItem=voiceText?{id:'wellbeing-v1:'+step.kind+':'+step.stage+':'+(step.i??0),locale:'ru',text:voiceText}:null
 const nextDisabled=locked||question&&(selected===null||step.stage===0&&step.i===8&&risk&&!safetyAck)||step.kind==='impact'&&impact===null||step.kind==='who'&&values[2]===null
 async function saveReport(){
  const accountId=owner.current
  if(!accountId||locked||step.kind!=='end'||!saveConsent||saveState==='saved'||saveRef.current?.busy)return
  if(!saveRef.current){
   const measuredAt=new Date().toISOString(),snapshot=wellbeingSnapshot(values,measuredAt)
   if(!snapshot)return
   const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
   saveRef.current={accountId,saver:createJournalSaver(appFetch,accountId),draft:{id:crypto.randomUUID(),revision:0,text:wellbeingReportText(snapshot,{observation,action,plan}),tags:[WELLBEING_REPORT_TAG,'self-discovery'],kind:'note',locale:'ru',timezone,localDay:localJournalDay(measuredAt,timezone),goalId:null},busy:false,savedId:null}
  }
  const attempt=saveRef.current
  if(attempt.accountId!==accountId)return
  attempt.busy=true;setSaveState('saving')
  try{const saved=await attempt.saver.save(attempt.draft);if(saveRef.current!==attempt||owner.current!==accountId)return;attempt.savedId=saved.id;setSaveState('saved')}
  catch(e){if(saveRef.current===attempt&&owner.current===accountId){if(e.status===401||e.status===403||e.code==='ACCOUNT_CHANGED'){owner.current=null;reset();setAuth({status:'guest'})}else setSaveState('error')}}
  finally{attempt.busy=false}
 }
 async function loadPrevious(){
  const accountId=owner.current
  if(!accountId||locked||history.status==='loading'||saveState==='saving')return
  const token=++historyEpoch.current
  const isCurrent=()=>owner.current===accountId&&historyEpoch.current===token
  setHistory({status:'loading'})
  try{const data=await collectJournalExport(appFetch,accountId,isCurrent);if(isCurrent())setHistory({status:'ready',record:previousWellbeingReport(data.entries,saveRef.current?.savedId||saveRef.current?.draft.id)})}
  catch(e){if(isCurrent()){if(e.status===401||e.status===403||e.code==='ACCOUNT_CHANGED'){owner.current=null;reset();setAuth({status:'guest'})}else setHistory({status:'error'})}}
 }
 function comparison(){
  const prev=history.record,changes=prev?wellbeingChanges(values,prev.values):[]
  return <div style={card}><strong>Динамика самочувствия</strong><p style={small}>Сравнение только с ранее сохранённой личной самопроверкой этой версии; изменение баллов не является диагнозом.</p>{history.status==='ready'?(prev?<><p>Предыдущее измерение: {new Date(prev.measuredAt).toLocaleDateString('ru-RU')}</p>{INSTRUMENTS.map((item,i)=><p key={item.key}><strong>{item.code}</strong> · {prev.values[i]===null?'—':prev.values[i]} → {values[i]===null?'—':values[i]} {changes[i]===null?'(нет сопоставления)':'('+ (changes[i]>0?'+':'')+changes[i]+')'}</p>)}</>:<p>Предыдущих отчётов этой версии нет.</p>):history.status==='loading'?<p role="status">Загружаем личную историю…</p>:history.status==='error'?<p role="alert">Не удалось открыть историю. Попробуйте снова.</p>:null}<button type="button" className={styles.secondary} disabled={history.status==='loading'||saveState==='saving'} onClick={()=>void loadPrevious()}>{history.status==='ready'?'Обновить сравнение':'Сравнить с предыдущим результатом'}</button></div>
 }
 function results(){return INSTRUMENTS.map((item,i)=><article key={item.key} style={{...card,display:'flex',alignItems:'center',gap:12}}><Gauge instrument={item} value={values[i]}/><div><small style={small}>{item.code}</small><strong style={{display:'block'}}>{item.title}</strong><p style={small}>{interpretation(item,values[i])}</p><button className={styles.secondary} style={{minHeight:40,fontSize:13,padding:6}} disabled={saveState!=='idle'} onClick={()=>jump('detail',i)}>Подробнее →</button></div></article>)}
 function option(text,i,active,fn){return <button key={i} type="button" aria-pressed={active} onClick={fn}><span aria-hidden="true" style={{width:20,height:20,border:'1px solid #a98b56',borderRadius:'50%',display:'grid',placeItems:'center',flexShrink:0}}>{active?'●':''}</span>{text}</button>}
 return <section className={styles.frame} data-wellbeing-golden="v1" data-discovery-mobile-v2>
 <div className={styles.inner}>
  <header className={styles.header}><div className={styles.mobileBrand}><Flower2 size={23} aria-hidden="true"/><span>Holistic House</span></div><p>Самопознание · Моё самочувствие</p><ol className={styles.rail} style={{gridTemplateColumns:'repeat(4,minmax(0,1fr))'}}>{TITLES.map((label,i)=><li key={label} aria-current={(locked?0:step.stage)===i?'step':undefined} data-complete={!locked&&i<step.stage&&completed[i]?'true':undefined}><span>{!locked&&i<step.stage&&completed[i]?'✓':i+1}</span><small>{label}</small></li>)}</ol></header>

  <div ref={panel} className={step.kind==='cover'||locked?`${styles.card} ${styles.wellbeingCover}`:styles.card} aria-live="polite">
   {!locked&&step.kind!=='cover'&&<AssessmentVoice locale="ru" mode={voiceMode} onModeChange={setVoiceMode} item={voiceItem} enabled={!risk&&consent}/> }
   {step.kind==='cover'||locked?<><DiscoveryWelcome coachId="mira" locale="ru" itemId="wellbeing-v1:welcome" text={DISCOVERY_WELLBEING_WELCOME} displayText="Сегодня посмотрим, что требует внимания и что помогает вам восстанавливаться." compact mode={voiceMode} onModeChange={setVoiceMode} enabled={!locked}/>
   <details className={styles.introDisclosure}><summary>Практики занятия · 8–11 минут</summary>{[...INSTRUMENTS,{code:'Практика 4',title:'Моя карта самочувствия'}].map((item,i)=><div key={item.code} style={{...card,display:'flex',alignItems:'center',gap:9,padding:9}}><span style={{border:'1px solid #d9b16f',background:'#f7e4bc',borderRadius:'50%',width:29,height:29,display:'grid',placeItems:'center',flexShrink:0}}>{i+1}</span><div><strong>{item.title}</strong><br/><small style={small}>{item.code}{i<2?' · '+item.questions.length+' вопросов':i===2?' · официальный бланк':' · результаты и рекомендации'}</small></div></div>)}</details>
   <p className={styles.coverNotice} id="wellbeing-cover-notice">18+. Самопроверка, не диагноз. Ответы не отслеживаются специалистом. Нажимая «Продолжить», вы подтверждаете возраст 18+ и согласие на самопроверку.</p>
   {auth.status==='ready'?null:auth.status==='guest'?<><p>Для безопасности PHQ-9 доступен только в личном кабинете.</p><ProgramStartLink locale="ru" program="self-discovery" className={styles.primary}>Войти в личный кабинет</ProgramStartLink><p style={small}>После входа откройте «Моё самочувствие» в программе.</p></>:auth.status==='error'?<div role="alert"><p>Не удалось подтвердить вход. Попробуйте снова.</p><button className={styles.secondary} onClick={()=>setReload(n=>n+1)}>Повторить</button></div>:<p role="status">Проверяем вход в личный кабинет…</p>}
   <details className={styles.introDisclosure}><summary>Методики и источники</summary><p>Отдельные ответы остаются в текущей вкладке. После занятия вы можете по своему выбору сохранить итоговые баллы и личное открытие в закрытом дневнике кабинета. Ответы не контролируются специалистом в реальном времени.</p><p>PHQ-9 и GAD-7: Robert L. Spitzer, Janet B. W. Williams, Kurt Kroenke и коллеги, образовательный грант Pfizer. <a href={PHQ} target="_blank" rel="noreferrer">Оригинальные формы и разрешение на использование</a>. PHQ-9 — русская форма Pfizer; отдельная валидация именно этого текста не подтверждена. GAD-7 — существующий русский перевод HH, отдельно не валидирован. WHO-5: <a href={WHO} target="_blank" rel="noreferrer">официальная публикация ВОЗ</a>, 2024, CC BY-NC-SA 3.0 IGO.</p></details><noscript>Для интерактивного прохождения нужно включить JavaScript в браузере.</noscript></>
   :step.kind==='intro'?<><p className={styles.kicker}>Практика {step.stage+1} · {s.code}</p><h1>{s.title}</h1><Coach/><p>{s.intro}</p><p style={small}>{s.questions.length} вопросов · последние 14 дней. Любой вопрос можно пропустить; неполная шкала не получает балл.</p></>
   :question?<><p className={styles.kicker}>{s.code} · вопрос {step.i+1}/{s.questions.length}</p><p style={small}>Как часто за последние 2 недели вас беспокоило следующее?</p><h1>{step.q}</h1><div key={step.stage+':'+step.i} className={styles.choices}>{s.anchors.map((a,i)=>option(a,i,selected===i,()=>pick(i)))}</div>{step.stage===0&&step.i===8&&risk&&<><Safety/><label><input type="checkbox" checked={safetyAck} onChange={e=>setSafetyAck(e.target.checked)}/> Я прочитал(а) информацию о помощи</label></>}</>
   :step.kind==='impact'?<><p className={styles.kicker}>PHQ-9 · дополнительный вопрос</p><h1>Насколько трудно было справляться с обычными делами?</h1><p>Если вы отметили какие-либо проблемы, насколько они затрудняли работу, домашние дела или общение с людьми? Ответ не входит в сумму PHQ-9.</p><div className={styles.choices}>{IMPACT.map((a,i)=>option(a,i,impact===i,()=>chooseImpact(i)))}</div></>
   :step.kind==='who'?<><p className={styles.kicker}>Практика 3 · WHO-5</p><h1>Внутреннее благополучие</h1><Coach/><p>{s.intro}</p><p>Откройте официальный русскоязычный опросник ВОЗ из пяти утверждений, заполните его самостоятельно и внесите сумму баллов от 0 до 25. Мы покажем результат в шкале 0–100.</p><a href={WHO} className={styles.secondary} target="_blank" rel="noreferrer">Официальный бланк WHO-5 ↗</a><label style={{marginTop:14}}>Сумма по пяти вопросам (0–25)<input type="number" inputMode="numeric" min="0" max="25" step="1" value={who} onChange={e=>setWho(e.target.value)} style={{width:'100%',minHeight:48,padding:8,border:'1px solid #dbc08c',borderRadius:12,background:'#fffdf7',fontSize:18,color:'#392313'}}/></label>{who!==''&&values[2]===null&&<p role="alert">Введите целое число от 0 до 25.</p>}<p style={small}>WHO-5: ВОЗ, 2024, CC BY-NC-SA 3.0 IGO. Текст методики не воспроизводится на платформе до проверки прав на использование. Это введённый вами результат, не подтверждённый тест в кабинете.</p></>
   :step.kind==='summary'?<><p className={styles.kicker}>Практика 4 · 1/6 · результаты</p><h1>Моя карта самочувствия</h1><p style={small}>Последние 14 дней · три независимых показателя</p>{risk?<Safety/>:answers[0][8]===null?<div role="alert">Вопрос о безопасности пропущен. Отсутствие риска не установлено.</div>:null}{results()}<div style={card}><strong>На что обратить внимание</strong><p>{priority}</p>{impact!==null&&answers[0].some(v=>v>0)&&<p>Влияние на обычные дела: {IMPACT[impact].toLowerCase()}.</p>}</div><p style={small}>В PHQ-9 и GAD-7 выше — больше симптомов. В WHO-5 выше — лучшее благополучие. Общий балл не рассчитывается.</p>{comparison()}</>
   :step.kind==='detail'?(()=>{const item=INSTRUMENTS[step.i],v=values[step.i],flags=step.i<2?FOCUS[item.key].filter((_,i)=>answers[step.i][i]>=2):[];return <><p className={styles.kicker}>Практика 4 · {step.i+2}/6 · {item.code}</p><h1>{item.title}</h1>{risk&&<p role="alert">Приоритет — безопасность и помощь живого специалиста.</p>}<div style={card}><Gauge instrument={item} value={v} large/><strong style={{display:'block',textAlign:'center'}}>{interpretation(item,v)}</strong><p style={{...small,textAlign:'center'}}>{item.key==='who'?'Выше — лучшее благополучие':'Выше — больше симптомов'}</p></div>{flags.length>0&&<div style={card}><strong>Что отмечалось чаще</strong><p>{flags.join(' · ')}</p><small style={small}>Это отдельные ответы, не самостоятельные шкалы.</small></div>}<div style={card}><strong>Рекомендация</strong><p>{advice(item,v)}</p></div><p style={small}>{item.key==='who'?'Введённый вами итог официального бланка.':item.code==='GAD-7'?'Использован существующий русский перевод HH без отдельной психометрической валидации.':'Сумма девяти ответов русской формы Pfizer. Отдельная валидация именно этого текста не подтверждена; это не диагноз.'}</p></>})()
   :step.kind==='plan'?<><p className={styles.kicker}>Практика 4 · 5/6 · рекомендации</p><h1>Что поможет мне сейчас?</h1><Coach/>{risk&&<Safety/>}<p>{priority}</p><div className={styles.choices}>{choices.map((a,i)=>option(a,i,plan===a,()=>setPlan(a)))}</div>{!risk&&<p style={small}>Если показатели повышены, обратите внимание на темы настроения, тревоги и восстановления в расширенной диагностике. Самопомощь не заменяет обследование.</p>}</>
   :step.kind==='reflection'?<><p className={styles.kicker}>Практика 4 · 6/6 · интеграция</p><h1>Моё открытие</h1><Coach/><label className={styles.insightLabel}>Что вы сейчас лучше понимаете о своём самочувствии?<textarea maxLength={600} value={observation} onChange={e=>setObservation(e.target.value)} placeholder="Можно оставить пустым"/></label><label className={styles.insightLabel}>Какой небольшой шаг и когда вы хотите сделать?<textarea maxLength={600} value={action} onChange={e=>setAction(e.target.value)} placeholder={plan||'Ваш следующий шаг'}/></label></>
   :<><p className={styles.kicker}>Занятие завершено · личный отчёт</p><h1>Моё самочувствие</h1>{risk&&<Safety/>}{results()}<div style={card}><strong>Следующий шаг</strong><p>{priority}</p>{plan&&<p>{plan}</p>}{action&&<p>{action}</p>}</div>{observation&&<div style={card}><strong>Моё открытие</strong><p>{observation}</p></div>}{comparison()}<div style={card}><strong>Сохранить в личном кабинете</strong><p style={small}>Сохраняются только три итоговых показателя (неполные — как «не измерено»), выбранный шаг и введённые вами заметки. Это личная запись дневника, не официальный результат диагностического теста. Отдельные ответы и вопрос безопасности не сохраняются. Без сохранения при закрытии вкладки данные будут потеряны.</p>{saveState==='saved'?<p role="status"><strong>✓ Отчёт сохранён в вашем дневнике.</strong> Сохранение подтверждено сервером.</p>:values.some(v=>v!==null)?<><label style={{display:'flex',alignItems:'flex-start',gap:9,fontSize:14,margin:'12px 0'}}><input type="checkbox" checked={saveConsent} disabled={saveState!=='idle'} onChange={e=>setSaveConsent(e.target.checked)}/><span>Согласен(на) сохранить эти чувствительные сведения в своём личном дневнике.</span></label><button type="button" className={styles.primary} disabled={!saveConsent||saveState==='saving'} onClick={()=>void saveReport()}>{saveState==='saving'?'Сохраняем…':saveState==='error'?'Повторить сохранение':'Сохранить отчёт'}</button>{saveState==='error'&&<p role="alert">Сохранение не подтверждено. Повторите ту же операцию; повторная запись не создаётся.</p>}</>:<p>Нет полностью измеренных показателей для сохранения.</p>}</div></>}
  </div>
  <footer className={styles.footer}>
   {step.kind==='end'&&!locked?<button type="button" className={styles.primary} disabled={saveState==='saving'} onClick={()=>{if(window.confirm('Очистить ответы в этой вкладке и начать заново? Сохранённый отчёт останется в дневнике.'))reset()}}>Пройти заново</button>:showManualNext?<button type="button" className={styles.primary} disabled={nextDisabled} aria-describedby={step.kind==='cover'?'wellbeing-cover-notice':undefined} onClick={next}>{step.kind==='cover'?'Продолжить':step.kind==='summary'?'Разобрать результаты':step.kind==='detail'&&step.i===2?'К рекомендациям':step.kind==='reflection'?'Завершить занятие':'Далее'} →</button>:null}
   <div className={styles.footerRow}><button type="button" disabled={cursor===0||locked||saveState!=='idle'} onClick={back}>‹ Назад</button><small>{locked?'':answered+'/16 ответов · '+(step.stage+1)+'/4'}</small>{!locked&&(question||step.kind==='impact'||step.kind==='who')&&<button type="button" disabled={question&&step.stage===0&&step.i===8&&risk} onClick={()=>{if(question){pick(null)}else{if(step.kind==='who')setWho('');else setImpact(null);next()}}}>Пропустить</button>}<Link className={styles.secondary} style={{width:'auto',fontSize:13,minHeight:44,textDecoration:'none'}} href={COURSE} prefetch={false}>К курсу</Link></div>
   <progress className={styles.progress} aria-label="Прогресс занятия" max={STEPS.length-1} value={locked?0:cursor}/>
  </footer>
 </div></section>
}
