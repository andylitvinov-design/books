'use client'

// The caller supplies ordered, localized stages projected from its protocol.
// Selection and evidence remain owned by that protocol. The rail keeps no copy.
const statusNames={
 en:{empty:'Not answered',pending:'Awaiting confirmation',confirmed:'Confirmed',skipped:'Skipped'},
 ru:{empty:'Пока без ответа',pending:'Ожидает подтверждения',confirmed:'Подтверждено',skipped:'Пропущено'},
 es:{empty:'Sin respuesta',pending:'Pendiente de confirmación',confirmed:'Confirmado',skipped:'Omitido'}
}
const symbols={empty:'○',pending:'◐',confirmed:'✓',skipped:'–'}

export default function SessionProgressRail({stages,locale,label,className,position,description,
 selectedId,controls,onSelect,buttonClassName,dialogueProgress=false}){
 const names=statusNames[locale]||statusNames.en
 const phaseNames=locale==='ru'?{past:'Этап позади',current:'Текущий этап',next:'Предстоящий этап'}:locale==='es'?{past:'Etapa anterior',current:'Etapa actual',next:'Etapa siguiente'}:{past:'Earlier dialogue stage',current:'Current dialogue stage',next:'Upcoming dialogue stage'}
 return <span className={className} data-session-progress-rail role={position==null?'group':'progressbar'}
  aria-label={label} aria-valuemin={position==null?undefined:0} aria-valuemax={position==null?undefined:stages.length}
  aria-valuenow={position} aria-valuetext={position==null?undefined:description}>
  {stages.map((row,index)=>{
   const status=row.status==='skipped'||(row.total>0&&row.skipped===row.total)?'skipped':
    row.status==='needs_confirmation'?'pending':row.tone==='green'?'confirmed':row.tone==='yellow'||row.tone==='amber'?'pending':'empty'
   const phase=position==null?null:index+1<position?'past':index+1===position?'current':'next'
    const text=dialogueProgress&&phase?[row.label,phaseNames[phase]].join(' · '):[row.label,names[status],Number.isInteger(row.confirmed)&&Number.isInteger(row.total)?row.confirmed+'/'+row.total:null].filter(Boolean).join(' · ')
   const tone=status==='skipped'?'blue-gray':row.status==='needs_confirmation'?'yellow':row.tone
   if(onSelect)return <button key={row.id} type="button" className={buttonClassName}
    data-stage-id={row.id} data-stage-tone={tone} data-evidence={row.evidence||status}
    aria-label={text} aria-expanded={selectedId===row.id} aria-controls={controls}
    aria-current={row.active?'step':undefined} onClick={()=>onSelect(row.id)}>
    <span aria-hidden="true">{index+1} {symbols[status]}</span><span>{row.label}</span>
   </button>
   return <span key={row.id} data-stage-id={row.id} data-group-progress data-stage-tone={tone}
    data-stage-status={row.active?'current':row.status} data-stage-resolution={row.status} data-dialogue-stage={dialogueProgress?phase:undefined}
    data-complete={row.tone==='green'?'true':undefined} data-current={row.active?'true':undefined}
    title={text} role="img" aria-label={text} aria-current={row.active?'step':undefined}/>
  })}
 </span>
}
