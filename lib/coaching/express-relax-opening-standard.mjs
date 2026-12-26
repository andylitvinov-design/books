import {guidedImmersionPractice} from './express-relax-guided-immersion.mjs';
import {bodyRelaxInitialQuestion} from './express-body-relax-assessment.mjs';
// Owner-approved 2026-12-12: one common five-stage opening. Candidate only.
// Verified evidence must come from the existing Director and private UI, not raw ASR,
// model output, old notes or caller assertions. Never store or forward private scores here.
function createExpressOpeningContract(){
 const phases=Object.freeze(['current_state','method_resonance','practice_permission','practice_focus','baseline_tension']);
 const locales=['ru','en','es'];
 const focus={
  mira:['Где вам сейчас легче всего почувствовать опору и уют?','Where is it easiest to feel supported and at ease right now?','¿Dónde te resulta más fácil sentir apoyo y comodidad ahora?'],
  max:['Какая область тела сейчас ощущается наиболее напряжённой?','Which area of your body feels most tense right now?','¿Qué zona del cuerpo se siente más tensa ahora?'],
  harry:['Где вам сейчас проще всего устроиться так, чтобы не нужно было стараться?','Where can you settle most easily without having to make an effort?','¿Dónde puedes acomodarte con más facilidad sin tener que esforzarte?'],
  genie:['Какая приятная или просто нейтральная деталь настоящего момента сейчас доступна вам?','What pleasant or simply neutral detail of this moment is available to you now?','¿Qué detalle agradable o simplemente neutro de este momento tienes disponible ahora?'],
  alex:['Где вам сейчас легче всего спокойно побыть: с ощущением опоры, дыханием или видимым предметом?','Where is it easiest to rest quietly right now: with support, natural breathing or a visible object?','¿Dónde te resulta más fácil descansar ahora: con el apoyo, la respiración natural o un objeto visible?'],
  sofia:['В каком положении вам сейчас легче почувствовать своё место без усилия?','In what position can you most easily feel that you have your own space, without effort?','¿En qué postura te resulta más fácil sentir tu propio espacio sin esfuerzo?'],
  merlin:['С чем вам сейчас спокойнее остаться: с тихим звуком, мягким взглядом или тишиной?','What feels easiest to stay with right now: a quiet sound, a gentle gaze or quiet?','¿Con qué te resulta más tranquilo permanecer ahora: un sonido suave, una mirada relajada o el silencio?'],
  caesar:['Где тело сейчас может немного отдохнуть от необходимости всё удерживать?','Where can your body rest a little from having to hold everything together?','¿Dónde puede descansar un poco tu cuerpo de tener que sostenerlo todo?'],
  cleopatra:['Где сейчас вам удобнее почувствовать пространство, которое принадлежит только вам?','Where can you most comfortably notice your own space right now?','¿Dónde te resulta más cómodo notar tu propio espacio ahora?'],
  carmen:['Что сейчас телу приятнее: небольшое свободное движение или неподвижный отдых?','What feels more welcome to your body now: a small free movement or resting still?','¿Qué le apetece más a tu cuerpo ahora: un pequeño movimiento libre o descansar en quietud?'],
  dion:['Где сейчас в теле вы можете заметить естественную опору без усилия?','Where can you notice natural bodily support without effort right now?','¿Dónde puedes notar un apoyo corporal natural sin esfuerzo ahora?'],
  diana:['Какое ощущение спокойствия или опоры сейчас проще всего заметить?','What sensation of ease or support is easiest to notice right now?','¿Qué sensación de calma o apoyo te resulta más fácil notar ahora?']
 };
 const methods={
  mira:['Я предлагаю искать не идеальное состояние, а то, что уже поддерживает вас.','I look for the support already available, rather than an ideal state.','Busco el apoyo que ya existe, no un estado ideal.'],
  max:['Мой подход — дать отдых выбранным вместе областям тела, без силового напряжения.','My approach is to let the areas we choose together rest, without force.','Mi enfoque consiste en descansar las zonas que elijamos juntos, sin forzar.'],
  harry:['Для меня отдых — возможность на время отказаться от требований и оценок.','For me, rest is a chance to set demands and judgments aside.','Para mí, descansar es dejar por un momento las exigencias y los juicios.'],
  genie:['Я предпочитаю не спешить и оставаться с одной доступной деталью, не требуя удовольствия.','I prefer to linger with one available detail, without demanding pleasure.','Prefiero permanecer con un detalle disponible, sin exigir placer.'],
  alex:['Я предлагаю направляемое созерцание без необходимости анализировать или решать.','I suggest guided contemplation without needing to analyze or solve anything.','Propongo una contemplación guiada sin necesidad de analizar ni resolver nada.'],
  sofia:['Мой метод — спокойное присутствие в собственном пространстве без доказательств и усилий.','My method is quiet presence in your own space, without proving anything.','Mi método es estar tranquilamente en tu propio espacio, sin demostrar nada.'],
  merlin:['Я сопровождаю созерцание: можно оставаться с реальным ощущением или необязательным образом.','I guide contemplation with a real sensation or an optional image.','Guío una contemplación con una sensación real o una imagen opcional.'],
  caesar:['Я предлагаю ненадолго отпустить обязанность всё контролировать, не теряя права выбора.','I suggest setting aside the duty to control everything while keeping your freedom to choose.','Propongo dejar por un momento la obligación de controlar todo, conservando tu libertad de elegir.'],
  cleopatra:['Я сопровождаю спокойное ощущение собственных границ и свободы выбирать.','I guide a calm awareness of your own boundaries and freedom to choose.','Guío una percepción tranquila de tus límites y libertad de elegir.'],
  carmen:['Мой подход — мягкая телесная свобода, где неподвижность так же уместна, как движение.','My approach is gentle bodily freedom, where stillness is as welcome as movement.','Mi enfoque es la libertad corporal suave, donde la quietud es tan válida como el movimiento.'],
  dion:['Я предлагаю мягкое присутствие в теле и опору без принуждения.','I suggest gentle bodily presence and support without pressure.','Propongo una presencia corporal suave y apoyo sin presión.'],
  diana:['Я предлагаю спокойное сопровождение без требования что-либо почувствовать.','I suggest calm guidance without requiring any particular feeling.','Propongo un acompañamiento tranquilo sin exigir una sensación concreta.']
 };
 const common=[
  ['Как вы себя сейчас чувствуете?','How are you feeling right now?','¿Cómo te sientes ahora?'],
  ['Насколько вам близок такой подход?','How does this approach resonate with you?','¿Hasta qué punto te resulta cercano este enfoque?'],
  ['Каков сейчас уровень напряжения в выбранной области или в целом? Можно описать словами, отметить оценку от 0 до 10 на экране или пропустить.','What is your level of tension right now, in the chosen area or overall? You can describe it in broad terms, mark 0 to 10 on screen, or skip.','¿Cuál es tu nivel de tensión ahora, en la zona elegida o en general? Puedes describirlo en términos generales, marcar de 0 a 10 en pantalla u omitirlo.']
 ];
 const nonempty=s=>typeof s==='string'&&s.trim().length>0;
 const immersionReleases=Object.freeze(['express-antistress-20261212-guided-immersion','express-antistress-20261212-attuned-depth']);
 const isImmersion=id=>immersionReleases.includes(id);
 const needsBody=(id,releaseId,locale)=>isImmersion(releaseId)?id==='dion'&&(releaseId==='express-antistress-20261212-attuned-depth'||guidedImmersionPractice(id,locale)?.requiresBodyAssessment===true):id==='max';
 function opening(p,locale){
  const i=locales.indexOf(locale);
  if(i<0||!p||!Object.hasOwn(focus,p.id)||!nonempty(p.perspective)||!nonempty(p.permission))return null;
  if(isImmersion(p.releaseId)){
   const resonance=['Вам близок такой подход?','Does that feel right for you?','¿Te encaja este enfoque?'];
   const baseline=['Отметьте напряжение от нуля до десяти на экране или пропустите.','Rate tension from zero to ten on screen or skip.','Valora la tensión de cero a diez en pantalla o pasa.'];
   if(!nonempty(p.currentStateQuestion)||!nonempty(p.methodExplanation)||!nonempty(p.focusQuestion)||typeof p.practiceExplanation!=='string')return null;
   return Object.freeze([
    Object.freeze({id:phases[0],question:p.currentStateQuestion}),
    Object.freeze({id:phases[1],lead:p.methodExplanation,question:resonance[i]}),
    Object.freeze({id:phases[2],...(p.practiceExplanation?{lead:p.practiceExplanation}:{}),question:p.permission}),
    Object.freeze({id:phases[3],question:needsBody(p.id,p.releaseId,locale)?bodyRelaxInitialQuestion(locale):p.focusQuestion,...(needsBody(p.id,p.releaseId,locale)?{bodyAssessmentRequired:true}:{})}),
    Object.freeze({id:phases[4],question:baseline[i],privateNumeric:true})
   ]);
  }
  return Object.freeze([
   Object.freeze({id:phases[0],question:common[0][i]}),
   Object.freeze({id:phases[1],lead:p.perspective+' '+methods[p.id][i],question:common[1][i]}),
   Object.freeze({id:phases[2],question:p.permission}),
   Object.freeze({id:phases[3],question:p.id==='max'?bodyRelaxInitialQuestion(locale):focus[p.id][i],...(p.id==='max'?{bodyAssessmentRequired:true}:{})}),
   Object.freeze({id:phases[4],question:common[2][i],privateNumeric:true})
  ]);
 }
 const keys=['releaseId','sessionId','attemptId','coachId','locale','revision'];
 const allowed=[['answered','skipped'],['aligned','adapted'],['accepted'],['selected','rest'],['described','rated','skipped']];
 function validScope(s){return !!s&&keys.slice(0,4).every(k=>nonempty(s[k]))&&Object.hasOwn(focus,s.coachId)&&locales.includes(s.locale)&&Number.isSafeInteger(s.revision)&&s.revision>0}
 function ready(s,rows){
  if(!validScope(s)||!Array.isArray(rows)||rows.length!==phases.length)return false;
  return rows.every((r,i)=>r&&r.fieldId===phases[i]&&keys.every(k=>r[k]===s[k])&&r.verified===true&&Number.isSafeInteger(r.sequence)&&r.sequence>0&&(i===0||r.sequence>rows[i-1].sequence)&&allowed[i].includes(r.outcome)&&
   (i===4&&r.outcome==='rated'?r.source==='private-ui'&&r.finalInput===true:r.source==='human'&&r.finalHumanTurn===true||i===4&&r.outcome==='skipped'&&r.source==='private-ui'&&r.finalInput===true)&&
   (i!==2||r.explicitConsent===true)&&
   (i!==3||r.explicitFocus===true)&&
   (i!==3||!needsBody(s.coachId,s.releaseId,s.locale)||r.bodyAssessmentVerified===true));
 }
 return {EXPRESS_OPENING_PHASE_IDS:phases,expressOpeningQuestions:opening,expressOpeningReady:ready};
}
export const {EXPRESS_OPENING_PHASE_IDS,expressOpeningQuestions,expressOpeningReady}=createExpressOpeningContract();
