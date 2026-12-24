import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceCoachConversationNeeds as advance,readCoachConversationNeeds as read,currentCoachAdviceRequest,currentCoachConversationMatch}
  from '../lib/coaching/coach-conversation-needs.mjs'

const empty=Object.freeze({noAdvice:false,noQuestions:false,listeningRequested:false,repairRequested:false})
const listening=Object.freeze({noAdvice:true,noQuestions:true,listeningRequested:true,repairRequested:false})
const scripts={
  ru:{
    listen:['Я устал. Просто выслушай меня.','Я сейчас хочу выговориться.',
      'Мне нужна поддержка, а не решение.','Можно просто выговориться?',
      'Можешь просто меня выслушать?','Мне важно, чтобы ты просто выслушал меня.',
      'Пожалуйста, побудь со мной.'],
    short:['Да.','Угу.','Спасибо.','Я пока думаю.','Дальше.'],
    noAdvice:'Не надо советов, я просто хочу поговорить.',
    noQuestions:'Не задавай сейчас вопросы, пожалуйста.',
    inviteAdvice:'Теперь дай мне совет.',
    inviteQuestions:'Теперь можешь задавать мне вопросы.',
    repair:'Вы меня не слышите.',
    changeTopic:'Давай лучше поговорим о работе.',
    explicitBoth:'Теперь дай мне совет и можешь задавать мне вопросы.',
    noAdviceAllowQuestions:'Не надо советов, но теперь можешь задавать вопросы.',
    noQuestionsAllowAdvice:'Не задавай вопросов, но теперь дай мне совет.',
  },
  en:{
    listen:['I am tired. Just listen.','I want to vent.',
      'I just need support, not solutions.','Could I just vent?',
      'Could you just listen to me for a moment?','I just need you to listen.',
      'Please just be with me.'],
    short:['Yes.','Okay.','Thank you.','I am still thinking.','Go on.'],
    noAdvice:"I don't want advice, I just want to talk.",
    noQuestions:"Don't ask me any questions right now.",
    inviteAdvice:'Now give me advice.',
    inviteQuestions:'Now you can ask me questions.',
    repair:"You're not listening to me.",
    changeTopic:"Let's talk about my work instead.",
    explicitBoth:'Now give me advice and you can ask me questions.',
    noAdviceAllowQuestions:"No advice, but now you can ask me questions.",
    noQuestionsAllowAdvice:"No questions, but now give me advice.",
  },
  es:{
    listen:['Estoy cansado. Solo escúchame.','Quiero desahogarme.',
      'Necesito apoyo, no soluciones.','¿Puedo desahogarme?',
      '¿Puedes escucharme un momento?','Solo necesito que me escuches.',
      'Simplemente escúchame, por favor.'],
    short:['Sí.','Vale.','Gracias.','Todavía estoy pensando.','Sigue.'],
    noAdvice:'No necesito consejos, quiero hablar.',
    noQuestions:'No me hagas preguntas ahora.',
    inviteAdvice:'Ahora dame un consejo.',
    inviteQuestions:'Ya puedes hacerme preguntas.',
    repair:'No me estás escuchando.',
    changeTopic:'Cambiemos de tema y hablemos del trabajo.',
    explicitBoth:'Ahora dame un consejo y ya puedes hacerme preguntas.',
    noAdviceAllowQuestions:'Sin consejos, pero ya puedes hacerme preguntas.',
    noQuestionsAllowAdvice:'Sin preguntas, pero ahora dame un consejo.',
  },
}
for(const [locale,s] of Object.entries(scripts)){
  test(locale+': direct and indirect requests select listening without invented emotion',()=>{
    for(const words of s.listen)assert.deepEqual(advance(empty,words),listening,words)
  })
  test(locale+': short replies and ordinary topic changes keep the chosen need',()=>{
    let state=advance(empty,s.listen[0])
    for(const words of [...s.short,s.changeTopic]){
      state=advance(state,words)
      assert.deepEqual(state,listening,words)
    }
  })
  test(locale+': advice and question restrictions can be independently set and released',()=>{
    const advice=advance(empty,s.noAdvice)
    assert.deepEqual(advice,{...empty,noAdvice:true})
    const questions=advance(empty,s.noQuestions)
    assert.deepEqual(questions,{...empty,noQuestions:true})
    assert.deepEqual(advance(listening,s.inviteAdvice),{...empty,noQuestions:true})
    assert.deepEqual(advance(listening,s.inviteQuestions),{...empty,noAdvice:true})
    assert.deepEqual(advance(listening,s.explicitBoth),empty)
    assert.deepEqual(advance(listening,s.noAdviceAllowQuestions),{...empty,noAdvice:true})
    assert.deepEqual(advance(listening,s.noQuestionsAllowAdvice),{...empty,noQuestions:true})
  })
  test(locale+': repair is current-turn only and does not revoke independent needs',()=>{
    assert.deepEqual(advance(empty,s.repair),{...empty,repairRequested:true})
    const repaired=advance(listening,s.repair)
    assert.deepEqual(repaired,{...listening,repairRequested:true})
    assert.deepEqual(advance(repaired,s.short[0]),listening)
  })
  test(locale+': multi-turn replay uses only user words and does not close on thanks',()=>{
    const turns=[{role:'user',content:s.listen[0]}]
    for(const words of s.short){
      turns.push({role:'assistant',content:s.explicitBoth},{role:'user',content:words})
    }
    turns.push({role:'tool',content:s.explicitBoth},{role:'system',content:s.explicitBoth})
    assert.deepEqual(read({turns,message:s.changeTopic}),listening)
    assert.deepEqual(read({turns,message:s.explicitBoth}),empty)
    assert.deepEqual(read({turns:[{role:'user',text:s.listen[0]}],message:s.short[0]}),listening)
    assert.deepEqual(read({initial:listening,turns:[],message:s.short[0]}),listening)
  })
}
const nearMisses=[
  'Мама сказала: «просто выслушай меня».',
  'Мой начальник сказал просто выслушай меня.',
  'Сегодня мама сказала просто выслушай меня.',
  'Он сказал, что ты меня не слышишь.',
  'Мне сказали не задавай вопросов.',
  'Я сказала ему просто выслушай меня.',
  'Если я скажу просто выслушай меня, это будет пример.',
  'Например, можно сказать просто выслушай меня.',
  'Я не прошу, чтобы ты просто выслушал меня.',
  'Я не хочу просто выговориться.',
  'Я не говорю, что вы меня не слышите.',
  'Я не говорил без советов.',
  'А если я скажу просто выслушай меня?',
  'Слушай, а что это значит?',
  'Послушайте, я хочу задать вопрос.',
  'Он меня не слышит.',
  '"Просто выслушай меня"',
  'Вот пример кода: '+String.fromCharCode(96)+'no advice'+String.fromCharCode(96)+'.',
  "My colleague said 'just listen'.",
  'My colleague said just listen to me.',
  'She asked no questions right now.',
  'I told my partner just listen to me.',
  'If I say just listen, that is an example.',
  'For example, say just listen.',
  "I'm not asking you to just listen.",
  "I don't want to just vent.",
  "I'm not saying you're not listening.",
  "I didn't say no advice.",
  "Don't stop asking questions.",
  'What if I say just listen?',
  "He isn't listening to me.",
  'Mi madre dijo «solo escúchame».',
  'Mi jefe dijo solo escúchame.',
  'Me dijeron no me hagas preguntas.',
  'Si yo dijera solo escúchame, sería un ejemplo.',
  'Por ejemplo, puedes decir solo escúchame.',
  'No pido que solo escúchame.',
  'No quiero desahogarme.',
  'No digo que no me estás escuchando.',
  'No dije que no quiero consejos.',
  '¿Y si yo dijera solo escúchame?',
  'Ella no me escucha.',
]
test('quoted, reported, hypothetical, negated and third-person near misses do not set needs',()=>{
  for(const words of nearMisses)assert.deepEqual(advance(empty,words),empty,words)
})
test('quoted or reported invitations cannot release an active client boundary',()=>{
  const examples=[
    'Ты написал: «Теперь дай мне совет и можешь задавать вопросы».',
    'Мама сказала теперь дай мне совет.',
    'Если я скажу теперь можешь задавать вопросы, это будет пример.',
    "You said 'now give me advice and ask me questions'.",
    'My friend said give me advice.',
    'If I ask you to give me advice, that will be a different choice.',
    'Dijiste «ahora dame un consejo y hazme preguntas».',
    'Mi amiga dijo ahora dame un consejo.',
    'Si yo dijera hazme una pregunta, sería otra opción.',
  ]
  for(const words of examples)assert.deepEqual(advance(listening,words),listening,words)
})
test('an actual later sentence can make a request after a quoted or reported example',()=>{
  for(const words of [
    'Мама сказала «не говори». Сейчас просто выслушай меня.',
    "She said 'no advice'. Now give me advice.",
    'Mi madre dijo «no preguntes». Ahora puedes hacerme preguntas.',
  ]){
    const expected=words.startsWith('Мама')?listening:
      words.startsWith('She')?{...empty,noQuestions:true}:{...empty,noAdvice:true}
    assert.deepEqual(advance(listening,words),expected,words)
  }
})
test('polite conditional requests remain requests, unlike hypothetical examples',()=>{
  for(const words of [
    'Если можно, просто выслушай меня.',
    'If possible, just listen to me.',
    'Si puedes, solo escúchame.',
  ])assert.deepEqual(advance(empty,words),listening,words)
})
test('topic-specific question avoidance is not made into a global question prohibition',()=>{
  for(const words of [
    'Не задавай вопросов о работе.',
    'No questions about money.',
    'No me hagas preguntas sobre mi familia.',
  ])assert.deepEqual(advance(empty,words),empty,words)
})
test('prohibition wins over a contradictory invitation in the same utterance',()=>{
  for(const words of [
    'Без советов. Дай совет.',
    'No advice. Give me advice.',
    'Sin consejos. Dame un consejo.',
  ])assert.equal(advance(empty,words).noAdvice,true,words)
  for(const words of [
    'Без вопросов. Можешь задавать вопросы.',
    'No questions. You can ask me questions.',
    'Sin preguntas. Hazme una pregunta.',
  ])assert.equal(advance(empty,words).noQuestions,true,words)
})
test('explicitly denying listening does not block a separate affirmative advice request',()=>{
  for(const words of [
    'Я не хочу просто выговориться, теперь дай мне совет.',
    "I don't want to just vent, now give me advice.",
    'No quiero desahogarme, ahora dame un consejo.',
  ])assert.deepEqual(advance(listening,words),{...empty,noQuestions:true},words)
})
test('more repair variants are transient and localized without becoming emotional inference',()=>{
  for(const words of [
    'Ты опять не слышишь меня.','Я имела в виду другое.',
    'You misunderstood my point.',"That's not what I meant.",
    'No me has entendido.','Eso no es lo que quería decir.',
  ]){
    const state=advance(empty,words)
    assert.deepEqual(state,{...empty,repairRequested:true},words)
    assert.deepEqual(advance(state,''),empty)
  }
})
test('legacy direct advice invitations remain supported and do not release the question ban',()=>{
  for(const words of [
    'Можно совет?','Можно мне совет?','Что ты советуешь?','Что вы советуете?',
    'Please advise me.','I want advice.','What do you recommend?',
    'Dame un consejo.','Quiero consejos.','Puedes aconsejarme.',
  ])assert.deepEqual(advance(listening,words),{...empty,noQuestions:true},words)
})
test('legacy no-advice variants do not become a global question ban',()=>{
  for(const words of [
    'Не советуй мне.','Не советуйте мне.','Не давайте мне советов.',
    "Don't advise me.","Don't offer me advice.",'Do not give advice.',
    'No me aconsejes.','No me des consejos.','No quiero consejos.',
  ])assert.deepEqual(advance(empty,words),{...empty,noAdvice:true},words)
})
test('explicit listen forms remain valid after narrowing conversational discourse markers',()=>{
  for(const words of [
    'Выслушай, пожалуйста.','Слушай меня, пожалуйста.','Послушай меня.',
    'Просто слушай.','Просто послушайте.','Послушайте меня, пожалуйста.',
  ])assert.deepEqual(advance(empty,words),listening,words)
})
test('passive requests to be heard select listening, including a polite conditional',()=>{
  for(const words of [
    'Я хотел бы, чтобы меня просто выслушали.',
    'Я хотела бы, чтобы меня просто выслушали.',
    'Мне сейчас нужно, чтобы меня просто послушали.',
  ])assert.deepEqual(advance(empty,words),listening,words)
  for(const words of [
    'Я не хотел бы, чтобы меня просто выслушали.',
    'Сегодня мама сказала: «Я хотела бы, чтобы меня просто выслушали».',
    'Если я скажу, что мне нужно, чтобы меня просто послушали, это будет просьба.',
  ])assert.deepEqual(advance(empty,words),empty,words)
})
test('short Russian question invitations release only the question boundary',()=>{
  for(const words of ['Теперь можно вопросы.','Можно вопросы.','Давайте вопросы.'])
    assert.deepEqual(advance(listening,words),{...empty,noAdvice:true},words)
  for(const words of ['Теперь не можно вопросы.','Не давайте вопросы.','Он сказал: «Теперь можно вопросы».'])
    assert.deepEqual(advance(listening,words),listening,words)
})
test('current request helpers share quotation scope and do not return transcript data',()=>{
  for(const words of ['Можно совет?','Give me some advice.','Dame un consejo.'])
    assert.equal(currentCoachAdviceRequest(words),true,words)
  for(const words of ['Не советуйте мне.','No advice. Give me advice.','Mi madre dijo: «Dame un consejo».'])
    assert.equal(currentCoachAdviceRequest(words),false,words)
  for(const words of ['Вы меня не поняли.','You misunderstood me.','No me entendiste.']){
    const pattern=/вы меня не поняли|you misunderstood me|no me entendiste/iu
    assert.equal(currentCoachConversationMatch(words,pattern),true)
    assert.equal(currentCoachConversationMatch(words,pattern,{withoutContactRepair:true}),false)
  }
  assert.equal(currentCoachConversationMatch('You misunderstood me. No, I meant my family.',/no, i meant/iu,{withoutContactRepair:true}),true)
  assert.equal(currentCoachConversationMatch('My friend said you misunderstood me.',/you misunderstood/iu),false)
  assert.equal(currentCoachConversationMatch('«Вы меня не поняли».',/вы меня не поняли/iu),false)
})
test('immutable bounded result contains no transcript, unknown fields or authorization',()=>{
  const prior={...listening,evidence:{goal:true},consent:true,secret:'PRIVATE_SENTINEL'}
  const before=JSON.stringify(prior)
  const result=advance(prior,'PRIVATE_SENTINEL')
  assert.equal(JSON.stringify(prior),before)
  assert.deepEqual(result,listening)
  assert.ok(Object.isFrozen(result))
  assert.equal(JSON.stringify(result).includes('PRIVATE_SENTINEL'),false)
  assert.deepEqual(Object.keys(result),['noAdvice','noQuestions','listeningRequested','repairRequested'])
  assert.deepEqual(advance(empty,'x'.repeat(3001)),empty)
  assert.deepEqual(advance(listening,null),listening)
  assert.deepEqual(read({turns:[null,{role:'user',content:7},{role:'assistant',text:'Just listen'}]}),empty)
})
