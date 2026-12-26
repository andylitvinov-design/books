'use client'
import {useEffect,useRef,useState} from 'react'
import {coachPracticeVideos} from '@/lib/coaching/coach-practice-videos.mjs'
import {createProfilePracticePlayback} from '@/lib/coaching/profile-practice-playback.mjs'
import {ArrowLeft,Heart,MessageCircle,Mic,Image as ImageIcon,Video,BookOpen,Quote,Play,ChevronLeft,ChevronRight,X,Leaf,Headphones} from 'lucide-react'
import TemplePractice from './my-coach-temple-practice'
import MyCoachExpressStart from './my-coach-express-start'
import styles from './my-coach-social-profile.module.css'

const words={
 ru:{back:'Все коучи',ai:'AI-персонаж',talk:'Начать общение',chat:'Чат',favorite:'В избранное',saved:'В избранном',photos:'Фото',videos:'Видео',legend:'Легенда',quotes:'Афоризмы',presentation:'Знакомство',presence:'Минута рядом',parable:'Притча',reflection:'Мысль дня',photo:'Фото коуча',play:'Смотреть видео',error:'Не удалось загрузить медиа.',empty:'Новые материалы появятся после публикации.',style:'Стиль общения',work:'Как я работаю',suitable:'Подходит для',stories:'Истории',meditations:'Медитации',videoMeditations:'Видеомедитации',videoStories:'Видеоистории',otherVideos:'Знакомство с коучем',videoPending:'Видеоистории с голосом коуча ещё не опубликованы.',listen:'Слушать медитацию',audioPending:'Запись утверждённым голосом пока недоступна.',audioError:'Не удалось загрузить запись. Попробуйте ещё раз.',read:'Текст медитации',retry:'Повторить',fiction:'Вымышленный AI-персонаж. Легенда и афоризмы — авторский образ, а не исторические сведения. Коучинг не заменяет профессиональную помощь.',staged:'Знакомство доступно. Общение с этим коучем пока не открыто.',silent:'Без звука',narrated:'С озвучкой',more:'Подробнее',close:'Закрыть',prev:'Предыдущий',next:'Следующий',intro:'Презентация',listenIntro:'Послушать приветствие',watchIntro:'Смотреть презентацию',introPending:'Видео-презентация пока не опубликована.',introAudio:'Аудиоприветствие'},
 en:{back:'All coaches',ai:'AI persona',talk:'Start a conversation',chat:'Chat',favorite:'Favorite',saved:'Favorited',photos:'Photos',videos:'Videos',legend:'Legend',quotes:'Quotes',presentation:'Meet your coach',presence:'A quiet moment',parable:'Parable',reflection:'Thought of the day',photo:'Coach photo',play:'Play video',error:'Media could not load.',empty:'New materials will appear after publication.',style:'Conversation style',work:'How I work',suitable:'Good for',stories:'Stories',meditations:'Meditations',videoMeditations:'Video meditations',videoStories:'Video stories',otherVideos:'Meet your coach',videoPending:'Narrated video stories are not published yet.',listen:'Listen to meditation',audioPending:'A recording in the approved voice is not available yet.',audioError:'Could not load the recording. Please try again.',read:'Meditation text',retry:'Try again',fiction:'Fictional AI persona. The legend and quotes are original character writing, not historical facts. Coaching does not replace professional care.',staged:'Explore the introduction. Conversations with this coach are not yet available.',silent:'Silent',narrated:'Narrated',more:'Read more',close:'Close',prev:'Previous',next:'Next',intro:'Presentation',listenIntro:'Hear my greeting',watchIntro:'Watch presentation',introPending:'The presentation video has not been published yet.',introAudio:'Audio greeting'},
 es:{back:'Todos los coaches',ai:'Personaje IA',talk:'Iniciar conversación',chat:'Chat',favorite:'Favorito',saved:'En favoritos',photos:'Fotos',videos:'Vídeos',legend:'Leyenda',quotes:'Frases',presentation:'Conoce al coach',presence:'Un momento de calma',parable:'Parábola',reflection:'Reflexión del día',photo:'Foto del coach',play:'Ver vídeo',error:'No se pudo cargar el contenido.',empty:'Los nuevos materiales aparecerán tras su publicación.',style:'Estilo de conversación',work:'Cómo trabajo',suitable:'Adecuado para',stories:'Historias',meditations:'Meditaciones',videoMeditations:'Meditaciones en vídeo',videoStories:'Historias en vídeo',otherVideos:'Conoce al coach',videoPending:'Las historias narradas en vídeo aún no se han publicado.',listen:'Escuchar meditación',audioPending:'La grabación con la voz aprobada aún no está disponible.',audioError:'No se pudo cargar la grabación. Inténtalo de nuevo.',read:'Texto de meditación',retry:'Reintentar',fiction:'Personaje ficticio de IA. La leyenda y las frases son originales, no hechos históricos. El coaching no sustituye la atención profesional.',staged:'Explora la presentación. Las conversaciones con este coach aún no están disponibles.',silent:'Sin sonido',narrated:'Narrado',more:'Leer más',close:'Cerrar',prev:'Anterior',next:'Siguiente',intro:'Presentación',listenIntro:'Escuchar la bienvenida',watchIntro:'Ver presentación',introPending:'El vídeo de presentación aún no se ha publicado.',introAudio:'Bienvenida en audio'}
}
const tabs=[['photos',ImageIcon],['videos',Video],['stories',BookOpen],['meditations',Headphones]]
const archivedMeditationLabel={ru:'Короткая медитация',en:'Short meditation',es:'Meditación breve'}
const FAVORITES_KEY='hh-my-coach-favorites-v1'
function storedFavorites(){try{const a=JSON.parse(window.localStorage.getItem(FAVORITES_KEY)||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string').slice(-8):[]}catch{return []}}
function Poster({src,alt='',symbol,priority=false}){
 const [failed,setFailed]=useState(false)
 return <div className={styles.poster}>{src&&!failed?<img src={src} alt={alt} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':undefined} decoding="async" onError={()=>setFailed(true)}/>:<span aria-hidden="true">{symbol}</span>}</div>
}
function QuoteCard({profile,c,onMore}){
 const [index,setIndex]=useState(0)
 const quotes=profile.legend?.aphorisms||[]
 if(!quotes.length)return null
 return <article className={styles.quoteCard}>
  <div className={styles.cardHead}><h2><Quote size={20}/>{c.quotes}</h2>{onMore&&<button onClick={onMore} type="button">{c.more}<ChevronRight size={15}/></button>}</div>
  <blockquote>«{quotes[index]}»</blockquote><cite>— {profile.name}</cite>
  {quotes.length>1&&<div className={styles.quoteControls}><button type="button" aria-label={c.prev} onClick={()=>setIndex((index+quotes.length-1)%quotes.length)}><ChevronLeft size={19}/></button><span>{index+1} / {quotes.length}</span><button type="button" aria-label={c.next} onClick={()=>setIndex((index+1)%quotes.length)}><ChevronRight size={19}/></button></div>}
 </article>
}
function ProfileAudioPlayer({item,label,c,playing,setPlaying}){
 const audio=useRef(null)
 const attempt=useRef(0)
 const [audioFailed,setAudioFailed]=useState(false)
 const isPlaying=playing===item.id
 useEffect(()=>{
  if(!isPlaying)return
  const el=audio.current
  return ()=>{
   attempt.current++
   el.pause()
   el.removeAttribute('src')
   el.load()
  }
 },[isPlaying])
 if(!item.audioHref)return <p>{c.audioPending}</p>
 function finish(){
  setPlaying(active=>active===item.id?null:active)
 }
 function failed(){
  if(!audio.current?.getAttribute('src'))return
  setAudioFailed(true)
  finish()
 }
 function start(){
  const el=audio.current
  const id=++attempt.current
  setAudioFailed(false)
  setPlaying(item.id)
  el.src=item.audioHref
  // Start inside the tap so Safari can use the user's media activation.
  void el.play().catch(error=>{
   if(attempt.current===id&&error.name!=='NotAllowedError')failed()
  })
 }
 return <>
  <audio ref={audio} aria-label={item.title} className={isPlaying?styles.audio:undefined}
   hidden={!isPlaying} controls preload="none" onEnded={finish} onError={failed}/>
  {!isPlaying&&<button type="button" className={styles.listen} onClick={start}><Play size={18}/>{audioFailed?c.retry:label}</button>}
  {audioFailed&&<p role="alert">{c.audioError}</p>}
 </>
}
function ProfilePracticeTile({item,c,playing,setPlaying,symbol}){
 const video=useRef(null)
 const [error,setError]=useState(false)
 const controller=useRef(null)
 if(!controller.current)controller.current=createProfilePracticePlayback({onError:setError})
 const open=playing===item.id
 useEffect(()=>{
  if(!open){controller.current.stop();setError(false)}
 },[open,item.src])
 useEffect(()=>{
  const player=controller.current
  const stop=()=>{player.stop();setPlaying(active=>active===item.id?null:active)}
  const hidden=()=>{if(document.visibilityState==='hidden')stop()}
  window.addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',hidden)
  return()=>{window.removeEventListener('pagehide',stop);document.removeEventListener('visibilitychange',hidden);player.stop()}
 },[item.id,item.src,setPlaying])
 function start(){
  if(document.visibilityState==='hidden')return
  if(controller.current.start(video.current,item.src))setPlaying(item.id)
 }
 function finish(event){
  if(controller.current.ended(event.currentTarget))setPlaying(active=>active===item.id?null:active)
 }
 return <article className={styles.tile} data-coach-profile-practice={item.id}>
   <video ref={video} controls={open} style={open?undefined:{display:"none"}} playsInline preload="none" poster={item.poster} aria-label={item.title} onPlaying={event=>controller.current.playing(event.currentTarget)} onError={event=>controller.current.mediaError(event.currentTarget)} onEnded={finish}/>
   {!open&&<><Poster src={item.poster} symbol={symbol}/><span className={styles.tileLabel}>{item.title}</span></>}
   {(!open||error)&&<button type="button" className={styles.play} onClick={start} aria-label={(error?c.retry:c.play)+': '+item.title}><Play size={24} fill="currentColor"/></button>}
   {error&&<span role="status">{c.error}</span>}
 </article>
}
export default function MyCoachSocialProfile({locale,profile:p}){
 const c=words[locale]
 const templeTracks=p.meditations.filter(item=>item.temple?.edition==='egyptian-practices-v1'&&item.temple.recording&&item.temple.prelude&&item.temple.closing)
 const [tab,setTab]=useState(p.photos.length?'photos':p.videos.length?'videos':'stories')
 const [playing,setPlaying]=useState(null)
 const [failed,setFailed]=useState([])
 const [favorite,setFavorite]=useState(false)
 const [photo,setPhoto]=useState(null)
 const lightbox=useRef(null)
 const content=useRef(null)
 useEffect(()=>{setFavorite(storedFavorites().includes(p.id))},[p.id])
 useEffect(()=>{const d=lightbox.current;if(photo&&d&&!d.open)d.showModal();else if(!photo&&d?.open)d.close()},[photo])
 function toggleFavorite(){
  const ids=storedFavorites()
  const next=favorite?ids.filter(id=>id!==p.id):[...new Set([...ids,p.id])].slice(-8)
  try{window.localStorage.setItem(FAVORITES_KEY,JSON.stringify(next))}catch{/* local preference only */}
  setFavorite(!favorite)
 }
 function selectTab(id,scroll=false){setPlaying(null);setTab(id);if(scroll)content.current?.scrollIntoView({block:'start',behavior:'instant'})}
 const practiceVideos=coachPracticeVideos(locale,p.id)
 const narrated=[...practiceVideos,...p.videos.filter(item=>item.spoken&&(item.kind==='episode'||p.stories.some(story=>story.id===item.id)))]
 const presentationVideo=p.videos.find(item=>item.kind==='presentation'&&!narrated.includes(item))
 const previews=p.videos.filter(item=>!narrated.includes(item)&&item!==presentationVideo)
 const counts={photos:p.photos.length,videos:narrated.length,stories:p.stories.length,meditations:practiceVideos.length+p.meditations.length+Number(Boolean(p.archivedMeditation))}
 // A clip failure is local to that exact item; keep an explicit same-source retry.
 function playGalleryVideo(id){setFailed(list=>list.filter(failedId=>failedId!==id));setPlaying(id)}
 function finishGalleryVideo(id){setPlaying(current=>current===id?null:current)}
 function failGalleryVideo(id){setFailed(list=>list.includes(id)?list:[...list,id]);finishGalleryVideo(id)}
 function videoGallery(items,featured=false){return <div className={featured?styles.presentationVideo:styles.gallery}>{items.map(item=>{
  if(item.kind==='practice')return <ProfilePracticeTile key={item.id} item={item} c={c} playing={playing} setPlaying={setPlaying} symbol={p.symbol}/>
  const title=item.title||p.stories.find(story=>story.id===item.id)?.title||c[item.kind]
  return <article key={item.id} className={styles.tile}>
     {playing===item.id&&!failed.includes(item.id)?<video src={item.src} poster={item.poster||undefined} controls autoPlay playsInline muted={!item.spoken} preload="none" aria-label={title} onEnded={()=>finishGalleryVideo(item.id)} onError={()=>failGalleryVideo(item.id)}>{item.captions&&<track kind="captions" src={item.captions} srcLang={locale} label={locale.toUpperCase()} default/>}</video>:<><Poster src={item.poster} symbol={p.symbol}/><button type="button" className={styles.play} onClick={()=>playGalleryVideo(item.id)} aria-label={(featured?c.watchIntro:c.play)+': '+title}><Play size={24} fill="currentColor"/></button><span className={styles.tileLabel}>{title}<small>{failed.includes(item.id)?c.error:item.spoken?c.narrated:c.silent}</small></span></>}
    </article>})}</div>}
 function audioPlayer(item,label){
  return <ProfileAudioPlayer item={item} label={label} c={c} playing={playing} setPlaying={setPlaying}/>
 }
 function meditationLibrary(){
  if(!practiceVideos.length&&!p.meditations.length&&!p.archivedMeditation)return <p className={styles.empty}>{c.empty}</p>
  const duration=locale==='ru'?'2–3 мин':'2–3 min'
  return <div className={styles.reading}>
   {practiceVideos.length>0&&<><h2 className={styles.sectionTitle}>{c.videoMeditations}</h2>{videoGallery(practiceVideos)}</>}
   {templeTracks.length>0&&<TemplePractice locale={locale} items={templeTracks} playing={playing} select={setPlaying}/>}
   {p.meditations.filter(item=>!templeTracks.includes(item)).map(item=><article key={item.id} className={styles.textCard}>
    <h3>{item.title}</h3>
    <small>{item.temple?.duration||duration}</small>
    {item.temple&&<><p><strong>{item.temple.prepare}</strong></p><p>{item.temple.prelude}</p><small>{item.temple.notice}</small></>}
    {audioPlayer(item,item.temple?.listen||c.listen)}
    <details><summary>{c.read}</summary>{item.segments.map((part,i)=><p key={i}>{part}</p>)}{item.temple&&<p><a href={item.temple.sourceUrl} target="_blank" rel="noreferrer">{item.temple.source}: {item.temple.sourceLabel}</a></p>}</details>
    {item.temple&&<details><summary>{item.temple.finish}</summary><p>{item.temple.closing}</p></details>}
   </article>)}
   {p.archivedMeditation&&<article className={styles.textCard}>
    <h3>{p.archivedMeditation.title}</h3>
    <small>{archivedMeditationLabel[locale]}</small>
    {audioPlayer(p.archivedMeditation,c.listen)}
    <details><summary>{c.read}</summary><p>{p.archivedMeditation.body}</p></details>
   </article>}
  </div>
 }
 return <main className={styles.root} lang={locale} data-coach-social-profile={p.id}>
  <div className={styles.shell}>
   <header className={styles.header}><a className={styles.back} href={'/'+locale+'/my-coach#all-coaches'} aria-label={c.back}><ArrowLeft size={22}/></a><a className={styles.brand} href={'/'+locale+'/my-coach'}><Leaf size={22}/>Holistic House</a>{templeTracks.length?<button type="button" className={styles.help} onClick={()=>{
     const help=document.querySelector('[data-hh-ihelp-trigger]')
     if(help instanceof HTMLElement)help.click()
     else window.location.assign('/'+locale+'/contact')
    }}>iHelp</button>:<span className={styles.brandPill}>My Coach</span>}</header>
   <section className={styles.hero}>
    {p.cover&&<div className={styles.heroCover} aria-hidden="true"><Poster src={p.cover} symbol={p.symbol} priority/></div>}
    <div className={styles.shade}/>
    <div className={styles.identity}><div className={styles.avatar}><Poster src={p.avatar} symbol={p.symbol}/></div><div className={styles.identityText}><h1>{p.name}</h1><p>{p.role}</p><div className={styles.stats}><span><ImageIcon size={15}/>{p.photos.length}</span><span><Video size={15}/>{p.videos.length+practiceVideos.length}</span><span className={styles.ai}>{c.ai}</span></div></div></div>
    <p className={styles.description}>{p.description}</p>
    <div className={styles.tags}>{p.tags.map(tag=><span key={tag}>{tag}</span>)}</div>
   </section>
   {templeTracks.length>0&&<a className={styles.secondary} style={{marginBottom:12}} href="#egyptian-practices" data-egyptian-practices-link><Headphones size={18}/>{templeTracks[0].temple.courseTitle}<ChevronRight size={17}/></a>}
   {p.admitted?<div className={styles.actions}>
    <MyCoachExpressStart locale={locale} href={p.talkHref} className={styles.primary}><Mic size={20}/><span>{c.talk}</span></MyCoachExpressStart>
    <a className={styles.secondary} href={p.chatHref}><MessageCircle size={20}/>{c.chat}</a>
    <button className={styles.secondary} type="button" aria-pressed={favorite} onClick={toggleFavorite}><Heart size={20} fill={favorite?'currentColor':'none'}/>{favorite?c.saved:c.favorite}</button>
   </div>:<p className={styles.staged} role="note">{c.staged}</p>}
   <section className={styles.homeMedia} aria-label={c.intro} data-coach-profile-home-presentation>
    <h2 className={styles.homeTitle}><Video size={20}/>{c.intro}</h2>
    <div className={styles.presentationGrid} data-video-active={Boolean(presentationVideo&&playing===presentationVideo.id)}>
     {presentationVideo?videoGallery([presentationVideo],true):<p className={styles.empty}>{c.introPending}</p>}
     <article className={styles.introAudio}><h3><Headphones size={19}/>{c.introAudio}</h3><p>{p.name} · {p.role}</p>{audioPlayer({id:'profile-intro',title:c.introAudio+' · '+p.name,audioHref:p.presentationAudioHref},c.listenIntro)}</article>
    </div>
   </section>
   {tab!=='meditations'&&tab!=='videos'&&<section id="coach-profile-meditations" className={styles.homeMedia} aria-label={c.meditations} data-coach-profile-home-meditations><h2 className={styles.homeTitle}><Headphones size={20}/>{c.meditations}</h2>{meditationLibrary()}</section>}
   <nav className={styles.tabs} aria-label="My Coach">{tabs.map(([id,Icon])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>selectTab(id)}><Icon size={18}/><span>{c[id]}</span>{counts[id]!==undefined&&<small>{counts[id]}</small>}</button>)}</nav>
   <section id={tab==='meditations'?'coach-profile-meditations':undefined} className={styles.content} ref={content} aria-label={c[tab]} data-coach-profile-tab={tab}>
    {tab==='photos'&&(p.photos.length?<div className={styles.gallery}>{p.photos.map((item,i)=><button key={item.id} type="button" className={styles.tile} onClick={()=>setPhoto(item.src)} aria-label={c.photo+' '+(i+1)+': '+p.name}><Poster src={item.src} alt={p.name} symbol={p.symbol}/></button>)}</div>:<p className={styles.empty}>{c.empty}</p>)}
    {tab==='videos'&&<div className={styles.reading}><h2 className={styles.sectionTitle}>{c.videoStories}</h2>{narrated.length?videoGallery(narrated):<p className={styles.empty}>{c.videoPending}</p>}{!!previews.length&&<><h2 className={styles.sectionTitle}>{c.otherVideos}</h2>{videoGallery(previews)}</>}</div>}
    {tab==='stories'&&<div className={styles.reading}>{p.legend?<article className={styles.textCard}><h2>{p.legend.title}</h2><p>{p.legend.body}</p></article>:<p className={styles.empty}>{c.empty}</p>}{[[c.style,p.style],[c.work,p.workStyle],[c.suitable,p.suitable]].filter(row=>row[1]).map(([label,body])=><article key={label} className={styles.textCard}><h3>{label}</h3><p>{body}</p></article>)}</div>}
    {tab==='stories'&&<div className={styles.reading}><QuoteCard profile={p} c={c}/>{!!p.stories.length&&<h2 className={styles.sectionTitle}>{c.stories}</h2>}{p.stories.map(story=><details className={styles.textCard} key={story.id}><summary><small>{c[story.kind]}</small>{story.title}</summary><p>{story.body}</p></details>)}{!p.legend&&!p.stories.length&&<p className={styles.empty}>{c.empty}</p>}</div>}
    {tab==='meditations'&&meditationLibrary()}
   </section>
   {['photos','videos'].includes(tab)&&p.legend&&<div className={styles.previewCards}><article className={styles.textCard}><div className={styles.cardHead}><h2><BookOpen size={20}/>{c.legend}</h2><button type="button" onClick={()=>selectTab('stories',true)}>{c.more}<ChevronRight size={15}/></button></div><div className={styles.legendPreview}>{p.photos[0]&&<div><Poster src={p.photos[0].src} symbol={p.symbol}/></div>}<p>{p.legend.body}</p></div></article><QuoteCard profile={p} c={c} onMore={()=>selectTab('stories',true)}/></div>}
   <footer className={styles.disclosure}>{c.fiction}</footer>
   <dialog ref={lightbox} className={styles.lightbox} onClose={()=>setPhoto(null)} aria-label={c.photo}><button type="button" className={styles.close} onClick={()=>setPhoto(null)} aria-label={c.close}><X size={24}/></button>{photo&&<img src={photo} alt={p.name}/>}</dialog>
  </div>
 </main>
}
