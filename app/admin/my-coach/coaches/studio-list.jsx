'use client'
import {useState} from 'react'
import Link from 'next/link'
import {coachStudioListRows,STUDIO_LIST_FILTERS} from '@/lib/coaching/coach-studio-list.mjs'
import styles from './studio.module.css'
const labels={all:'Все',draft:'Черновики',reviewed:'Проверены',published:'Опубликованы'}
const formatter=new Intl.DateTimeFormat('ru',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})
export default function CoachStudioList({drafts}){
 const [filter,setFilter]=useState('all')
 const {counts,visible}=coachStudioListRows(drafts,filter)
 return <section aria-label="Список коучей">
  <p>Публикация карточки и допуск к живому голосу проверяются отдельно.</p>
  <div className={styles.filters} role="group" aria-label="Статус карточки">{STUDIO_LIST_FILTERS.map(key=><button type="button" key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{labels[key]} · {counts[key]}</button>)}</div>
  <p role="status" className={styles.listCount}>Показано {visible.length} из {counts.all}</p>
  {visible.length===0?<p>{counts.all?'Нет коучей в этой категории.':'Черновиков пока нет.'}</p>:<ul className={styles.list}>{visible.map(({row:draft,state})=><li className={styles.panel} key={draft.id}>
    <Link href={'/admin/my-coach/coaches/'+draft.id}>{draft.name?.ru||draft.name?.en||draft.name?.es||draft.slug}</Link>
    <p>{state.active?'Карточка опубликована · версия '+state.active:state.reviewed?'Проверен':'Черновик'} · ревизия {state.revision??'—'}</p>
    {state.pending&&<p className={styles.listCount}>{state.reviewed?'Новая ревизия проверена, но пока не опубликована.':'Есть неопубликованные изменения.'}</p>}
    <p><Link href={'/admin/my-coach/coaches/new?copy='+encodeURIComponent(draft.id)}>Копировать настройки</Link></p>
    <time dateTime={new Date(draft.updated_at).toISOString()}>{formatter.format(new Date(draft.updated_at))} UTC</time>
  </li>)}</ul>}
 </section>
}
