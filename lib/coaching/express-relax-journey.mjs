// Editorial course arc, not completion, progress, admission or consent evidence.
const stages=[
  {
    "coachId": "mira",
    "label": {
      "en": "Support",
      "ru": "Ощущение опоры",
      "es": "Sensación de apoyo"
    },
    "description": {
      "en": "Receive support from the surface beneath you.",
      "ru": "Почувствуйте поддержку поверхности под собой.",
      "es": "Siente el apoyo de la superficie que te sostiene."
    },
    "direction": "Start the journey with the concrete feeling of being supported. Let attention settle on the chosen surface or neutral object; no search for a perfect sensation. Receiving support is the experience, not a task."
  },
  {
    "coachId": "harry",
    "label": {
      "en": "Body rest",
      "ru": "Расслабление тела",
      "es": "Descanso corporal"
    },
    "description": {
      "en": "Let the body rest without effort.",
      "ru": "Позвольте телу отдохнуть без усилий.",
      "es": "Deja descansar el cuerpo sin esfuerzo."
    },
    "direction": "Move from receiving support to letting unnecessary muscular effort soften. Guide the selected comfortable area first; invite passive rest, never muscle activation or a scan that demands concentration."
  },
  {
    "coachId": "sofia",
    "label": {
      "en": "Emotional ease",
      "ru": "Эмоциональный покой",
      "es": "Calma emocional"
    },
    "description": {
      "en": "Meet yourself with gentleness and acceptance.",
      "ru": "Отнеситесь к себе с мягкостью и принятием.",
      "es": "Trátate con suavidad y aceptación."
    },
    "direction": "Move from bodily rest to emotional ease. Convey warmth through tone and a simple kind phrase; no request to identify, explain or change emotions during practice. Silence is welcome."
  },
  {
    "coachId": "alex",
    "label": {
      "en": "Mental rest",
      "ru": "Отдых разума",
      "es": "Descanso mental"
    },
    "description": {
      "en": "Rest from analysis and decisions.",
      "ru": "Отдохните от анализа и решений.",
      "es": "Descansa del análisis y las decisiones."
    },
    "direction": "Move from emotional ease to giving the mind time off. No planning, decisions, sorting, imagery involving work, or thought-stopping. The chosen neutral type of mental effort can simply be left alone during this interval."
  },
  {
    "coachId": "merlin",
    "label": {
      "en": "Inner silence",
      "ru": "Внутренняя тишина",
      "es": "Silencio interior"
    },
    "description": {
      "en": "Enjoy quiet presence without chasing thoughts.",
      "ru": "Побудьте в спокойном созерцании, не следуя за мыслями.",
      "es": "Permanece en una presencia tranquila sin seguir los pensamientos."
    },
    "direction": "Move from relief from mental demands to gentle, open awareness. Slow, deep, spacious speech; a chosen neutral sound or visual point may support attention. Do not introduce an unexplained concept of pause or ask to name thoughts. Never demand silence inside the mind."
  },
  {
    "coachId": "genie",
    "label": {
      "en": "Sensory oasis",
      "ru": "Оазис наслаждения",
      "es": "Oasis sensorial"
    },
    "description": {
      "en": "Linger with a pleasant or neutral sensory detail.",
      "ru": "Побудьте с приятным или нейтральным ощущением.",
      "es": "Quédate con una sensación agradable o neutra."
    },
    "direction": "Move from quiet presence toward ordinary sensory comfort. Offer one gentle concrete scene or the chosen color, sound or nearby object; make imagery optional, no memory recall, no perfect image, future action or forced enjoyment."
  },
  {
    "coachId": "max",
    "label": {
      "en": "Freedom from effort",
      "ru": "Свобода от усилия",
      "es": "Libertad del esfuerzo"
    },
    "description": {
      "en": "Rest without needing to do, prove or achieve anything.",
      "ru": "Отдохните без необходимости что-либо делать, доказывать или достигать.",
      "es": "Descansa sin tener que hacer, demostrar ni lograr nada."
    },
    "direction": "Close the seven-stage arc with permission to rest for its own sake. Gently integrate available comfort, support and ease without asking the person to recall earlier sessions or claiming they completed them. No motivational challenge or action planning."
  }
]
export const EXPRESS_RELAX_JOURNEY=Object.freeze(stages.map((stage,index)=>Object.freeze({...stage,number:index+1,label:Object.freeze(stage.label),description:Object.freeze(stage.description)})))
export function expressRelaxJourneyStage(coachId){return EXPRESS_RELAX_JOURNEY.find(stage=>stage.coachId===coachId)||null}
export function expressRelaxImmersionInstruction(coachId){
 const stage=expressRelaxJourneyStage(coachId)
 if(!stage)return null
 return 'CONTINUOUS REST JOURNEY: stage '+stage.number+' of 7. '+stage.direction+' Treat every session as independently usable. Never assume previous attendance, progress or sensations. Keep the required dialogue and consent checkpoints brief; after explicit practice consent, use one gentle sensory invitation at a time, unhurried delivery and real quiet space. During the practice ask no analytical questions and request no spoken response. Do not treat silence as consent, an answer or evidence. Adapt to the actual chosen neutral preference. If uncomfortable, let the person return attention to the room or stop. End without demanding an outcome, a decision or a next action.'
}
