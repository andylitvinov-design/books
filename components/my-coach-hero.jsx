'use client'
import {useImperativeHandle,useState} from 'react'
import MyCoachMotionMedia from './my-coach-motion-media'

// Selecting the current portrait only starts its opening clip. Keep that
// update local so it need not render the directory or all course lessons.
// Only the explicit choice handlers below the hero get an activation ref.
export default function MyCoachHero({selected,activation}){
 const [activatedCoach,setActivatedCoach]=useState(null)
 useImperativeHandle(activation,()=>({activate(id){setActivatedCoach(id)}}),[])
 return <MyCoachMotionMedia personaId={selected.id} phase="greeting" context="hero" pilotActivated={activatedCoach===selected.id} deferHiddenHeroMedia />
}
