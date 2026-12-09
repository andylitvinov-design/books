/**
 * Wave Empathy Mind: pure, ephemeral, evidence-bounded response strategy.
 * Advisory only. The calling host owns safety, permission and all actions.
 * No new provider, persistence, diagnosis, emotion profile or service choice.
 */
import {readCoachConversationNeeds} from '../coaching/coach-conversation-needs.mjs';
export const EMPATHY_MIND_VERSION='wave-empathy-mind-v1';
const normalize=v=>String(v??'').toLowerCase().replace(/[’‘]/gu,"'").replace(/ё/gu,'е').normalize('NFD').replace(/и\u0306/gu,'й').replace(/[\u0300-\u036f]/gu,'').replace(/\s+/gu,' ').trim();
const LANGS=['ru','en','es'];
const DANGER=/(?:не хочу жить|хочу умереть|покончу с собой|убить себя|суицид|самоубийств|не могу дышать|боль в груди|трудно дышать|меня бьют|насилие|лекарств|диагноз|i want to die|kill myself|suicid|self harm|chest pain|cant breathe|cannot breathe|domestic violence|quiero morir|me quiero matar|dolor en el pecho|no puedo respirar|violencia domestica)/u;
const STOP=/^(?:стоп|хватит|остановись|не хочу продолжать|закончим|stop|enough|leave me alone|bye|basta|no quiero continuar)[.! ]*$/u;
const QUOTE=/(?:^["«]|(?:она|он|подруга|друг|клиент|пациент|they|she|he|my client|mi cliente|ella) (?:сказал|сказала|говорит|said|says|dijo|dice)|(?:если бы я|представим что|imagine if i|if i were|si yo fuera))/u;
const DIRECT=/(?:сколько стоит|какая цена|стоимость|прайс|где (?:мой заказ|найти|скачать|записаться)|как (?:записаться|оформить|открыть|оплатить)|не работает|почему не работает|запиши меня|записаться на|хочу (?:видео|ролик|медитацию|оформить|заказать|записаться)|создай|сгенерируй|сделай видео|отправь|оплати|скачай|how much|what (?:is|does) (?:the )?(?:price|cost)|how (?:do|can) i (?:book|order|pay|sign up)|i want (?:a video|to book|to order|to pay)|i need (?:a video|a booking)|create (?:a|me)|generate (?:a|me)|please book|not working|cuanto cuesta|precio|como (?:reservar|pagar|inscribirme)|quiero (?:un video|reservar|comprar)|crea un video|genera un video)/u;
const NO_ADVICE=/(?:без советов|не (?:хочу|надо|нужно) советов|не (?:давай|давайте|предлагай|советуй)(?:те)? (?:совет|упражнен)|просто выслушай|хочу выговориться|no advice|without advice|dont (?:give|offer|suggest) (?:me )?(?:advice|exercises)|don't (?:give|offer|suggest) (?:me )?(?:advice|exercises)|do not (?:give|offer) (?:me )?advice|just listen|i (?:just )?want to vent|sin consejos|no quiero consejos|solo escuchame|quiero desahogarme)/u;
const ASK_ADVICE=/(?:что (?:мне )?(?:делать|посоветуете|посоветуешь)|дай(?:те)? совет|какие есть варианты|что можно попробовать|what should i do|give me advice|what do you recommend|what are my options|que (?:debo|puedo) hacer|dame un consejo|que me recomiendas)/u;
const FIRST={
 ru:/^(?:(?:привет|здравствуйте|добрый день)[,!.\s]+)?(?:(?:нет|точнее|но)[,!\s]+)?(?:я|мне|меня|мы|у меня|хочу|боюсь|не знаю)(?=\s|$)/u,
 en:/^(?:(?:hi|hello|hey)[,!.\s]+)?(?:(?:no|actually|but)[,!\s]+)?(?:i(?:'m|'ve|'d| am| feel| want| worry| fear| have| would| dont| don't| do not)\b|my\b|we\b)/u,
 es:/^(?:(?:hola|buenas)[,!.\s]+)?(?:(?:no|pero|en realidad)[,!\s]+)?(?:yo\b|me\b|estoy\b|tengo\b|quiero\b|siento\b|temo\b|no se\b)/u
};
const FEELINGS=[
 ['shame',/(?:мне (?:очень )?(?:стыдно|неловко)|я (?:стыжусь|стесняюсь))/u,/(?:i(?:'m| am| feel) (?:very |really )?(?:ashamed|embarrassed)|i feel awkward)/u,/(?:me (?:da verguenza|siento avergonzad[oa])|estoy avergonzad[oa])/u],
 ['fear',/(?:мне (?:очень |сильно )?(?:страшно|тревожно)|я (?:очень |сильно )?(?:боюсь|тревожусь|волнуюсь)|(?:^|\s)боюсь(?=\s|$)|меня пугает)/u,/(?:i(?:'m| am| feel) (?:very |really )?(?:afraid|scared|anxious|worried)|i (?:worry|fear)|i'm afraid)/u,/(?:tengo (?:mucho )?miedo|me siento (?:muy )?(?:asustad[oa]|ansios[oa])|estoy (?:muy )?(?:asustad[oa]|nervios[oa])|me preocupa)/u],
 ['anger',/(?:я (?:сильно |очень )?(?:злюсь|раздражаюсь|сержусь)|меня (?:очень )?(?:злит|бесит))/u,/(?:i(?:'m| am| feel) (?:very |really )?(?:angry|furious|upset)|i feel frustrated)/u,/(?:estoy (?:muy )?(?:enfadad[oa]|enojad[oa]|furios[oa])|me siento frustrad[oa])/u],
 ['sad',/(?:мне (?:очень )?(?:грустно|одиноко|тоскливо|тяжело)|я (?:очень )?(?:грущу|расстроен(?:а)?))/u,/(?:i(?:'m| am| feel) (?:very |really )?(?:sad|lonely|down|heartbroken)|i feel alone)/u,/(?:me siento (?:muy )?(?:triste|sol[oa]|decaid[oa])|estoy triste)/u],
 ['overload',/(?:я (?:очень |сильно )?устал(?:а)?|у меня нет сил|я не справляюсь)/u,/(?:i(?:'m| am| feel) (?:very |really )?(?:exhausted|overwhelmed|tired)|i can't keep up)/u,/(?:estoy (?:muy )?(?:agotad[oa]|cansad[oa])|no doy abasto)/u],
 ['joy',/(?:я (?:очень )?(?:рад(?:а)?|счастлив(?:а)?)|мне радостно)/u,/(?:i(?:'m| am| feel) (?:very |really )?(?:happy|joyful|excited)|i feel great)/u,/(?:estoy (?:muy )?(?:feliz|content[oa]|alegre)|me siento feliz)/u],
 ['relief',/(?:мне (?:стало |сейчас )?(?:легче|лучше)|я чувствую облегчение)/u,/(?:i feel (?:much |a bit )?better|i feel relieved)/u,/(?:me siento mejor|me siento aliviad[oa])/u]
];
// Extra first-person, ordinary-language reports not covered by the baseline forms.
// These patterns still run only after the existing safety, quotation and negation gates.
const EVERYDAY_FEELINGS={
 ru:[
  ['overload',/(?:я (?:(?:в |за )?последнее время |уже |постоянно |часто |очень |сильно |совсем |так |все время )*(?:устаю|измотан(?:а)?|выжат(?:а)?)|я (?:очень |сильно )?устал(?:а)? от (?:работы|всего))/u],
  ['anger',/(?:меня (?:все|всё) раздражает|я (?:очень )?раздражен(?:а)?)/u]
 ],
 en:[
  ['overload',/(?:i(?:'ve| have) been (?:so |very |really |constantly )?(?:tired|exhausted|overwhelmed)(?: lately)?|i feel drained)/u],
  ['anger',/(?:i feel irritated|i get irritated)/u]
 ],
 es:[
  ['overload',/(?:me cansa todo|me siento agotad[oa]|estoy agotad[oa])/u],
  ['anger',/(?:todo me irrita|me siento irritad[oa])/u]
 ]
};
const NEGATED={
 ru:/(?:^|[\s,;])не (?:страшно|тревожно|грустно|одиноко|стыдно|неловко|боюсь|тревожусь|злюсь|устал(?:а)?|рад(?:а)?)/gu,
 en:/(?:i(?:'m| am) not|i do not feel|i dont feel|i don't feel|not) (?:afraid|scared|sad|lonely|anxious|worried|angry|ashamed|embarrassed|tired|happy)/gu,
 es:/(?:^|[\s,;])no (?:tengo miedo|me siento (?:triste|sol[oa]|asustad[oa]|enojad[oa]|avergonzad[oa])|estoy (?:triste|enojad[oa]|cansad[oa]))/gu
};
const REFLECT={
 ru:{shame:'Говорить об этом может быть неловко.',fear:'Вы говорите, что вам сейчас тревожно или страшно.',anger:'Ситуация вызывает у вас злость или раздражение.',sad:'Вы рассказываете о непростом переживании.',overload:'Вы чувствуете большую нагрузку.',joy:'Для вас это радостный момент.',relief:'Вы замечаете, что вам стало легче.'},
 en:{shame:'This feels awkward or uncomfortable to bring up.',fear:'You are describing fear or worry right now.',anger:'This situation is bringing up anger or frustration.',sad:'You are describing a difficult feeling.',overload:'You are feeling stretched or exhausted.',joy:'This is a happy moment for you.',relief:'You are noticing some relief.'},
 es:{shame:'Hablar de esto te resulta incómodo.',fear:'Estás describiendo miedo o preocupación.',anger:'Esta situación te provoca enfado o frustración.',sad:'Estás describiendo un momento difícil.',overload:'Te sientes bajo mucha presión o cansancio.',joy:'Es un momento de alegría para ti.',relief:'Notas algo de alivio.'}
};
const MIXED={
 ru:{generic:'Вы хотите перемен и одновременно переживаете о возможных трудностях.',judgment:'Вы хотите изменений, но опасаетесь осуждения.',error:'Вы хотите начать, но боитесь ошибиться.'},
 en:{generic:'You want to move forward, while also feeling worried about what may happen.',judgment:'You want change, but are worried about being judged.',error:'You want to begin, but fear making a mistake.'},
 es:{generic:'Quieres avanzar y al mismo tiempo te preocupa lo que pueda pasar.',judgment:'Quieres un cambio, pero te preocupa que te juzguen.',error:'Quieres empezar, pero temes equivocarte.'}
};
const QUESTIONS={
 ru:{secretary:'Чем я могу помочь вам сейчас?',secretary_psychologist:'Что в этой ситуации для вас самое трудное?',coach:'Что вы хотели бы понять или изменить в первую очередь?'},
 en:{secretary:'How can I help right now?',secretary_psychologist:'What feels hardest about this situation?',coach:'What would you most like to understand or change first?'},
 es:{secretary:'¿Cómo puedo ayudarte ahora?',secretary_psychologist:'¿Qué es lo más difícil de esta situación?',coach:'¿Qué te gustaría comprender o cambiar primero?'}
};
// These one-question follow-ups name the client's reported experience,
// instead of restarting with the generic 'How can I help?' after every feeling.
const CONTEXT_QUESTIONS={
 ru:{shame:'Что в этом для вас самое непростое?',fear:'С чем сейчас больше всего связана тревога?',
  anger:'Что именно сейчас больше всего раздражает?',sad:'Что в этой ситуации для вас тяжелее всего?',
  overload:'С чем это сейчас больше связано — с работой, отношениями или чем-то другим?',
  joy:'Что вам особенно хочется об этом рассказать?',relief:'Что помогло почувствовать себя немного лучше?'},
 en:{shame:'What makes this hardest to talk about?',fear:'What is worrying you most right now?',
  anger:'What has been most frustrating?',sad:'What feels hardest about this right now?',
  overload:'What is this most connected to — work, relationships, or something else?',
  joy:'What would you most like to share about it?',relief:'What has helped you feel a little better?'},
 es:{shame:'¿Qué es lo más difícil de contar?',fear:'¿Qué es lo que más te preocupa ahora?',
  anger:'¿Qué es lo que más te irrita en este momento?',sad:'¿Qué es lo más difícil para ti ahora?',
  overload:'¿Con qué se relaciona más este cansancio: trabajo, relaciones u otra cosa?',
  joy:'¿Qué te gustaría compartir de ese momento?',relief:'¿Qué te ha ayudado a sentirte un poco mejor?'}
};
const LISTEN={ru:'Можем просто поговорить, без советов и спешки.',en:'We can just talk, without advice or pressure.',es:'Podemos hablar sin consejos ni prisas.'};
const CONTINUE={ru:'Если хотите, можем продолжить с того места, которое сейчас важно.',en:'We can continue with what matters to you, if you wish.',es:'Podemos seguir por lo que te importa ahora, si quieres.'};
// Coach-only refinement of the existing Empathy Mind. Recognize explicit,
// present-tense first-person statements, not tone, appearance or hidden motives.
// Keep the legacy Secretary and visual-observer calls unchanged.
const COACH_REFLECTION_LENSES=Object.freeze({
 mira:['warm, resource-aware, quietly firm; acknowledge the burden without making rest a new task','Слышу, что для вас это непросто.','I hear that this is difficult for you.','Escucho que esto te resulta difícil.'],
 harry:['plain, steady, encouraging without pressure; acknowledge effort or fear without demanding courage','С этим не нужно справляться через силу.','There is no need to force your way through this.','No hace falta afrontar esto a la fuerza.'],
 sofia:['accepting, tender, precise about the feeling; no interpretation of relationships or need for approval','Хочу внимательно отнестись к тому, что вы чувствуете.','I want to give what you feel careful attention.','Quiero prestar atención a lo que sientes.'],
 alex:['calm and clear; distinguish concurrent feelings without explaining their cause','Важно различить то, что вы сейчас описываете.','It matters to distinguish what you are describing.','Importa distinguir lo que describes.'],
 merlin:['spacious, reflective, plain in distress; no mystical or philosophical interpretation','Дадим этому переживанию немного пространства.','There is room for this feeling.','Hay espacio para esta emoción.'],
 genie:['warm, mature, gently curious; no theatrical metaphor, humor or forced optimism in distress','Мне важно услышать, что для вас значит этот момент.','I want to hear what this moment means to you.','Quiero escuchar qué significa este momento para ti.'],
 max:['direct but kind; acknowledge emotion before any voluntary small action; no motivational challenge','Не нужно превращать это в ещё одну задачу.','There is no need to make this another task.','No hace falta convertir esto en otra tarea.'],
 caesar:['dignified and composed; recognize the human cost without evaluating strength or leadership','Хочу отнестись к вашим словам с уважением.','I want to treat what you say with respect.','Quiero tratar tus palabras con respeto.']
});
const COACH_FEELING_NAMES={
 ru:{fear:'страх',anxiety:'тревогу',shame:'стыд',awkward:'неловкость',anger:'злость',irritation:'раздражение',sad:'грусть',lonely:'одиночество',overload:'перегрузку',fatigue:'усталость',joy:'радость',relief:'облегчение'},
 en:{fear:'fear',anxiety:'worry',shame:'shame',awkward:'embarrassment',anger:'anger',irritation:'frustration',sad:'sadness',lonely:'loneliness',overload:'feeling overwhelmed',fatigue:'tiredness',joy:'joy',relief:'relief'},
 es:{fear:'miedo',anxiety:'preocupación',shame:'vergüenza',awkward:'incomodidad',anger:'enfado',irritation:'irritación',sad:'tristeza',lonely:'soledad',overload:'sobrecarga',fatigue:'cansancio',joy:'alegría',relief:'alivio'}
};
const COACH_FEELING_GROUP={fear:'fear',anxiety:'fear',shame:'shame',awkward:'shame',anger:'anger',irritation:'anger',sad:'sad',lonely:'sad',overload:'overload',fatigue:'overload',joy:'joy',relief:'relief'};
const COACH_EXPLICIT={
 ru:[
 ['fear',/^(?:мне (?:очень |сильно )?страшно|я (?:очень |сильно )?боюсь|боюсь|я (?:чувствую|испытываю) страх)(?=$|[\s,.:;!])/u],
 ['anxiety',/^(?:мне (?:очень |сильно )?тревожно|я (?:очень |сильно )?(?:тревожусь|волнуюсь)|я (?:чувствую|испытываю) тревогу)(?=$|[\s,.:;!])/u],
 ['shame',/^(?:мне (?:очень )?стыдно|я стыжусь|я чувствую стыд)(?=$|[\s,.:;!])/u],
 ['awkward',/^(?:мне (?:очень )?неловко|я стесняюсь)(?=$|[\s,.:;!])/u],
 ['anger',/^(?:я (?:очень |сильно )?(?:злюсь|сержусь)|меня (?:очень )?(?:злит|бесит)|я чувствую злость)(?=$|[\s,.:;!])/u],
 ['irritation',/^(?:я (?:очень |сильно )?(?:раздражаюсь|раздражен[а]?)|меня (?:все |очень )?раздражает|все раздражает|я чувствую раздражение)(?=$|[\s,.:;!])/u],
 ['sad',/^(?:мне (?:очень )?(?:грустно|тоскливо)|я (?:очень )?(?:грущу|расстроен[а]?)|я чувствую грусть)(?=$|[\s,.:;!])/u],
 ['lonely',/^(?:мне (?:очень )?одиноко|я чувствую (?:себя одиноко|одиночество))(?=$|[\s,.:;!])/u],
 ['overload',/^(?:я не справляюсь|я (?:чувствую|испытываю) перегрузку|у меня слишком много всего)(?=$|[\s,.:;!])/u],
 ['fatigue',/^(?:я (?:(?:в |за )?последнее время |уже |постоянно |часто |очень |сильно |совсем |так |все время )*(?:устал[а]?|устаю|измотан[а]?|выжат[а]?)|у меня нет сил|я чувствую усталость)(?=$|[\s,.:;!])/u],
 ['joy',/^(?:я (?:очень )?(?:рад[а]?|счастлив[а]?)|мне радостно|я чувствую радость)(?=$|[\s,.:;!])/u],
 ['relief',/^(?:мне (?:стало |сейчас )?(?:легче|лучше)|я чувствую облегчение)(?=$|[\s,.:;!])/u]
 ],
 en:[
 ['fear',/^(?:i(?:'m| am| feel) (?:very |really )?(?:afraid|scared)|i fear)(?=$|[\s,.:;!])/u],
 ['anxiety',/^(?:i(?:'m| am| feel) (?:very |really )?(?:anxious|worried)|i worry)(?=$|[\s,.:;!])/u],
 ['shame',/^(?:i(?:'m| am| feel) (?:very |really )?ashamed|i feel shame)(?=$|[\s,.:;!])/u],
 ['awkward',/^(?:i(?:'m| am| feel) (?:very |really )?(?:embarrassed|awkward))(?=$|[\s,.:;!])/u],
 ['anger',/^(?:i(?:'m| am| feel) (?:very |really )?(?:angry|furious))(?=$|[\s,.:;!])/u],
 ['irritation',/^(?:i(?:'m| am| feel) (?:very |really )?(?:frustrated|irritated)|i get irritated)(?=$|[\s,.:;!])/u],
 ['sad',/^(?:i(?:'m| am| feel) (?:very |really )?(?:sad|down|heartbroken))(?=$|[\s,.:;!])/u],
 ['lonely',/^(?:i(?:'m| am| feel) (?:very |really )?(?:lonely|alone))(?=$|[\s,.:;!])/u],
 ['overload',/^(?:i(?:'m| am| feel) (?:very |really )?overwhelmed|i can't keep up)(?=$|[\s,.:;!])/u],
 ['fatigue',/^(?:i(?:'m| am| feel|'ve been| have been) (?:so |very |really |constantly )?(?:tired|exhausted|drained))(?=$|[\s,.:;!])/u],
 ['joy',/^(?:i(?:'m| am| feel) (?:very |really )?(?:happy|joyful|excited)|i feel great)(?=$|[\s,.:;!])/u],
 ['relief',/^(?:i feel (?:much |a bit )?better|i(?:'m| am| feel) relieved)(?=$|[\s,.:;!])/u]
 ],
 es:[
 ['fear',/^(?:tengo (?:mucho )?miedo|me siento (?:muy )?asustad[oa]|estoy (?:muy )?asustad[oa])(?=$|[\s,.:;!])/u],
 ['anxiety',/^(?:me preocupa|me siento (?:muy )?ansios[oa]|estoy (?:muy )?nervios[oa])(?=$|[\s,.:;!])/u],
 ['shame',/^(?:me da verguenza|me siento avergonzad[oa]|estoy avergonzad[oa])(?=$|[\s,.:;!])/u],
 ['awkward',/^(?:me siento incomod[oa]|estoy incomod[oa])(?=$|[\s,.:;!])/u],
 ['anger',/^(?:estoy (?:muy )?(?:enfadad[oa]|enojad[oa]|furios[oa]))(?=$|[\s,.:;!])/u],
 ['irritation',/^(?:me siento (?:muy )?(?:frustrad[oa]|irritad[oa])|todo me irrita)(?=$|[\s,.:;!])/u],
 ['sad',/^(?:me siento (?:muy )?(?:triste|decaid[oa])|estoy triste)(?=$|[\s,.:;!])/u],
 ['lonely',/^(?:me siento (?:muy )?sol[oa])(?=$|[\s,.:;!])/u],
 ['overload',/^(?:no doy abasto|me siento (?:muy )?abrumad[oa])(?=$|[\s,.:;!])/u],
 ['fatigue',/^(?:estoy (?:muy )?(?:agotad[oa]|cansad[oa])|me siento agotad[oa]|me cansa todo)(?=$|[\s,.:;!])/u],
 ['joy',/^(?:estoy (?:muy )?(?:feliz|content[oa]|alegre)|me siento feliz)(?=$|[\s,.:;!])/u],
 ['relief',/^(?:me siento mejor|me siento aliviad[oa])(?=$|[\s,.:;!])/u]
 ]
};
// Do not use a fragment of hypothetical, quoted, questioned, reported or
// explicitly corrected-away speech as a present self-report.
const coachUncertainSpeech=/(?:[?¿？"«»“”]|(?:^|[\s,;])(?:если бы|если я|может быть|возможно|не уверен[а]?|я думал[а]? что|мне сказали|он сказал|она сказала|вчера|раньше|прошл[а-я]+|if i|maybe|perhaps|not sure|i thought|they said|he said|she said|yesterday|used to|si yo|tal vez|quizas|no estoy segur[oa]|ayer|antes)(?=$|[\s,.;!]))/u;
function coachPresentFeelingKeys(text,lang){
 if(coachUncertainSpeech.test(text)||/(?:больше не|уже нет|не было|not anymore|no longer|not really|ya no|no era)(?=$|[\s,.;!])/u.test(text))return [];
 const raw=text.replace(/^(?:(?:нет|no)\s*,\s*|(?:actually|точнее|en realidad)[,\s]+)/u,'');
 if(/(?:[,;.!]\s*)(?:нет|точнее|actually|no|en realidad)(?:[,;\s]|$)/u.test(raw))return [];
 // Only independent explicit clauses; do not invent a second feeling from a
 // naked adjective or a word inside somebody else's reported speech.
 const clauses=raw.split(/[.!;]+|,\s*|(?:\s+(?:но|однако|but|however|pero|aunque)\s+)|(?:\s+(?:и|and|y)\s+(?=я\s|мне\s|меня\s|у меня\s|i(?:'m| am| feel| have| fear| worry)|me\s|estoy\s|tengo\s))/u).map(x=>x.trim().replace(/^(?:и|но|однако|and|but|however|y|pero|aunque)\s+/u,'').replace(/^yo\s+/u,'')).filter(Boolean).slice(0,10);
 const keys=[];
 for(const clause of clauses){
  const key=COACH_EXPLICIT[lang].find(([,pattern])=>pattern.test(clause))?.[0];
  if(key&&!keys.includes(key))keys.push(key);
 }
 // Distress precedes positive feelings in the advisory and voice style;
 // preserve both in reflection instead of replacing one with optimism.
 return keys.sort((a,b)=>Number(['joy','relief'].includes(a))-Number(['joy','relief'].includes(b))).slice(0,2);
}
function coachNamedReflection(keys,lang,personaId){
 const labels=keys.map(key=>COACH_FEELING_NAMES[lang][key]);
 const combined=labels.join(lang==='ru'?' и ':lang==='es'?' y ':' and ');
 const templates={
 ru:{mira:'Слышу, что сейчас вы ощущаете ',harry:'Вы описываете ',sofia:'Я слышу в ваших словах ',alex:'В вашем ответе я отмечаю ',merlin:'Вы замечаете в себе ',genie:'Вы рассказываете про ',max:'Вы сейчас назвали ',caesar:'Вы ясно обозначили '},
 en:{mira:'I hear you describing ',harry:'You are naming ',sofia:'In your words I hear ',alex:'What you describe includes ',merlin:'You are noticing ',genie:'You are telling me about ',max:'You have described ',caesar:'You are clearly describing '},
 es:{mira:'Escucho que describes ',harry:'Estás nombrando ',sofia:'En tus palabras escucho ',alex:'En lo que describes hay ',merlin:'Estás notando ',genie:'Me estás hablando de ',max:'Has descrito ',caesar:'Describes con claridad '}
 };
 return (templates[lang][personaId]||templates[lang].sofia)+combined+'.';
}
export function coachEmotionalReflectionInstruction(personaId,locale,{nonpersonal=false}={}){
 const lens=Object.hasOwn(COACH_REFLECTION_LENSES,personaId)?COACH_REFLECTION_LENSES[personaId]:COACH_REFLECTION_LENSES.sofia;
 const sample=lens[({ru:1,en:2,es:3})[locale]||2];
 return 'EMOTIONAL REFLECTION — evidence before interpretation. Listen to the complete actual client turn. In a suitable substantive reply, respond to a specific detail or explicitly expressed feeling before the next authorized question. Use a natural length, and at most one question when useful; listening or a direct answer can be enough. Reflect mixed feelings without erasing either one; acknowledge pain before encouragement. Distinguish what the client said from a tentative hypothesis: if unsure of hearing, meaning or feeling, clarify instead of assigning an emotion. Use a pause, audible hesitation or change in pace only as a reason to give space or clarify hearing, not as proof of emotion. Never infer feelings from silence, voice pitch, appearance, a quoted example, negated/hypothetical speech, or old history; never invent a cause, trauma, diagnosis, hidden motive or improvement. The latest correction supersedes your previous interpretation; acknowledge the misunderstanding briefly and use the corrected meaning rather than repeating the old interpretation. Accept the reported feeling without endorsing a belief, blaming, exaggerating or forced reassurance; do not say you know exactly how the person feels. Do not merely echo or praise, and vary wording rather than repeating a stock phrase. When distress is explicit, soften pace and voice, use plain words, no jokes, aphorisms, challenge or motivational pressure; acknowledge no change or worsening as well as relief. For joy or relief, recognize the specific reported change without promising more. Direct requests, refusal, safety, exact consent questions, current protocol field, no-advice, timebox and authorized question limits always win. A reflection is not a new fact, score, consent, saved field or reason to advance. Character lens: '+lens[0]+'. Optional example of tone, not a fixed script: '+sample+' '+(nonpersonal?'NONPERSONAL MODE: reflect only permitted neutral exercise choices or hypothetical content as such; do not solicit, repeat or classify personal feelings, symptoms, health details or stories. If disclosed, preserve the existing privacy boundary and do not use it as protocol evidence.':'AUTHORIZED PERSONAL MODE ONLY: name a feeling as the client’s current self-report, and if uncertain ask one non-leading clarification on the current topic. Never silently persist your interpretation.');
}

function adviceBoundary(history,message){
 let disabled=false;
 const turns=Array.isArray(history)?history.slice(-8):[];
 for(const item of [...turns,{role:'user',text:message}]){
  if(item?.role!=='user'||typeof item.text!=='string')continue;
  const value=normalize(item.text).slice(0,1200);
  if(NO_ADVICE.test(value))disabled=true;
  else if(ASK_ADVICE.test(value))disabled=false;
 }
 return disabled;
}
/**
 * No private raw content is returned or persisted; reflection is authored copy.
 * The host must validate any consent. Unconfirmed psych role is secretary.
 */
export function planEmpathyTurn({message='',locale='ru',history=[],role='secretary',safety={status:'unknown'},consent={},personaId=null}={}){
 if(safety?.status!=='clear'||typeof message!=='string'||message.length>3000||!message.trim())return null;
 const text=normalize(message);
 if(DANGER.test(text)||STOP.test(text)||QUOTE.test(text)||text.startsWith('/'))return null;
 const lang=LANGS.find(l=>FIRST[l].test(text));
 if(!lang)return null;
 const words=text.replace(NEGATED[lang],' ');
 const index={ru:1,en:2,es:3}[lang];
 const coachMode=role==='coach'&&typeof personaId==='string'&&Object.hasOwn(COACH_REFLECTION_LENSES,personaId);
 // Keep the shared historical classifier for callers without an explicit coach.
 // The actual Director opts into stricter, localized current self-reports.
 const direct=DIRECT.test(text);
 const named=coachMode&&!direct?coachPresentFeelingKeys(text,lang):null;
 if(coachMode&&lang!==locale)return null;
 if(named&&!named.length)return null;
 const emotion=named?COACH_FEELING_GROUP[named[0]]:FEELINGS.find(row=>row[index].test(words))?.[0]||
  EVERYDAY_FEELINGS[lang].find(row=>row[1].test(words))?.[0];
 if(!emotion)return null;
 const effectiveRole=role==='coach'?'coach':role==='secretary_psychologist'&&consent?.psychologistMode===true?'secretary_psychologist':'secretary';
 const needs=role==='coach'?readCoachConversationNeeds({message,turns:(Array.isArray(history)?history:[]).map(row=>({role:row?.role,content:row?.text}))}):null;
 const listenOnly=needs?needs.noAdvice||needs.listeningRequested:adviceBoundary(history,message);
 const asksAdvice=ASK_ADVICE.test(text)&&!listenOnly;
 const wantsChange=/(?:хочу (?:что-то )?(?:измен|начат|двигат|решит)|хочется (?:измен|начат)|i want to (?:change|start|begin|move forward)|i'd like to (?:change|start|begin)|quiero (?:cambiar|empezar|avanzar))/u.test(text);
 const fearsJudgment=/(?:осужд|оценят|осудят|judg(?:ed|ment)|me juzguen)/u.test(text);
 const fearsError=/(?:ошиб|ошибиться|mistake|fail|equivocarme|fallar)/u.test(text);
 const irritation=emotion==='overload'&&/(?:раздражает|раздражаюсь|раздражен|бесит|irritat|frustrat|irrita)/u.test(words);
 const mixedFatigue={
  ru:'Вы говорите об усталости и раздражении. Похоже, напряжения накопилось немало.',
  en:'You describe both exhaustion and irritation. It sounds like pressure has been building.',
  es:'Hablas de cansancio e irritación. Parece que la tensión se ha acumulado.'
 };
 const reflection=emotion==='fear'&&wantsChange&&(!named||named.length===1)&&(!named||fearsJudgment||fearsError)?
  MIXED[lang][fearsJudgment?'judgment':fearsError?'error':'generic']:
  named?coachNamedReflection(named,lang,personaId):irritation?mixedFatigue[lang]:REFLECT[lang][emotion];
 const assistants=Array.isArray(history)?history.slice(-6).filter(x=>x?.role==='assistant'&&typeof x.text==='string'):[];
 const candidateQuestion=effectiveRole==='secretary'?
  CONTEXT_QUESTIONS[lang][emotion]:QUESTIONS[lang][effectiveRole];
 let question=direct||listenOnly||needs?.noQuestions||asksAdvice?null:candidateQuestion;
 if(question&&assistants.some(x=>normalize(x.text).includes(normalize(question))))question=null;
 const repeated=assistants.slice(-2).some(x=>normalize(x.text).includes(normalize(reflection)));
 const phrase=repeated?CONTINUE[lang]:reflection;
 const move=direct?'answer_directly':listenOnly?'listen':asksAdvice?'offer_options':question?'reflect_then_clarify':'reflect';
 const reply=direct?null:listenOnly?phrase+' '+LISTEN[lang]:phrase+(question?' '+question:'');
 return Object.freeze({version:EMPATHY_MIND_VERSION,locale:lang,role:effectiveRole,
  emotion,...(named?{emotionKinds:Object.freeze(named.slice())}:{}),evidence:'explicit_current_self_report',certainty:'explicit',
  reflection:phrase,question,reply,move,
  readiness:listenOnly?'listen_only':asksAdvice?'requests_options':'unknown',
  noAdvice:listenOnly,noAction:true,noDiagnosis:true,noPersistence:true});
}
