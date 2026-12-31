'use client'
import {memo,startTransition,useImperativeHandle,useState} from 'react'
import MotionMedia from './my-coach-motion-media'

// Directory tiles have independent visibility state. A choice in the rail
// should not re-render every unchanged portrait below it.
export const MyCoachMotionMedia=memo(MotionMedia)

// Selecting the current portrait only starts its opening clip. Keep the
// decorative work interruptible. Selection, links and permissions never wait
// for this transition. Only explicit choice handlers get the activation ref.
export default function MyCoachHero({activation,children}){
 const [activatedCoach,setActivatedCoach]=useState(null)
 useImperativeHandle(activation,()=>({
  activate(id){startTransition(()=>setActivatedCoach(id))}
 }),[])
 return children(activatedCoach)
}
