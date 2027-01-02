'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {submitTarotPickerDraft,tarotPickerMessage,TAROT_CARDS,tarotDeckKey,validateTarotDeck,tarotSelection,tarotCardMatches,tarotPositions,tarotDiscussionDraft,tarotCheckpointAnswer,readTarotCheckpointAnswer,readTarotDiscussion,TAROT_DECKS} from '@/lib/coaching/coach-tarot-catalog.mjs'
import illustratedDeck from '@/lib/coaching/coach-tarot-rws-1909.json'
import styles from './coach-tarot-picker.module.css'
const copy={
 ru:{title:'Карты Таро',deck:'Колода',count:'Количество',search:'Найти карту',all:'Все',major:'Старшие',wands:'Жезлы',cups:'Кубки',swords:'Мечи',pentacles:'Пентакли',close:'Свернуть',insert:'Вставить в диалог',hint:'Выберите конкретные карты. Коуч разберёт их символику, не предсказывая будущее.',loading:'Загружаем колоды…',error:'Колоды недоступны.',retry:'Повторить',empty:'Нет доступных колод',clear:'Сбросить выбор',noResults:'Карты не найдены',selected:'Выбрано'},
 en:{title:'Tarot cards',deck:'Deck',count:'Number of cards',search:'Find a card',all:'All',major:'Major',wands:'Wands',cups:'Cups',swords:'Swords',pentacles:'Pentacles',close:'Collapse',insert:'Add to conversation',hint:'Choose specific cards. Your coach will explore their symbolism, not predict the future.',loading:'Loading decks…',error:'Decks unavailable.',retry:'Try again',empty:'No available decks',clear:'Clear selection',noResults:'No matching cards',selected:'Selected'},
 es:{title:'Cartas del Tarot',deck:'Mazo',count:'Número de cartas',search:'Buscar carta',all:'Todas',major:'Mayores',wands:'Bastos',cups:'Copas',swords:'Espadas',pentacles:'Oros',close:'Minimizar',insert:'Añadir al diálogo',hint:'Elige cartas concretas. Tu coach explorará su simbolismo, sin predecir el futuro.',loading:'Cargando mazos…',error:'Mazos no disponibles.',retry:'Reintentar',empty:'No hay mazos disponibles',clear:'Borrar selección',noResults:'No se encontraron cartas',selected:'Elegidas'}
}
const topicCopy={
 ru:{label:'Ваш вопрос',placeholder:'Что важно прояснить?',long:'Сократите вопрос, чтобы отправить расклад целиком.',missing:'Укажите вопрос, чтобы коуч связал с ним карты.',hint:'Нажмите на изображения в нужном порядке. Проверьте вопрос и отправьте расклад коучу.',zoom:'Рассмотреть',back:'К раскладу'},
 en:{label:'Your question',placeholder:'What would you like to clarify?',long:'Shorten the question to send the whole spread.',missing:'Add a question for your coach to relate the cards to.',hint:'Tap the images in order. Check the question, then send the spread to your coach.',zoom:'Enlarge',back:'Back to spread'},
 es:{label:'Tu pregunta',placeholder:'¿Qué quieres aclarar?',long:'Acorta la pregunta para enviar la tirada completa.',missing:'Añade una pregunta para que tu coach relacione las cartas con ella.',hint:'Toca las imágenes en orden. Revisa la pregunta y envía la tirada a tu coach.',zoom:'Ampliar',back:'Volver a la tirada'}
}
const meditationCopy={
 ru:{reveal:'Открыть карту',faces:'Показать все карты',backs:'Рубашками вверх',hint:'В спокойном темпе выберите карту и откройте её. Можно видеть все образы заранее.',reflection:'Выбрать общую тему',general:'Символическое размышление',wait:'Пока можно рассматривать карты. Отправьте выбор, когда беседа будет готова принять ответ.'},
 en:{reveal:'Reveal card',faces:'Show all faces',backs:'Face down',hint:'Take your time. Tap a card to reveal it, or show the faces to choose a familiar image.',reflection:'Use a general theme',general:'Symbolic reflection',wait:'You can explore the cards now. Send your selection when the conversation is ready for your reply.'},
 es:{reveal:'Descubrir carta',faces:'Mostrar todas las caras',backs:'Boca abajo',hint:'Tómate tu tiempo. Toca una carta para descubrirla, o muestra las caras para elegir una imagen conocida.',reflection:'Usar un tema general',general:'Reflexión simbólica',wait:'Puedes mirar las cartas ahora. Envía tu elección cuando la conversación esté lista para tu respuesta.'}
}
const groups=['all','major','wands','cups','swords','pentacles']
const majors=['◈','✦','☽','❀','♜','✧','♡','◉','∞','☼','☸','⚖','◇','✿','◐','♢','▥','✶','☾','☀','♪','◎']
const suits={wands:'✧',cups:'♧',swords:'†',pentacles:'✪'}
const ranks=['ace','two','three','four','five','six','seven','eight','nine','ten','page','knight','queen','king']
const roman=['0','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI']
function CardFace({card,deck}){
 const image=deck.artwork?.[card.id]
 const [failed,setFailed]=useState('')
 if(image&&image.asset!==failed)return <img className={styles.art} src={image.asset} onError={()=>setFailed(image.asset)} alt="" loading="lazy" decoding="async"/>
 const night=deck.style==='night',major=card.arcana==='major',number=major?card.ordinal:ranks.indexOf(card.rank)+1
 const icon=major?majors[number]:suits[card.suit],label=major?roman[number]:number<=10?String(number):['P','N','Q','K'][number-11]
 const colors=night?{bg:'#143d3a',ink:'#e7d39e',inner:'#285956'}:{bg:'#fcf1d8',ink:'#27594b',inner:'#d7e1bf'}
 return <svg className={styles.art} viewBox="0 0 100 150" aria-hidden="true" focusable="false">
  <rect x="1" y="1" width="98" height="148" rx="7" fill={colors.bg} stroke={colors.ink}/>
  <rect x="7" y="7" width="86" height="136" rx="4" fill="none" stroke={colors.ink} opacity=".55"/>
  {night?<g fill="none" stroke={colors.ink} opacity=".6"><path d="M50 23L88 75 50 127 12 75Z"/><circle cx="50" cy="75" r="32"/></g>:<g fill={colors.inner}><path d="M50 26Q86 40 86 74T50 124Q14 110 14 74T50 26Z"/><circle cx="50" cy="75" r="31" fill="none" stroke={colors.ink} opacity=".5"/></g>}
  <text x="50" y="22" fontSize="10" fill={colors.ink} textAnchor="middle" fontWeight="600">{label}</text>
  {major||number>10?<text x="50" y="88" textAnchor="middle" fill={colors.ink} fontSize="39">{icon}</text>:Array.from({length:number},(_,i)=>{const cols=number===1?1:2,rows=Math.ceil(number/cols),row=Math.floor(i/cols),last=number%cols&&i===number-1,col=i%cols;return <text key={i} x={last||cols===1?50:34+col*32} y={75-(rows-1)*9+row*18+5} fontSize="17" textAnchor="middle" fill={colors.ink}>{icon}</text>})}
  <path d="M35 134h30" stroke={colors.ink}/>
 </svg>
}
function CardBack(){
 return <svg className={styles.art} viewBox="0 0 100 150" aria-hidden="true" focusable="false">
  <rect x="1" y="1" width="98" height="148" rx="7" fill="#143d3a" stroke="#e7d39e"/>
  <rect x="7" y="7" width="86" height="136" rx="4" fill="none" stroke="#e7d39e"/>
  <path d="M50 25L87 75 50 125 13 75Z" fill="#285956" stroke="#e7d39e"/>
  <circle cx="50" cy="75" r="24" fill="none" stroke="#e7d39e"/>
  <path d="M50 56L56 69 70 75 56 81 50 94 44 81 30 75 44 69Z" fill="#e7d39e"/>
 </svg>
}
// Explicit interaction only: preserve the inline disclosure's keyboard focus
// without stealing focus when the meditation opens automatically.
function focusTarotControl(control){
 if(control?.isConnected&&control.disabled!==true&&typeof control.focus==='function')control.focus()
}
function Picker({accountId,locale,disabled,onDraft,onClose,placement,purpose,visible,question,reading,revealOnPick=false,submitDisabled=false}){
 const u=topicCopy[locale]||topicCopy.en
 const [edit,setEdit]=useState(null),[zoom,setZoom]=useState(null)
 const zoomOrigin=useRef(null),zoomBack=useRef(null),zoomFocusPending=useRef(false)
 function openZoom(card,trigger){
  zoomOrigin.current=trigger
  if(zoom?.id===card.id){focusTarotControl(zoomBack.current);return}
  zoomFocusPending.current=true;setZoom(card)
 }
 function closeZoom(){
  zoomFocusPending.current=false
  focusTarotControl(zoomOrigin.current)
  zoomOrigin.current=null;setZoom(null)
 }
 useEffect(()=>{
  if(!zoomFocusPending.current)return
  zoomFocusPending.current=false
  if(visible&&zoom)focusTarotControl(zoomBack.current)
 },[visible,zoom])
 const [showFaces,setShowFaces]=useState(!revealOnPick)
 const firstRevealMode=useRef(revealOnPick)
 useEffect(()=>{if(revealOnPick&&!firstRevealMode.current){firstRevealMode.current=true;setShowFaces(false)}},[revealOnPick])
 const m=meditationCopy[locale]||meditationCopy.en
 const submitLatch=useRef(false)
 useEffect(()=>{if(!visible)submitLatch.current=false},[visible])
 const topic=edit?.source===question?edit.value:question
 const needsTopic=reading&&purpose!=='checkpoint'
 const t=copy[locale]||copy.en
 const [catalog,setCatalog]=useState(null),[error,setError]=useState(false),[attempt,setAttempt]=useState(0),[key,setKey]=useState(''),[count,setCount]=useState(3),[selected,setSelected]=useState([]),[query,setQuery]=useState(''),[group,setGroup]=useState('all')
 useEffect(()=>{
  const ctrl=new AbortController()
  void fetch('/api/app/my-coach/tarot-decks',{credentials:'same-origin',cache:'no-store',headers:{'X-HH-Account-ID':accountId},signal:ctrl.signal}).then(async res=>{
   if(!res.ok)throw Error('catalog')
   const result=await res.json()
   if(!Array.isArray(result.decks)||result.decks.length>24||!result.decks.every(validateTarotDeck)||new Set(result.decks.map(d=>d.id)).size!==result.decks.length||result.decks.length&&!result.decks.some(d=>tarotDeckKey(d)===result.defaultKey))throw Error('catalog')
   if(!ctrl.signal.aborted){setCatalog(result)
    const preferred=reading&&result.decks.find(d=>d.style==='image'&&tarotDeckKey(d)===tarotDeckKey(illustratedDeck))
    setKey(preferred?tarotDeckKey(preferred):result.defaultKey||'');setError(false)}
  }).catch(()=>{if(!ctrl.signal.aborted)setError(true)})
  return ()=>ctrl.abort()
 },[accountId,attempt,reading])
 const deck=catalog?.decks.find(d=>tarotDeckKey(d)===key)
 const cards=useMemo(()=>TAROT_CARDS.filter(c=>(group==='all'||(group==='major'?c.arcana==='major':c.suit===group))&&tarotCardMatches(c,query,locale)),[group,query,locale])
 const topicPresent=/[\p{L}\p{N}]/u.test(topic)
 const input={deck,selected,count,locale,question:topic}
 const message=!deck||needsTopic&&!topicPresent?null:reading?tarotPickerMessage(input,purpose==='checkpoint'):
  (purpose==='checkpoint'?tarotCheckpointAnswer:tarotDiscussionDraft)(input)
 const meaningLabel=({ru:'Традиционная символика',en:'Traditional symbolism',es:'Simbolismo tradicional'})[locale]
 const insertLabel=purpose==='checkpoint'?(placement==='meditation'?({ru:'Отправить карты коучу',en:'Send cards to coach',es:'Enviar cartas al coach'})[locale]:({ru:'Использовать выбранные карты',en:'Use selected cards',es:'Usar cartas elegidas'})[locale]):t.insert
 return <section className={styles.panel} data-coach-tarot-picker data-placement={placement} hidden={!visible} aria-label={t.title}>
  <header><strong>{t.title}</strong><button type="button" aria-label={t.close} onClick={()=>onClose(true)}>×</button></header>
  {error?<div role="status">{t.error} <button type="button" onClick={()=>{setError(false);setCatalog(null);setSelected([]);setAttempt(v=>v+1)}}>{t.retry}</button></div>:!catalog?<p role="status">{t.loading}</p>:!deck?<p>{t.empty}</p>:<>
   <div className={styles.controls}><label>{t.deck}<select value={key} disabled={disabled} onChange={e=>{setKey(e.target.value);setSelected([]);setZoom(null)}}>{catalog.decks.map(d=><option key={tarotDeckKey(d)} value={tarotDeckKey(d)}>{d.title[locale]}</option>)}</select></label><label>{t.count}<select value={count} disabled={disabled} onChange={e=>{setCount(Number(e.target.value));setSelected([]);setZoom(null)}}>{[1,3,5].map(n=><option key={n} value={n}>{n}</option>)}</select></label></div>
   {needsTopic&&<label className={styles.topic}>{u.label}<input type="text" value={topic} maxLength={1200} disabled={disabled} placeholder={u.placeholder} onChange={e=>setEdit({source:question,value:e.target.value})}/></label>}
   {needsTopic&&revealOnPick&&!topicPresent&&<button type="button" disabled={disabled} onClick={()=>setEdit({source:question,value:m.general})}>{m.reflection}</button>}
   <p className={styles.hint}>{revealOnPick?m.hint:needsTopic?u.hint:t.hint}</p>
   {revealOnPick&&<button type="button" aria-pressed={showFaces} onClick={()=>setShowFaces(value=>!value)}>{showFaces?m.backs:m.faces}</button>}
   <div className={styles.filters}>{groups.map(g=><button key={g} type="button" aria-pressed={g===group} onClick={()=>setGroup(g)}>{t[g]}</button>)}</div>
   <input type="search" onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}} aria-label={t.search} placeholder={t.search} value={query} onChange={e=>setQuery(e.target.value)}/>
   <div className={styles.selected} aria-live="polite"><span>{t.selected} {selected.length}/{count}</span>{selected.length>0&&<button type="button" disabled={disabled} onClick={()=>{setSelected([]);setZoom(null)}}>{t.clear}</button>}</div>
   {selected.length>0&&<div className={styles.chosen}>{selected.map((id,i)=>{
     const c=TAROT_CARDS.find(x=>x.id===id)
     return <div key={id}>
       <button type="button" aria-label={u.zoom+' · '+c.title[locale]} onClick={event=>openZoom(c,event.currentTarget)}><small>{tarotPositions(locale,count)[i]}</small><CardFace card={c} deck={deck}/></button>
       <button type="button" disabled={disabled} onClick={()=>{setSelected(old=>tarotSelection(old,id,count)||old);setZoom(null)}}>{c.title[locale]} ×</button>
     </div>
   })}</div>}
   {zoom&&<button type="button" className={styles.zoom} ref={zoomBack} onClick={closeZoom}>{zoom.title[locale]}<CardFace card={zoom} deck={deck}/>{u.back}</button>}
   <div className={styles.grid}>{cards.map((c,i)=>{const index=selected.indexOf(c.id),revealed=showFaces||index>=0;return <button type="button" key={c.id} disabled={disabled||index<0&&selected.length===count} aria-pressed={index>=0} aria-label={revealed?c.title[locale]:m.reveal+' '+(i+1)} data-tarot-revealed={revealed?'true':'false'} onClick={()=>{setSelected(old=>tarotSelection(old,c.id,count)||old);setZoom(null)}}>{revealed?<CardFace card={c} deck={deck}/>:<CardBack/>}<span>{revealed?c.title[locale]:m.reveal+' '+(i+1)}</span>{index>=0&&<b>{index+1}</b>}</button>})}{!cards.length&&<p>{t.noResults}</p>}</div>
   {selected.length===count&&<details className={styles.meanings}><summary>{meaningLabel}</summary>{selected.map((id,i)=>{const c=TAROT_CARDS.find(x=>x.id===id);return <p key={id}><strong>{tarotPositions(locale,count)[i]} · {c.title[locale]}</strong> — {c.meaning[locale]}</p>})}</details>}
   {needsTopic&&selected.length===count&&!message&&<p role="status">{topicPresent?u.long:u.missing}</p>}
   {revealOnPick&&submitDisabled&&!disabled&&<p role="status">{m.wait}</p>}
   <button className={styles.submit} type="button" disabled={disabled||submitDisabled||!message} onClick={event=>{if(submitTarotPickerDraft(submitLatch,{trusted:event.nativeEvent.isTrusted,visible,disabled,message,onDraft}))onClose()}}>{insertLabel}</button>
  </>}
 </section>
}
export default function CoachTarotLauncher({accountId,locale='en',disabled=false,onDraft,placement='inline',purpose='dialogue',question='',reading=false,initialOpen=false,revealOnPick=false,submitDisabled=false}){
 const [open,setOpen]=useState(initialOpen),[opened,setOpened]=useState(initialOpen),t=copy[locale]||copy.en
 const launcher=useRef(null)
 function closePicker(restoreFocus=false){
  if(restoreFocus)focusTarotControl(launcher.current)
  setOpen(false)
 }
 const firstAdmission=useRef(initialOpen)
 useEffect(()=>{if(initialOpen&&!firstAdmission.current){firstAdmission.current=true;setOpened(true);setOpen(true)}},[initialOpen])
 return <><button type="button" className={styles.launcher} ref={launcher} data-coach-tarot-entry data-placement={placement} data-reading={reading} disabled={disabled} aria-expanded={open} onClick={()=>{setOpened(true);setOpen(v=>!v)}}>{t.title}</button>{opened&&<Picker accountId={accountId} locale={locale} disabled={disabled} onDraft={onDraft} onClose={closePicker} question={question} reading={reading} revealOnPick={revealOnPick} submitDisabled={submitDisabled} placement={reading&&placement!=='meditation'?'dock':placement} purpose={purpose} visible={open}/>}</>
}
// Only render exact reviewed client choices. Retain the recorded deck identity;
// never substitute a newer edition or claim an unverified artwork is historical.
export function CoachTarotConfirmedSelection({rows,fieldId,locale='en'}){
 const row=typeof fieldId==='string'&&Array.isArray(rows)?rows.find(r=>r.id===fieldId&&r.status==='confirmed'):null
 const result=readTarotCheckpointAnswer(row?.quote,locale)||readTarotDiscussion(row?.quote,locale)?.selection
 if(!result)return null
 const deck=[...TAROT_DECKS,illustratedDeck].find(d=>d.id===result.deckId&&d.version===result.deckVersion)
 return <section className={styles.confirmed} data-coach-tarot-confirmed><strong>{({ru:'Подтверждённый выбор карт',en:'Confirmed card choice',es:'Elección de cartas confirmada'})[locale]}</strong><small>{result.deckId}@{result.deckVersion}</small><div className={styles.confirmedGrid}>{result.cards.map(c=><figure key={c.id}>{deck&&<CardFace card={TAROT_CARDS.find(x=>x.id===c.id)} deck={deck}/>}<figcaption><small>{c.position}</small><br/>{c.title}</figcaption></figure>)}</div></section>
}
