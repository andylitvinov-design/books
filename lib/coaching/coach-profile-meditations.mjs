// Authored public tracks; never accept visitor text or substitute an unapproved voice.
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {approvedGeminiVoice} from './gemini-voice-catalog.mjs'
export const PROFILE_MEDITATION_EDITION='profile-meditation-v1'
const tracks={
 "mira": [
  [
   "Тихая опора",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Заметьте, как стопы опираются на поверхность. Позвольте плечам немного опуститься. Выберите одно ощущение, которое кажется нейтральным или приятным, и побудьте рядом с ним. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "Quiet support",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Notice the surface beneath your feet. Let your shoulders soften a little. Choose a sensation that feels neutral or pleasant, and stay with it for a moment. When you are ready, gently return your attention to the room."
  ],
  [
   "Apoyo tranquilo",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Nota la superficie bajo tus pies. Deja que los hombros se relajen un poco. Elige una sensación neutra o agradable y permanece con ella un momento. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "max": [
  [
   "Отдых без усилий",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Пусть руки лежат свободно. Заметьте, какие мышцы сейчас могут сделать чуть меньше работы. Ничего не нужно достигать. Разрешите себе остановиться. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "Rest without effort",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Let your hands rest freely. Notice which muscles could do a little less work right now. There is nothing to achieve. Give yourself permission to stop. When you are ready, gently return your attention to the room."
  ],
  [
   "Descanso sin esfuerzo",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Deja descansar las manos. Nota qué músculos pueden hacer un poco menos de esfuerzo ahora. No hay nada que lograr. Date permiso para parar. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "sofia": [
  [
   "Мягкость к себе",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Представьте, что рядом с вами человек, который принимает вас без условий. Если этот образ не подходит, просто почувствуйте опору кресла. Скажите себе: сейчас я могу быть собой. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "Kindness to yourself",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Imagine someone nearby who accepts you without conditions. If that image does not suit you, simply feel the support of your chair. Tell yourself: I can be myself right now. When you are ready, gently return your attention to the room."
  ],
  [
   "Amabilidad contigo",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Imagina a alguien que te acepta sin condiciones. Si esa imagen no te resulta cómoda, siente el apoyo de la silla. Dite: ahora puedo ser yo. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "alex": [
  [
   "Искусство покоя",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Выберите спокойную точку перед собой. Не анализируйте её. Позвольте взгляду отдыхать, а мыслям проходить, не требуя решения. На это мгновение ничего не нужно планировать. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "The art of stillness",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Choose a quiet point in front of you. Do not analyze it. Let your gaze rest and thoughts pass without asking for a solution. For this moment, nothing needs planning. When you are ready, gently return your attention to the room."
  ],
  [
   "El arte de la quietud",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Elige un punto tranquilo frente a ti. No lo analices. Deja descansar la mirada y pasar los pensamientos sin buscar soluciones. En este instante no necesitas planificar nada. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "merlin": [
  [
   "Лесная тишина",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Если вам приятно, представьте спокойную лесную тропу. Свет мягко падает на землю. Вам не нужно никуда идти. Останьтесь в этом образе или просто заметьте пространство вокруг себя. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "Forest stillness",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. If it feels pleasant, imagine a quiet forest path. Light falls softly on the ground. There is nowhere you need to go. Stay with this image or simply notice the space around you. When you are ready, gently return your attention to the room."
  ],
  [
   "Quietud del bosque",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Si te resulta agradable, imagina un sendero tranquilo. La luz cae suavemente sobre la tierra. No tienes que ir a ningún sitio. Permanece con la imagen o nota el espacio a tu alrededor. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "harry": [
  [
   "Тёплый горизонт",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Позвольте взгляду остановиться на одной детали комнаты. Представьте, что перед вами спокойный горизонт, если этот образ приятен. Ничего не нужно менять. Побудьте в ощущении простора. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "A warm horizon",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Let your gaze settle on one detail in the room. Imagine a peaceful horizon if that feels pleasant. Nothing needs changing. Stay with the feeling of spaciousness. When you are ready, gently return your attention to the room."
  ],
  [
   "Un horizonte cálido",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Deja que la mirada repose en un detalle de la habitación. Imagina un horizonte tranquilo si te resulta agradable. No hay nada que cambiar. Permanece con la sensación de amplitud. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "genie": [
  [
   "Вкус настоящего момента",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Заметьте одну маленькую приятную деталь: тепло рук, свет или звук. Не торопитесь искать новую. Позвольте себе немного побыть с тем, что уже есть. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "Savoring the present",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Notice one small pleasant detail: warmth in your hands, light, or a sound. Do not rush to find another. Allow yourself to stay with what is already here. When you are ready, gently return your attention to the room."
  ],
  [
   "Saborear el presente",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Nota un pequeño detalle agradable: el calor de las manos, la luz o un sonido. No te apresures a buscar otro. Permítete permanecer con lo que ya está aquí. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "caesar": [
  [
   "Достоинство тишины",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Сядьте так, как удобно телу. Почувствуйте устойчивость опоры. На это время отложите необходимость что-либо доказывать. Покой тоже может быть проявлением внутренней силы. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "The dignity of silence",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Sit in a way that feels comfortable. Notice the steadiness of your support. For now, set aside the need to prove anything. Rest can also express inner strength. When you are ready, gently return your attention to the room."
  ],
  [
   "La dignidad del silencio",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Siéntate de forma cómoda. Nota la estabilidad del apoyo. Por ahora, deja de lado la necesidad de demostrar algo. El descanso también puede expresar fuerza interior. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "carmen": [
  [
   "Нежное присутствие",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Заметьте мягкость ткани или приятное тепло. Если хочется, положите ладонь на предплечье. Дайте себе немного времени почувствовать заботу без спешки и ожиданий. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "Tender presence",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Notice the softness of fabric or pleasant warmth. If you wish, rest a hand on your forearm. Give yourself a little time to feel care without hurry or expectations. When you are ready, gently return your attention to the room."
  ],
  [
   "Presencia tierna",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Nota la suavidad de la tela o un calor agradable. Si quieres, posa una mano sobre el antebrazo. Date un momento para sentir cuidado sin prisa ni expectativas. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "cleopatra": [
  [
   "Внутреннее пространство",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Почувствуйте, что у вас есть право на своё пространство. Представьте спокойное место, где вам не нужно играть никакую роль. Если образ не подходит, просто посмотрите вокруг и ощутите опору. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "Inner space",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Notice that you have a right to your own space. Imagine a calm place where you need not play any role. If the image does not suit you, simply look around and feel your support. When you are ready, gently return your attention to the room."
  ],
  [
   "Espacio interior",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Reconoce tu derecho a tu propio espacio. Imagina un lugar tranquilo donde no tengas que interpretar ningún papel. Si la imagen no te resulta cómoda, mira alrededor y siente el apoyo. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "dion": [
  [
   "Волна покоя",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Если вам приятен этот образ, представьте мягкое движение воды у берега. Не старайтесь дышать в заданном ритме. Просто замечайте спокойные движения тела, оставаясь в удобном положении. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "A wave of calm",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. If this image feels pleasant, imagine the gentle movement of water by the shore. Do not try to breathe in a particular rhythm. Simply notice the quiet movements of your body while resting comfortably. When you are ready, gently return your attention to the room."
  ],
  [
   "Una ola de calma",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Si te resulta agradable, imagina el suave movimiento del agua en la orilla. No intentes respirar con un ritmo determinado. Nota los movimientos tranquilos de tu cuerpo mientras descansas. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ],
 "diana": [
  [
   "Место среди природы",
   "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Если хочется, представьте открытое природное пространство. Заметьте воображаемый свет, воздух или цвет. Останьтесь там, где вам спокойно, не заставляя себя чувствовать что-то особенное. Когда будете готовы, мягко верните внимание в комнату."
  ],
  [
   "A place in nature",
   "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. If you wish, imagine an open natural space. Notice imaginary light, air, or color. Stay where you feel at ease, without forcing yourself to feel anything special. When you are ready, gently return your attention to the room."
  ],
  [
   "Un lugar en la naturaleza",
   "Adopta una postura cómoda. Respira con naturalidad. Si algo resulta incómodo, detente o cambia de postura. Si quieres, imagina un espacio abierto en la naturaleza. Nota la luz, el aire o el color imaginarios. Quédate donde te sientas a gusto, sin obligarte a sentir nada especial. Cuando estés preparado, vuelve suavemente la atención a la habitación."
  ]
 ]
}
export function profileMeditation(locale,coach,id='rest-01'){
 const index=['ru','en','es'].indexOf(locale)
 if(index<0||!Object.hasOwn(tracks,coach)||id!=='rest-01')return null
 const [title,body]=tracks[coach][index]
 const voiceAvailable=PUBLIC_COACH_PERSONA_IDS.includes(coach)&&['ru','en'].includes(locale)&&!!approvedGeminiVoice(coach,locale)
 return {id,title,body,audioHref:voiceAvailable?'/api/coaching/profile-meditation/'+locale+'/'+coach+'/'+id+'?edition='+PROFILE_MEDITATION_EDITION:null}
}
export function profileMeditations(locale,coach){const track=profileMeditation(locale,coach);return track?[track]:[]}
