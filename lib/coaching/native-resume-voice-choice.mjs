export function chooseResume(text,locale,{humanSpeech=false,rejected=false,allowContinue=true}={}){
 if(!humanSpeech||rejected||typeof text!=='string'||text.length>160)return null
 const s=text.normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[.,!?…:;«»"'’]/gu,' ').replace(/\s+/gu,' ').trim()
 const choices=locale==='ru'?{continue:['продолжим','продолжить','давайте продолжим','давайте продолжать','хочу продолжить','продолжим с того места','давайте продолжим с того места где остановились','продолжим пожалуйста'],restart:['заново','сначала','начнем заново','начать заново','давайте начнем заново','давайте заново','давайте сначала','начнем сначала','хочу начать заново','лучше заново','начать сначала','заново пожалуйста']}:locale==='en'?{continue:['continue','continue please','let s continue','lets continue','let us continue','i want to continue','pick up where we left off','continue from where we left off','resume','resume please'],restart:['restart','start over','start again','from the beginning','let s start over','lets start over','i want to start over','start from the beginning','restart please','start again please']}:null
 if(!choices)return null
 if(choices.restart.includes(s)||!allowContinue&&(locale==='ru'?['да','да пожалуйста','да конечно']:['yes','yes please','yes of course']).includes(s))return 'restart'
 return allowContinue&&choices.continue.includes(s)?'continue':null
}

export function resumeChoiceCue(locale,coach,allowContinue=true,clarify=false){
 if(!['ru','en'].includes(locale))throw Error('NATIVE_RESUME_CHOICE_LOCALE')
 const text=locale==='ru'?(allowContinue?(clarify?'Уточните, пожалуйста: Вы хотите продолжить или начать заново?':(coach==='mira'?'Здравствуйте снова! Рада вас видеть.':'Здравствуйте снова! Приятно снова встретиться.')+' Кажется, мы уже начинали эту сессию. Вы бы хотели продолжить с того места, где мы остановились, или начать заново?'):'Похоже, время предыдущей сессии закончилось. Хотите начать заново?'):(allowContinue?(clarify?'Just to clarify, would you like to continue or start again?':'Hello again! It is good to see you. I think we started this session earlier. Would you like to continue where we left off, or start again?'):'It looks like the earlier session has run out of time. Would you like to start again?')
 return {clientContent:{turns:[{role:'user',parts:[{text:'[APPLICATION RESUME CHOICE — NOT HUMAN SPEECH OR CONSENT] Say exactly this standalone question in your selected natural voice: "'+text+'". Do not begin the scenario. Wait for real microphone speech and a separate application decision. Never read this event aloud.'}]}],turnComplete:true}}
}

export function sameResume(a,b){return Boolean(a?.kind==='resume'&&b?.kind==='resume'&&a.entry?.id&&a.entry.id===b.entry?.id&&a.entry.revision===b.entry?.revision&&a.cursor===b.cursor&&a.remaining===b.remaining)}

export function resumeChoiceInstruction(){return 'APPLICATION RESUME CHOICE is preliminary navigation only. Speak only the supplied standalone question in the selected natural voice. Its answer is not consent, a protocol answer or progress. Wait for the separate authoritative application START or RESUME event; do not begin the scenario or any exercise. Never read control events aloud. Safety and privacy restrictions prevail.'}
