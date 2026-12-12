'use client'
import {useState} from 'react'
import {getCoachPersona} from '@/lib/coaching/persona-registry-public.mjs'
import {coachModuleMotionMedia} from '@/lib/coaching/coach-module-media.mjs'
import {MY_COACH_STATIC_ARTWORK} from '@/lib/coaching/my-coach-static-artwork.mjs'
import styles from './personal-chats.module.css'
export default function CoachChatPortrait({coachId}){
 const [failed,setFailed]=useState(false)
 const src=coachModuleMotionMedia(coachId)?.poster||(coachId==='harry'?'/images/holistic-house/my-coach-motion/harry-soft-still.webp':coachId==='genie'?MY_COACH_STATIC_ARTWORK.genie256:coachId==='caesar'?'/images/holistic-house/my-coach-motion/caesar-emblem.svg':'/images/holistic-house/my-coach-motion/'+coachId+'-still.webp')
 return <span className={styles.chatPortrait} aria-hidden="true">{failed?getCoachPersona(coachId)?.symbol:<img src={src} alt="" width={54} height={54} loading="lazy" onError={()=>setFailed(true)}/>}</span>
}
