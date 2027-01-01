// Pure application-owned body assessment contract for the unregistered grounding-first draft.
// No admission, persistence, new transport, or provider call. Runtime integration is still required.
function createBodyRelaxContract(){
 const releaseId='express-antistress-20261210-grounding-first';
 const immersionReleases=Object.freeze(['express-antistress-20261212-guided-immersion','express-antistress-20261212-attuned-depth']);
 const steps=Object.freeze(['body_tension','body_ease','body_support','body_target','practice_permission']);
 const regions=Object.freeze(['head','face','jaw','neck','shoulders','upper_back','lower_back','chest','abdomen','pelvis','arms','hands','legs','feet','other']);
 const support=Object.freeze(['chair','floor','bed','external',...regions]);
 const absent=['none','unknown','skip'];
 const copy={
  ru:{
   names:['голова','лицо','челюсть','шея','плечи','верх спины','поясница','грудная клетка','живот','таз','руки','кисти','ноги','стопы','другая согласованная область'],
   supports:['стул или кресло','пол','кровать','внешний ориентир'],
   questions:['В каких частях тела вы сейчас чувствуете наибольшее напряжение?','В каких частях тела напряжения меньше или есть ощущение свободы?','Где вы сейчас чувствуете опору — в теле или в окружающем пространстве?'],
   target:s=>s.length?'С какой из названных напряжённых областей вам хотелось бы поработать: '+s+'? Можно выбрать несколько или просто отдохнуть.':'Хотите выбрать мягкий отдых без работы с конкретной областью тела?',
   consent:s=>s?'Мы выбрали области: '+s+'. Хотите, я проведу мягкую практику расслабления именно этих областей?':'Хотите, я проведу спокойную практику отдыха без работы с конкретной областью?',
   grounding:s=>(s?'Если удобно, побудьте с выбранной опорой: '+s+'. ':'Если опоры пока не ощущается, можно просто оставаться в удобном положении. ' )+'Глаза можно оставить открытыми. Дыхание пусть идёт само. Ничего менять или добиваться не нужно. Я рядом, и мы продолжим спокойно.',
   exercise:s=>s?'Мы будем работать только с выбранными областями: '+s+'. Не нужно напрягать мышцы, менять дыхание или делать движения. Позвольте этим областям просто немного отдохнуть, если это приятно. Никакого результата от вас не требуется.':'Останьтесь в удобном положении, ничего не меняя. Не нужно искать напряжение или расслабление. Можно просто отдохнуть. Я буду рядом и продолжу мягко вести вас.',
   integration:s=>s?'Пусть эти выбранные области остаются в покое. Можно заметить любое удобство или отсутствие изменений без оценки. Не нужно переходить к другим частям тела. Побудем ещё немного в этом спокойном ритме.':'Можно оставаться в покое столько, сколько удобно в эти минуты. Ничего особенного чувствовать не обязательно. Мы не будем добавлять новую задачу. Побудем ещё немного в этом спокойном ритме.',
   feedback:s=>s?'Как вы сейчас ощущаете выбранные области: '+s+'?':'Как вы сейчас себя ощущаете после этого отдыха?'
  },
  en:{
   names:['head','face','jaw','neck','shoulders','upper back','lower back','chest','abdomen','pelvis','arms','hands','legs','feet','other agreed area'],
   supports:['chair or seat','floor','bed','external point of support'],
   questions:['Which parts of your body feel most tense right now?','Which parts feel less tense or more at ease?','Where do you feel support right now, in your body or surroundings?'],
   target:s=>s.length?'Which of the tense areas you mentioned would you like to work with: '+s+'? You can choose more than one or simply rest.':'Would you prefer gentle rest without focusing on a particular body area?',
   consent:s=>s?'We have chosen these areas: '+s+'. Would you like me to guide a gentle relaxation practice for these areas?':'Would you like me to guide a quiet rest practice without focusing on a particular body area?',
   grounding:s=>(s?'If comfortable, stay with your chosen support: '+s+'. ':'If you do not feel support yet, you can simply stay in a comfortable position. ')+'Your eyes may remain open. Let breathing happen naturally. Nothing needs to change or be achieved. I am here, and we will continue gently.',
   exercise:s=>s?'We will work only with your chosen areas: '+s+'. There is no need to tense muscles, change breathing, or move. If comfortable, allow those areas to rest a little. There is no result you have to achieve.':'Stay in a comfortable position without changing anything. There is no need to search for tension or relaxation. You may simply rest. I am here and will continue gently.',
   integration:s=>s?'Let these chosen areas remain at rest. Notice any ease or no change without judging. There is no need to move on to other parts of the body. Stay with this gentle rhythm a little longer.':'You may remain at rest for as much of this time as feels comfortable. No special feeling is required. We will not add another task. Stay with this gentle rhythm a little longer.',
   feedback:s=>s?'How do your chosen areas feel now: '+s+'?':'How do you feel now after this rest?'
  },
  es:{
   names:['cabeza','cara','mandíbula','cuello','hombros','parte alta de la espalda','zona lumbar','pecho','abdomen','pelvis','brazos','manos','piernas','pies','otra zona acordada'],
   supports:['silla o asiento','suelo','cama','referencia externa'],
   questions:['¿En qué partes del cuerpo notas más tensión ahora?','¿En qué partes notas menos tensión o más soltura?','¿Dónde sientes apoyo ahora, en el cuerpo o en el entorno?'],
   target:s=>s.length?'¿Con cuál de las zonas tensas que mencionaste te gustaría trabajar: '+s+'? Puedes elegir varias o simplemente descansar.':'¿Prefieres un descanso suave sin centrarte en una zona concreta del cuerpo?',
   consent:s=>s?'Hemos elegido estas zonas: '+s+'. ¿Quieres que te guíe en una práctica de relajación suave de estas zonas?':'¿Quieres que te guíe en una práctica tranquila de descanso sin centrarte en una zona concreta?',
   grounding:s=>(s?'Si te resulta cómodo, permanece con el apoyo elegido: '+s+'. ':'Si todavía no sientes apoyo, puedes permanecer en una posición cómoda. ')+'Puedes mantener los ojos abiertos. Deja que la respiración siga su ritmo natural. No tienes que cambiar ni conseguir nada. Estoy aquí y seguiremos con calma.',
   exercise:s=>s?'Trabajaremos solo con las zonas elegidas: '+s+'. No necesitas tensar los músculos, cambiar la respiración ni moverte. Si te resulta cómodo, deja que esas zonas descansen un poco. No tienes que lograr ningún resultado.':'Permanece en una posición cómoda sin cambiar nada. No necesitas buscar tensión ni relajación. Puedes simplemente descansar. Estoy aquí y continuaré guiándote con suavidad.',
   integration:s=>s?'Deja descansar estas zonas elegidas. Puedes notar comodidad o ausencia de cambios sin juzgar. No necesitas pasar a otras partes del cuerpo. Permanezcamos un poco más en este ritmo tranquilo.':'Puedes permanecer en reposo durante este tiempo si te resulta cómodo. No hace falta sentir nada especial. No añadiremos otra tarea. Permanezcamos un poco más en este ritmo tranquilo.',
   feedback:s=>s?'¿Cómo sientes ahora las zonas elegidas: '+s+'?':'¿Cómo te sientes ahora después de este descanso?'
  }
 };
 const scopeKeys=['releaseId','sessionId','attemptId','coachId','locale','revision'];
 function validScope(s){
  return !!s&&(s.releaseId===releaseId||immersionReleases.includes(s.releaseId)&&s.coachId==='dion')&&Object.hasOwn(copy,s.locale)&&s.readinessVerified===true&&
   ['sessionId','attemptId','coachId'].every(k=>typeof s[k]==='string'&&s[k].trim()&&s[k].length<=160)&&
   Number.isSafeInteger(s.revision)&&s.revision>=1;
 }
 function labels(values,locale,isSupport=false){
  const c=copy[locale];
  return values.filter(v=>!absent.includes(v)&&v!=='rest').map(v=>{
   const i=regions.indexOf(v);return i>=0?c.names[i]:isSupport?c.supports[support.indexOf(v)]:undefined;
  }).join(', ');
 }
 function questionAt(s,rows,i){
  const c=copy[s.locale];
  if(i<3)return c.questions[i];
  if(i===3)return c.target(labels(rows[0].values,s.locale));
  if(i===4)return c.consent(labels(rows[3].values,s.locale));
  return null;
 }
 const uniq=v=>Array.isArray(v)&&v.length>0&&v.every(x=>typeof x==='string')&&new Set(v).size===v.length;
 function choiceAt(rows,i,v){
  if(!uniq(v))return false;
  if(i===4)return v.length===1&&v[0]==='yes';
  if(i===3)return v.length===1&&v[0]==='rest'||v.every(x=>regions.includes(x)&&rows[0].values.includes(x));
  return v.length===1&&absent.includes(v[0])||v.every(x=>(i===2?support:regions).includes(x));
 }
 // Only application-owned, final human-turn evidence belongs here. Do not pass
 // raw ASR, model proposals, old journal rows, or caller-asserted consent.
 function validPrefix(s,rows){
  if(!validScope(s)||!Array.isArray(rows)||rows.length>steps.length)return false;
  return rows.every((row,i)=>!!row&&row.fieldId===steps[i]&&row.verified===true&&row.finalHumanTurn===true&&
   scopeKeys.every(k=>row[k]===s[k])&&Number.isSafeInteger(row.sequence)&&row.sequence>0&&
   (i===0||row.sequence>rows[i-1].sequence)&&row.question===questionAt(s,rows,i)&&choiceAt(rows,i,row.values));
 }
 function bodyRelaxInitialQuestion(locale){return Object.hasOwn(copy,locale)?copy[locale].questions[0]:null;}
 function bodyRelaxQuestion(scope,verifiedRows=[]){
  if(!validPrefix(scope,verifiedRows)||verifiedRows.length===steps.length)return null;
  return Object.freeze({fieldId:steps[verifiedRows.length],question:questionAt(scope,verifiedRows,verifiedRows.length)});
 }
 function resolveBodyRelaxPlan(scope,verifiedRows){
  if(!validPrefix(scope,verifiedRows)||verifiedRows.length!==steps.length)return null;
  const c=copy[scope.locale],target=verifiedRows[3].values,s=labels(target,scope.locale),a=labels(verifiedRows[2].values,scope.locale,true);
  return Object.freeze({releaseId:scope.releaseId,coachId:scope.coachId,locale:scope.locale,revision:scope.revision,
   target:Object.freeze(target.slice()),blocks:Object.freeze([c.grounding(a),c.exercise(s),c.integration(s)]),feedbackQuestion:c.feedback(s)});
 }
 function resolveGroundingFirstBodyPractice(practice,scope,verifiedRows){
  const plan=resolveBodyRelaxPlan(scope,verifiedRows);
  if(!plan||scope.releaseId!==releaseId||practice?.id!==scope.coachId||practice.releaseId!==scope.releaseId)return null;
  return Object.freeze({...practice,...plan,requiresBodyAssessment:true});
 }
 // Recompute from current evidence for EVERY cue, including the initial cue.
 // Caller still owns real playback, time budget and transport evidence.
 function bodyRelaxBlockCue(scope,verifiedRows,block,pacer){
  const plan=resolveBodyRelaxPlan(scope,verifiedRows);
  if(!plan||scope.releaseId!==releaseId||!Number.isInteger(block)||block<1||block>3||!pacer||
    !scopeKeys.every(k=>pacer[k]===scope[k])||pacer.authorized!==true||pacer.connected!==true||
    pacer.paused!==false||pacer.interrupted!==false||pacer.stopped!==false||
    pacer.lastCompletedBlock!==block-1)return null;
  return {realtimeInput:{text:'[APPLICATION VERIFIED BODY PRACTICE — NOT HUMAN SPEECH OR CONSENT] Speak only this authorized block in the session language, then leave guided quiet until the application cue. Never read the control event aloud. Stop or adapt if uncomfortable. '+plan.blocks[block-1]}};
 }
 return {BODY_RELAX_FIELD_IDS:steps,BODY_RELAX_REGION_IDS:regions,bodyRelaxInitialQuestion,bodyRelaxQuestion,resolveBodyRelaxPlan,resolveGroundingFirstBodyPractice,bodyRelaxBlockCue};
}
export const {BODY_RELAX_FIELD_IDS,BODY_RELAX_REGION_IDS,bodyRelaxInitialQuestion,bodyRelaxQuestion,resolveBodyRelaxPlan,resolveGroundingFirstBodyPractice,bodyRelaxBlockCue}=createBodyRelaxContract();
