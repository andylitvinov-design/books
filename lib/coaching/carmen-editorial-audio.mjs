// Fixed original editorial text. No public persona admission or arbitrary speech input.
export const CARMEN_GREETING_VERSION='v15'
export const CARMEN_GREETING_TEXT=Object.freeze({
  "en": "Hey, I'm Carmen, your AI coach. I care about what makes life truly alive: desire, freedom, beauty, and the courage to be yourself. Let's explore what really matters to you, and what you do simply because it's expected. What would you like to feel more of in your life?",
  "ru": "Привет! Я Кармен, ваш AI-коуч. Мне близко всё, что делает жизнь по-настоящему живой: желания, свобода, красота и смелость быть собой. Давайте разберёмся, что вам действительно важно, а что вы делаете лишь потому, что так принято. Чего вам хочется больше чувствовать в своей жизни?",
  "es": "Hola, soy Carmen, tu coach de IA. Me importa lo que hace que la vida se sienta viva: el deseo, la libertad, la belleza y el valor de ser tú. Exploremos qué te importa de verdad y qué haces solo porque se espera de ti. ¿Qué te gustaría sentir más en tu vida?"
})
export const CARMEN_GREETING_STYLE=Object.freeze({
  "en": "Expressive, warm, self-possessed, vivid; never seductive toward the listener.",
  "ru": "Выразительная, тёплая, уверенная, живая; без соблазнения собеседника.",
  "es": "Expresiva, cálida, segura y viva; sin seducir a la persona."
})
export const CARMEN_VOICE_IDENTITY=Object.freeze({
  "voice": "Despina",
  "register": "warm lower-middle feminine register",
  "delivery": "Young adult, rich warm velvety resonance, confident, subtly textured, lively and expressive, playful but not affected. Natural articulation, clear audible energy, never whisper, shout, flirt with the listener or impersonate romance. Maintain recognizable timbre across the presentation, coaching and reconnect. Adapt the intensity to the listener's situation, not the speaker identity.",
  "coachingWpm": 126,
  "supportiveWpm": 105,
  "coachingPausesSeconds": [
    0.5,
    1.1
  ],
  "supportivePausesSeconds": [
    0.9,
    1.7
  ],
  "ru": "Native natural Russian, Russian word stress, vowel reduction and connected phrase melody. No imported English or Spanish accent. Warm lower-middle resonance, expressive but controlled rise and fall, firm clear endings.",
  "en": "Natural idiomatic English with consistent stress and rhythm. No performed foreign accent. Warm lower-middle resonance, expressive but controlled rise and fall, firm clear endings."
})
export function carmenEditorialPresentation(locale){
 if(locale!=='ru'&&locale!=='en')return null
 return Object.freeze({text:CARMEN_GREETING_TEXT[locale],style:CARMEN_GREETING_STYLE[locale],approvedVoice:'Despina',voice:null})
}
export function isCarmenEditorialGreeting(input){
 const p=carmenEditorialPresentation(input?.locale)
 return Boolean(p&&input?.personaId==='carmen'&&input.provider==='gemini_tts_free'&&input.voiceName===p.approvedVoice&&input.text===p.text&&input.preview!==true)
}
export function carmenVocalDirection(locale,voiceName,mode='coaching'){
 if(!carmenEditorialPresentation(locale)||voiceName!=='Despina')return ''
 const p=CARMEN_VOICE_IDENTITY,support=mode==='therapy'
 return [p.delivery,p[locale],support?'Aim for approximately '+p.supportiveWpm+' words per minute; calm grounded contour, pauses 0.9–1.7 seconds.':'Aim for approximately '+p.coachingWpm+' words per minute, natural expressive pauses 0.5–1.1 seconds.', 'Keep this voice identity through greeting and later dialogue; never read these instructions aloud. Safety, consent, interruption, listening and session scope take priority.'].join(' ')
}
