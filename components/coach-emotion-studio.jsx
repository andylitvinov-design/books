'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {EMOTION_VIDEO_SCHEMA,EMOTION_CODES,EMOTION_PERSONAS,validateEmotionVideoDocument,createEmotionPlaybackState} from '@/lib/coaching/coach-emotion-video-transitions.mjs'
import {createReactionPlayback} from '@/lib/coaching/coach-reaction-playback.mjs'
import styles from './coach-emotion-studio.module.css'

const names={mira:'Мира',max:'Макс',sofia:'София',alex:'Алекс',merlin:'Мерлин',harry:'Гарри',genie:'Самир'}
const tiers={all:'Все',core:'Core',restoration:'Восстановление',reserve:'Резерв'}
const emotions={E00:'Спокойное присутствие',E01:'Радушие',E02:'Интерес',E03:'Размышление',E04:'Понимание',E05:'Сопереживание',E06:'Поддержка',E07:'Индивидуальная радость'}
const clone=value=>JSON.parse(JSON.stringify(value))

function SequencePreview({document}){
 const videos=[useRef(null),useRef(null)],controller=useRef(null)
 const [mode,setMode]=useState('coach'),[visible,setVisible]=useState(null),[state,setState]=useState(null),[emotion,setEmotion]=useState('E02')
 const sequence=useRef(0)
 const errors=validateEmotionVideoDocument(document,{published:true,technicalPreview:true})
 useEffect(()=>{
  if(errors.length||!videos[0].current||!videos[1].current)return
  const anchor=document.anchors.find(a=>a.code==='A0')
  const release={...document,status:'draft',enabled:false,preview:true,revision:1,mode,
   sessionId:'emotion-studio-preview',expiresAt:Date.now()+3600000,rolloutStage:'after_mira_pilot'}
  const media={coach:document.personaId,group:document.cameraGroup,width:anchor.width,height:anchor.height,
   anchorHash:anchor.frameHash,blocks:[],emotionRelease:release}
  const driver=createEmotionPlaybackState(media,{technicalPreview:true})
  if(!driver)return
  const player=createReactionPlayback({media,videos:videos.map(v=>v.current),emotion:driver,
   onVisible:slot=>setVisible(slot),onState:setState,onUnavailable:()=>setState(driver.snapshot())})
  setVisible(null);setState(driver.snapshot());controller.current=player
  return ()=>{controller.current=null;player.dispose()}
  // Deliberate editor changes reset this isolated candidate preview only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[document,mode,errors.join('|')])
 function request(play){
  const decision={schema:'hh.coach.emotion-decision.v1',source:'server_director',personaId:document.personaId,
   sessionId:'emotion-studio-preview',sequence:++sequence.current,mode,emotionId:emotion,
   intensity:mode==='therapist'?1:2,priority:'normal',explicitPositive:['E06','E07'].includes(emotion)}
  controller.current?.update({kind:play?'speaking':'hold',speaker:'coach',emotionDecision:decision},play)
  setState(controller.current?.snapshot().emotion||null)
 }
 return <section className={styles.preview} aria-label="Проверка последовательности">
  <h4>Проверка последовательности</h4>
  <p>Локальный просмотр кандидата. Он не публикует версию и не запускает голос или провайдера.</p>
  {errors.length?<p role="status">Сначала заполните технические данные: {errors.join(', ')}</p>:<>
   <div className={styles.previewFrame}>
    {document.anchors.find(a=>a.code==='A0')?.poster&&<img alt="Master Anchor" src={document.anchors.find(a=>a.code==='A0').poster}/>}
    {videos.map((ref,index)=><video key={index} ref={ref} muted playsInline preload="none" aria-hidden="true"
      data-emotion-preview-layer={index} style={{visibility:visible===index?'visible':'hidden'}}/>) }
   </div>
   <div className={styles.controls}>
    <label>Режим<select aria-label="Режим" value={mode} onChange={e=>setMode(e.target.value)}><option value="friend">Друг</option><option value="coach">Коуч</option><option value="therapist">Терапевтический</option></select></label>
    <label>Реакция<select aria-label="Реакция" value={emotion} onChange={e=>setEmotion(e.target.value)}>{EMOTION_CODES.map(id=><option key={id} value={id}>{id} · {emotions[id]}</option>)}</select></label>
    <button type="button" onClick={()=>request(true)}>Следующее движение</button>
    <button type="button" onClick={()=>request(false)}>Пауза</button>
   </div>
   {state&&<output className={styles.code}>Текущая точка: {state.currentAnchorId}; движение: {state.inFlight||'удержание'}</output>}
  </>}
 </section>
}

export default function CoachEmotionStudio(){
 const [snapshot,setSnapshot]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const [tier,setTier]=useState('all'),[persona,setPersona]=useState('mira'),[selected,setSelected]=useState(null)
 const [releaseId,setReleaseId]=useState(''),[draftText,setDraftText]=useState(''),[newId,setNewId]=useState('mira-primary-v1'),[camera,setCamera]=useState('primary')
 const mounted=useRef(true)
 async function reload(){
  const response=await fetch('/api/admin/coaching-emotion',{credentials:'same-origin',cache:'no-store'})
  const data=await response.json()
  if(!response.ok)throw Error(data.error||'EMOTION_UNAVAILABLE')
  if(mounted.current)setSnapshot(data)
  return data
 }
 useEffect(()=>{
  mounted.current=true
  reload().catch(e=>{if(mounted.current)setError(e.message)})
  return ()=>{mounted.current=false}
 },[])
 const release=snapshot?.releases.find(r=>r.release_id===releaseId)
 const draft=useMemo(()=>{try{return draftText?JSON.parse(draftText):null}catch{return null}},[draftText])
 const rows=useMemo(()=>snapshot?.inventory.assets.filter(a=>a.runtimeCharacterId===persona&&(tier==='all'||a.libraryTier===tier))||[],[snapshot,persona,tier])
 const source=snapshot?.inventory.assets.find(a=>a.videoId===selected)
 const staged=draft?.assets?.find(a=>a.inventoryId===selected)
 async function mutate(action,document){
  if(busy)return
  setBusy(true);setError('')
  try{
   const current=snapshot?.rollout.find(r=>r.persona_id===(document?.personaId||release?.persona_id)&&r.camera_group===(document?.cameraGroup||release?.camera_group))
   const input={action,operationId:crypto.randomUUID(),releaseId:action==='create'?document.releaseId:releaseId,
    expectedRevision:action==='create'?0:release.revision,
    ...(['activate','rollback','disable'].includes(action)?{expectedRolloutRevision:current?.revision||0}:{}),
    ...(['create','save'].includes(action)?{document}:{})}
   const response=await fetch('/api/admin/coaching-emotion',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)})
   const result=await response.json()
   if(!response.ok)throw Error(result.error||'EMOTION_SAVE_FAILED')
   const next=await reload(),row=next.releases.find(r=>r.release_id===input.releaseId)
   setReleaseId(input.releaseId);setDraftText(JSON.stringify(row.document,null,2))
  }catch(e){setError(e.message)}finally{if(mounted.current)setBusy(false)}
 }
 function prepareAsset(){
  if(!draft||!source||source.libraryTier==='reserve'||source.runtimeCharacterId!==draft.personaId||staged)return
  const next=clone(draft)
  next.assets.push({videoId:source.catalogVideoId||source.videoId,inventoryId:source.videoId,catalogVideoId:source.catalogVideoId,
   src:source.permanentPlaybackUrl?.replace('https://holistichouse.vercel.app','')||null,
   sourceSha256:source.sourceSha256,sha256:null,width:null,height:null,duration:null,frames:null,fps:24,audioTracks:0,
   startAnchorId:null,endAnchorId:null,startFrameHash:null,endFrameHash:null,emotionIds:source.emotionIds.length?source.emotionIds:['E00'],
   intensity:source.intensity,motionType:'unverified',libraryTier:source.libraryTier,technicalApproved:false,artisticApproved:false,
   fullDecode:false,browserSequence:false,safeCutPoints:[]})
  setDraftText(JSON.stringify(next,null,2))
 }
 function updateAsset(key,value){
  if(!draft||!staged)return
  const next=clone(draft),asset=next.assets.find(a=>a.inventoryId===selected)
  asset[key]=value;setDraftText(JSON.stringify(next,null,2))
 }
 return <section className={styles.root} data-coach-emotion-studio>
  <h2>Emotion Studio</h2>
  <p>Исходники, точки контакта и приёмка движений. Первая активная версия — пилот Миры. Голос и сценарий остаются независимыми.</p>
  {error&&<p role="alert" className={styles.warning}>{error==='SERVICE_UNAVAILABLE'?'Каталог сейчас недоступен. Приёмка и публикация не выполнены.':error}</p>}
  {!snapshot?<button type="button" disabled={busy} onClick={()=>reload().catch(e=>setError(e.message))}>Загрузить каталог</button>:<>
   <p>{snapshot.inventory.assets.length} исходника · {snapshot.inventory.assets.filter(a=>a.priorityRestoration).length} приоритетов восстановления · {snapshot.runtimeEnabled?'Серверный флаг включён':'Серверный флаг выключен'}</p>
   <div className={styles.controls}>
    <label>Персонаж<select aria-label="Персонаж" value={persona} onChange={e=>{setPersona(e.target.value);setSelected(null)}}>{EMOTION_PERSONAS.map(id=><option key={id} value={id}>{names[id]}</option>)}</select></label>
    {Object.entries(tiers).map(([key,label])=><button key={key} type="button" aria-pressed={tier===key} onClick={()=>setTier(key)}>{label}</button>)}
   </div>
   {snapshot.emotionPassports?.[persona]&&<details>
    <summary>Восемь визуальных назначений персонажа</summary>
    <ul>{snapshot.emotionPassports[persona].map(item=><li key={item.id}><strong>{item.emotionId} · {item.meaning}</strong> — {
     snapshot.inventory.assets.some(a=>a.runtimeCharacterId===persona&&a.libraryTier!=='reserve'&&a.emotionIds.includes(item.emotionId))?'есть кандидаты, приёмка отдельно':'подходящий материал пока не принят'
    }</li>)}</ul>
   </details>}
   <div className={styles.columns}>
    <ul className={styles.inventory}>{rows.map(row=><li key={row.videoId}><button type="button" aria-pressed={selected===row.videoId} onClick={()=>setSelected(row.videoId)}>
     <strong>{row.clip} · {row.version}</strong><span>{tiers[row.libraryTier]} · {row.emotionIds.join(', ')||'Вспомогательная реакция'}{row.priorityRestoration?' · Приоритет':''}</span>
    </button></li>)}</ul>
    <div>{source?<>
     <h3>{source.videoId}</h3><p>{source.cameraGroup||'Камера не проверена'} · {source.qualityStatus}</p>
     {source.permanentPlaybackUrl?.startsWith('https://holistichouse.vercel.app/images/holistic-house/my-coach-motion/')?
      <video className={styles.sourceVideo} key={source.videoId} src={source.permanentPlaybackUrl} controls muted playsInline preload="none"/>:null}
     <a href={source.sourceUrl} target="_blank" rel="noreferrer">Открыть неизменённый исходник</a>
     <p>Source SHA-256: <span className={styles.code}>{source.sourceSha256||'Не установлен'}</span></p>
     {snapshot.ownerReviews.filter(r=>r.persona_id===source.runtimeCharacterId&&(r.source_id===source.sourceId||r.source_id===source.clip||r.source_id===source.catalogVideoId)).map(r=><p key={r.source_id+r.review_version}>{r.owner_label} · {r.status} · {r.tags.join(', ')}</p>)}
     <button type="button" disabled={!draft||release?.status!=='draft'||source.libraryTier==='reserve'||Boolean(staged)||draft.personaId!==source.runtimeCharacterId} onClick={prepareAsset}>Добавить в черновик</button>
     {staged&&release?.status==='draft'&&<div className={styles.controls}>
      {['technicalApproved','artisticApproved','fullDecode','browserSequence'].map((key,index)=><label key={key}><input type="checkbox" checked={staged[key]===true} onChange={e=>updateAsset(key,e.target.checked)}/>{['Техника проверена','Художественно принят','Полное декодирование','Последовательность проверена'][index]}</label>)}
     </div>}
    </>:<p>Выберите исходник для просмотра и сравнения.</p>}</div>
   </div>
   {snapshot.pilotCandidate&&<div className={styles.controls}>
    <p>Для пилота Миры подготовлены две физические точки и переходы из существующего MIR-02 V8 без перекодирования. Сначала проверьте последовательность; создание черновика ничего не включает.</p>
    <button type="button" disabled={busy||snapshot.releases.some(r=>r.release_id===snapshot.pilotCandidate.releaseId)}
      onClick={()=>mutate('create',snapshot.pilotCandidate)}>Подготовить черновик пилота Миры</button>
   </div>}
   <h3>Версии и публикация</h3>
   <div className={styles.controls}>
    <label>Версия<select aria-label="Версия" value={releaseId} onChange={e=>{setReleaseId(e.target.value);const r=snapshot.releases.find(x=>x.release_id===e.target.value);setDraftText(r?JSON.stringify(r.document,null,2):'')}}><option value="">Выберите версию</option>{snapshot.releases.map(row=><option key={row.release_id} value={row.release_id}>{row.release_id} · {row.status} · r{row.revision}</option>)}</select></label>
    <label>Новый ID<input aria-label="Новый ID" value={newId} maxLength={120} onChange={e=>setNewId(e.target.value)}/></label>
    <label>Камера<select aria-label="Камера" value={camera} onChange={e=>setCamera(e.target.value)}><option value="primary">Основная</option><option value="alternate">Альтернативная</option></select></label>
    <button type="button" disabled={busy} onClick={()=>mutate('create',{schema:EMOTION_VIDEO_SCHEMA,releaseId:newId,personaId:persona,cameraGroup:camera,
     anchors:[],assets:[],policy:{},acceptance:{}})}>Создать черновик</button>
   </div>
   {release&&<>
    <label className={styles.document}>Точки контакта, движения и подтверждения приёмки
     <textarea value={draftText} readOnly={release.status!=='draft'} onChange={e=>setDraftText(e.target.value)} spellCheck={false} rows={14}/>
    </label>
    <p>Укажите точные кадры и хеши, тип движения, начало/конец и документированные проверки. Пилот Миры с двумя проверенными точками доступен сначала владельцу. Реальные signed-in / Safari пробы обязательны для общего включения и следующих персонажей. Черновики и просмотр исходника ничего не активируют.</p>
    <div className={styles.controls}>
     <button type="button" disabled={busy||!draft||release.status!=='draft'} onClick={()=>mutate('save',draft)}>Сохранить черновик</button>
     <button type="button" disabled={busy||release.status!=='draft'} onClick={()=>mutate('publish')}>Зафиксировать опубликованную версию</button>
     <button type="button" disabled={busy||release.status!=='published'} onClick={()=>mutate('activate')}>{release.persona_id==='mira'?'Включить пилот / принятую версию':'Включить принятую версию'}</button>
     <button type="button" disabled={busy||release.status!=='published'} onClick={()=>mutate('rollback')}>Откатить к этой версии</button>
     <button type="button" disabled={busy||release.status!=='published'} onClick={()=>mutate('disable')}>Отключить версию</button>
    </div>
    {draft&&<SequencePreview document={draft}/>}
   </>}
   <h3>Журнал приёмки</h3>
   <ul>{snapshot.audit.map(row=><li key={row.operation_id}><time dateTime={row.created_at}>{new Date(row.created_at).toLocaleString('ru-RU')}</time> · {row.action} · {row.release_id} · r{row.revision}</li>)}</ul>
  </>}
 </section>
}
