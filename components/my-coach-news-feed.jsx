'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Heart,Play,SlidersHorizontal,ArrowRight} from 'lucide-react'
import {coachSessionHref,localCoachText,PUBLIC_COACH_TOPICS} from '@/lib/coaching/persona-registry-public.mjs'
import {coachFeedLibrary,interleaveCoachFeed,filterCoachFeed} from '@/lib/coaching/coach-feed-library.mjs'
import {coachFeedProfileHref} from '@/lib/coaching/coach-feed-navigation.mjs'
import {coachProfileHref,coachPresentationHref} from '@/lib/coaching/coach-profile-navigation.mjs'
import styles from './my-coach-news-feed.module.css'

const copy={
 ru:{filter:'Фильтры',all:'Все',coach:'Коуч',topic:'Тема',search:'Поиск коуча',pace:'Темп',any:'Любой',slow:'Медленный',balanced:'Средний',fast:'Быстрый',favorites:'Избранные',reset:'Сбросить',kind:'Тип ролика',presentation:'Знакомство',presence:'Минута рядом',play:'Смотреть видео',profile:'Презентация коуча',about:'О коуче',newCoach:'Живые сессии пока недоступны',noVideo:'Открыть презентацию',more:'Показать ещё',end:'Вы посмотрели все доступные публикации.',empty:'По выбранным фильтрам публикаций нет.',real:'Реальные специалисты — в списке коучей',direction:'Направление',relax:'Релакс',business:'Бизнес',love:'Любовь',magic:'Магия',silent:'Видео без звука',favorite:'В избранное',unfavorite:'Из избранного',error:'Видео не загрузилось. Откройте презентацию.'},
 en:{filter:'Filters',all:'All',coach:'Coach',topic:'Topic',search:'Find a coach',pace:'Pace',any:'Any',slow:'Slow',balanced:'Balanced',fast:'Fast',favorites:'Favorites',reset:'Reset',kind:'Video type',presentation:'Meet your coach',presence:'A quiet moment',play:'Watch video',profile:'Coach presentation',about:'About the coach',newCoach:'Live sessions are not available yet',noVideo:'Open presentation',more:'Show more',end:'You have reached the end of the available posts.',empty:'No posts match these filters.',real:'Find human practitioners in the coach list',direction:'Focus',relax:'Relax',business:'Business',love:'Love',magic:'Magic',silent:'Silent video',favorite:'Add to favorites',unfavorite:'Remove from favorites',error:'Video could not load. Open the presentation.'},
 es:{filter:'Filtros',all:'Todos',coach:'Coach',topic:'Tema',search:'Buscar coach',pace:'Ritmo',any:'Cualquiera',slow:'Lento',balanced:'Equilibrado',fast:'Rápido',favorites:'Favoritos',reset:'Restablecer',kind:'Tipo de vídeo',presentation:'Conoce al coach',presence:'Un momento de calma',play:'Ver vídeo',profile:'Presentación del coach',about:'Sobre el coach',newCoach:'Las sesiones en directo aún no están disponibles',noVideo:'Abrir presentación',more:'Mostrar más',end:'Has visto todas las publicaciones disponibles.',empty:'No hay publicaciones con estos filtros.',real:'Profesionales reales en la lista de coaches',direction:'Enfoque',relax:'Relax',business:'Negocio',love:'Amor',magic:'Magia',silent:'Vídeo sin sonido',favorite:'Añadir a favoritos',unfavorite:'Quitar de favoritos',error:'No se pudo cargar el vídeo. Abre la presentación.'}
}
const editorialLabels={ru:{parable:'Притча',reflection:'Мысль дня',reading:'Текст',narrated:'С озвучкой'},en:{parable:'Parable',reflection:'Thought of the day',reading:'Text',narrated:'Narrated'},es:{parable:'Parábola',reflection:'Reflexión del día',reading:'Texto',narrated:'Narrado'}}
const PAGE=4
function FeedPost({item,person,c,locale,categories,playing,onPlay,onStop,favorite,onFavorite,onEditorial,preferencesBusy,presentationFormat}){
 const node=useRef(null)
 const [failed,setFailed]=useState(false)
 useEffect(()=>{
  if(!playing||!node.current||typeof IntersectionObserver==='undefined')return
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>!e.isIntersecting||e.intersectionRatio<.15))onStop(item.id)},{threshold:.15})
  observer.observe(node.current)
  return()=>observer.disconnect()
 },[playing,item.id,onStop])
 const profile=person.staged?null:coachFeedProfileHref(coachPresentationHref(coachSessionHref(locale,item.coachId),presentationFormat))
 const script=item.texts?.[locale]||item.texts?.en||null
 return <article ref={node} className={styles.post} data-my-coach-feed-post={item.id}>
  <div className={styles.postHeader}>
   <div><strong>{person.name}</strong><p>{person.role}</p></div>
   {!person.staged&&<button className={styles.iconButton} type="button" aria-pressed={favorite} aria-label={(favorite?c.unfavorite:c.favorite)+': '+person.name} disabled={preferencesBusy} onClick={()=>onFavorite(item.coachId)}><Heart size={22} fill={favorite?'currentColor':'none'} aria-hidden="true"/></button>}
  </div>
  {(!script||item.src)&&<div className={styles.media} data-my-coach-feed-media>
   {item.poster&&<img className={styles.poster} src={item.poster} alt="" width={480} height={672} loading="lazy" decoding="async" fetchPriority="low"/>}
   {playing&&item.src&&!failed?<video className={styles.video} src={item.src} poster={item.poster||undefined} preload="none" muted={!item.spoken} playsInline controls autoPlay
    aria-label={c[item.kind]+': '+person.name} onEnded={()=>onStop(item.id)} onError={()=>{setFailed(true);onStop(item.id)}}>{item.captions&&<track kind="captions" src={item.captions} srcLang={locale} label={locale.toUpperCase()} default/>}</video>:
    item.src&&!failed?<button type="button" className={styles.play} onClick={()=>onPlay(item.id)} aria-label={c.play+': '+person.name}><Play size={26} fill="currentColor" aria-hidden="true"/></button>:null}
   <span className={styles.mediaLabel}>{c[item.kind]}{item.src?' · '+(item.spoken?c.narrated:c.silent):''}</span>
   <div className={styles.overlay}><h3>{person.name}</h3><p>{person.role}</p></div>
  </div>}
  <div className={styles.postBody}>
   <a className={styles.cta} href={coachProfileHref(locale,item.coachId,presentationFormat)}>{({ru:'Профиль коуча',en:'Coach profile',es:'Perfil del coach'})[locale]}<ArrowRight size={17} aria-hidden="true"/></a>
   {script&&<div className={styles.story} data-my-coach-feed-script={item.id}><span>{c[item.kind]}{!item.src?' · '+c.reading:''}</span><h3>{script.title}</h3><p>{script.body}</p></div>}
   {item.kind==='presentation'&&<p>{person.description}</p>}
   <div className={styles.tags}>{[person.topic,...person.related.slice(0,2)].filter(Boolean).map(id=><span key={id}>{categories[id]}</span>)}</div>
   {failed&&<p role="status">{c.error}</p>}
   {person.staged?<><p>{c.newCoach}</p><button type="button" className={styles.cta} onClick={()=>onEditorial(item.coachId)}>{c.about}<ArrowRight size={17}/></button></>:
    <a className={styles.cta} href={profile}>{c.profile}<ArrowRight size={17} aria-hidden="true"/></a>}
  </div>
 </article>
}
export default function MyCoachNewsFeed({locale,coaches,previews,categories,topic,onTopic,search,onSearch,pace,onPace,favorites,onlyFavorites,onOnlyFavorites,onFavorite,direction,presentationFormat,onDirection,onEditorial,onList,preferencesBusy=false}){
 const c={...(copy[locale]||copy.en),...(editorialLabels[locale]||editorialLabels.en)}
 const [advanced,setAdvanced]=useState(false)
 const [coachId,setCoachId]=useState('all')
 const [kind,setKind]=useState('all')
 const [limit,setLimit]=useState(PAGE)
 const [active,setActive]=useState(null)
 const sentinel=useRef(null)
 const people=useMemo(()=>[
  ...coaches.map(p=>({...p,name:localCoachText(p.name,locale),role:localCoachText(p.role,locale),description:localCoachText(p.description,locale),staged:false})),
  ...previews.map(p=>({...p,staged:true}))
 ],[coaches,previews,locale])
 const peopleById=useMemo(()=>new Map(people.map(p=>[p.id,p])),[people])
 const items=useMemo(()=>filterCoachFeed(interleaveCoachFeed(people.map(p=>coachFeedLibrary(p.id,p.staged?p:null,locale))),{coachId,kind}),[people,coachId,kind,locale])
 // Do not restart on unrelated favorite updates or new array identities.
 const filterKey=JSON.stringify([topic,search,pace,onlyFavorites,direction,coachId,kind])
 useEffect(()=>{setLimit(PAGE);setActive(null)},[filterKey])
 useEffect(()=>{
  if(limit>=items.length||!sentinel.current||typeof IntersectionObserver==='undefined')return
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))setLimit(n=>Math.min(n+PAGE,items.length))},{rootMargin:'180px'})
  observer.observe(sentinel.current)
  return()=>observer.disconnect()
 },[limit,items.length])
 useEffect(()=>{
  const stop=()=>{if(document.visibilityState==='hidden')setActive(null)}
  document.addEventListener('visibilitychange',stop)
  return()=>document.removeEventListener('visibilitychange',stop)
 },[])
 const stop=id=>setActive(value=>value===id?null:value)
 useEffect(()=>{if(active&&!items.some(item=>item.id===active))setActive(null)},[active,items])
 const reset=()=>{onDirection('all');onTopic('all');onSearch('');onPace('any');onOnlyFavorites(false);setCoachId('all');setKind('all')}
 return <section className={styles.feed} data-my-coach-news-feed aria-label="News feed">
  <div className={styles.filters}>
   <div className={styles.quick}>
    <label><span>{c.coach}</span><select data-my-coach-feed-coach value={coachId} onChange={e=>setCoachId(e.target.value)}><option value="all">{c.all}</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <button type="button" className={styles.filterButton} aria-expanded={advanced} aria-controls="my-coach-feed-advanced" data-my-coach-feed-filter onClick={()=>setAdvanced(v=>!v)}><SlidersHorizontal size={19} aria-hidden="true"/>{c.filter}</button>
   </div>
   <div className={styles.chips} role="group" aria-label={c.direction}>
    {['relax','business','love','magic'].map(id=><button type="button" key={id} data-my-coach-feed-direction={id} aria-pressed={direction===id} onClick={()=>{setCoachId('all');onDirection(id)}}>{c[id]}</button>)}
   </div>
   {advanced&&<div id="my-coach-feed-advanced" className={styles.advanced}>
    <label>{c.search}<input type="search" value={search} maxLength={90} onChange={e=>{setCoachId('all');onSearch(e.target.value)}}/></label>
    <label>{c.topic}<select value={topic} onChange={e=>{setCoachId('all');onTopic(e.target.value)}}><option value="all">{c.all}</option>{PUBLIC_COACH_TOPICS.map(id=><option key={id} value={id}>{categories[id]}</option>)}</select></label>
    <label>{c.kind}<select data-my-coach-feed-kind value={kind} onChange={e=>setKind(e.target.value)}><option value="all">{c.all}</option>{['presentation','presence','parable','reflection'].map(id=><option key={id} value={id}>{c[id]}</option>)}</select></label>
    <label>{c.pace}<select value={pace} onChange={e=>{setCoachId('all');onPace(e.target.value)}}>{['any','slow','balanced','fast'].map(id=><option key={id} value={id}>{c[id]}</option>)}</select></label>
    <label className={styles.check}><input type="checkbox" checked={onlyFavorites} onChange={e=>{setCoachId('all');onOnlyFavorites(e.target.checked)}}/>{c.favorites}</label>
    <button className={styles.filterButton} type="button" onClick={reset}>{c.reset}</button>
   </div>}
  </div>
  {items.slice(0,limit).map(item=><FeedPost key={item.id} item={item} person={peopleById.get(item.coachId)} c={c} locale={locale} categories={categories}
   presentationFormat={presentationFormat} playing={active===item.id} onPlay={setActive} onStop={stop} favorite={favorites.includes(item.coachId)} onFavorite={onFavorite} onEditorial={onEditorial} preferencesBusy={preferencesBusy}/>)}
  {!items.length&&<p role="status" className={styles.note}>{c.empty}</p>}
  {limit<items.length?<div ref={sentinel}><button className={styles.more} type="button" onClick={()=>setLimit(n=>Math.min(n+PAGE,items.length))}>{c.more}</button></div>:items.length>0?<p className={styles.note}>{c.end}</p>:null}
  <button type="button" className={styles.more} onClick={onList}>{c.real}</button>
 </section>
}
