import { approvedGeminiVoice } from './gemini-voice-catalog.mjs'
import { PUBLIC_COACH_PERSONA_IDS } from './public-persona-ids.mjs'

export const ARCHIVED_PROFILE_MEDITATION_EDITION = 'profile-meditation-v1'

// Immutable short recordings verified in the existing public coach archive.
// Keep the original title and transcript with each recording.
const recordings = {
  "mira": {
    "en": {
      "version": "profile-meditation-v1-050347bbb5071544cb596aa368502c7d50446f5814c422abf718309f0c794137",
      "title": "Quiet support",
      "body": "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Notice the surface beneath your feet. Let your shoulders soften a little. Choose a sensation that feels neutral or pleasant, and stay with it for a moment. When you are ready, gently return your attention to the room."
    },
    "ru": {
      "version": "profile-meditation-v1-1b965d9dc259b2f86c47808fe1ee9cabb678216a181facbb8e05287d4c97d0f4",
      "title": "Тихая опора",
      "body": "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Заметьте, как стопы опираются на поверхность. Позвольте плечам немного опуститься. Выберите одно ощущение, которое кажется нейтральным или приятным, и побудьте рядом с ним. Когда будете готовы, мягко верните внимание в комнату."
    }
  },
  "max": {
    "en": {
      "version": "profile-meditation-v1-0f253c3d9b6fbbc2d661d400c5c2dc6b71e0a84dc793b11747c5e67a217ea517",
      "title": "Rest without effort",
      "body": "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Let your hands rest freely. Notice which muscles could do a little less work right now. There is nothing to achieve. Give yourself permission to stop. When you are ready, gently return your attention to the room."
    },
    "ru": {
      "version": "profile-meditation-v1-c1bc67346d7450fd62a0e2d57a331ea934eaa00cc629ad480932a8b10954fc28",
      "title": "Отдых без усилий",
      "body": "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Пусть руки лежат свободно. Заметьте, какие мышцы сейчас могут сделать чуть меньше работы. Ничего не нужно достигать. Разрешите себе остановиться. Когда будете готовы, мягко верните внимание в комнату."
    }
  },
  "sofia": {
    "ru": {
      "version": "profile-meditation-v1-2490d8cbe28e78bc749a78048ae75d20911e4bb725764d6dc37a6788d96bbdbc",
      "title": "Мягкость к себе",
      "body": "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Представьте, что рядом с вами человек, который принимает вас без условий. Если этот образ не подходит, просто почувствуйте опору кресла. Скажите себе: сейчас я могу быть собой. Когда будете готовы, мягко верните внимание в комнату."
    },
    "en": {
      "version": "profile-meditation-v1-3a4cc1dc2c36ec7633ad80a3e77a7daf75afde574328e79b3d6a5fe999f6f0b8",
      "title": "Kindness to yourself",
      "body": "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Imagine someone nearby who accepts you without conditions. If that image does not suit you, simply feel the support of your chair. Tell yourself: I can be myself right now. When you are ready, gently return your attention to the room."
    }
  },
  "alex": {
    "en": {
      "version": "profile-meditation-v1-770b8651fdf5c0890d4b9ecd03ce375cd2fd1f60b1361358cb6ed468407f11d9",
      "title": "The art of stillness",
      "body": "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Choose a quiet point in front of you. Do not analyze it. Let your gaze rest and thoughts pass without asking for a solution. For this moment, nothing needs planning. When you are ready, gently return your attention to the room."
    },
    "ru": {
      "version": "profile-meditation-v1-d55260af7387f153c6951fc2b66347d40481906f46e92b5da62ceb021d081980",
      "title": "Искусство покоя",
      "body": "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Выберите спокойную точку перед собой. Не анализируйте её. Позвольте взгляду отдыхать, а мыслям проходить, не требуя решения. На это мгновение ничего не нужно планировать. Когда будете готовы, мягко верните внимание в комнату."
    }
  },
  "merlin": {
    "en": {
      "version": "profile-meditation-v1-88be4e2d06b23c29d71bdc46a48a98b117e5a6dd092ef493470657eaa0918b8c",
      "title": "Forest stillness",
      "body": "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. If it feels pleasant, imagine a quiet forest path. Light falls softly on the ground. There is nowhere you need to go. Stay with this image or simply notice the space around you. When you are ready, gently return your attention to the room."
    },
    "ru": {
      "version": "profile-meditation-v1-b9e79c16723f48caf90c2a93e4db175e8095967dd1d61c75d2a623a73b7823a5",
      "title": "Лесная тишина",
      "body": "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Если вам приятно, представьте спокойную лесную тропу. Свет мягко падает на землю. Вам не нужно никуда идти. Останьтесь в этом образе или просто заметьте пространство вокруг себя. Когда будете готовы, мягко верните внимание в комнату."
    }
  },
  "harry": {
    "ru": {
      "version": "profile-meditation-v1-36d96197d1a8b7e064a0e047b4dcea4ca509bbd4b7457a053fc662a4493dbbd6",
      "title": "Тёплый горизонт",
      "body": "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Позвольте взгляду остановиться на одной детали комнаты. Представьте, что перед вами спокойный горизонт, если этот образ приятен. Ничего не нужно менять. Побудьте в ощущении простора. Когда будете готовы, мягко верните внимание в комнату."
    },
    "en": {
      "version": "profile-meditation-v1-ee5c2fae539478b9ff07e63ef738fce57f3ba6b25434cd277c1fc35f5a5b33b2",
      "title": "A warm horizon",
      "body": "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Let your gaze settle on one detail in the room. Imagine a peaceful horizon if that feels pleasant. Nothing needs changing. Stay with the feeling of spaciousness. When you are ready, gently return your attention to the room."
    }
  },
  "genie": {
    "ru": {
      "version": "profile-meditation-v1-339574f140e04de44f506a82957523e7877e71c1fb5ed3fe74f8714689a00cb7",
      "title": "Вкус настоящего момента",
      "body": "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Заметьте одну маленькую приятную деталь: тепло рук, свет или звук. Не торопитесь искать новую. Позвольте себе немного побыть с тем, что уже есть. Когда будете готовы, мягко верните внимание в комнату."
    },
    "en": {
      "version": "profile-meditation-v1-f1a93e3a3d7619d8f7fac6f9c91076e1374d09453309b90245634e9b0d50a08c",
      "title": "Savoring the present",
      "body": "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Notice one small pleasant detail: warmth in your hands, light, or a sound. Do not rush to find another. Allow yourself to stay with what is already here. When you are ready, gently return your attention to the room."
    }
  },
  "caesar": {
    "ru": {
      "version": "profile-meditation-v1-5a62f7ecd723e63c41d3b61afb5b479c2769b0de0a5ea68ed6810c22a61bc776",
      "title": "Достоинство тишины",
      "body": "Устройтесь удобно. Дышите естественно. Если что-то неприятно, остановитесь или измените положение. Сядьте так, как удобно телу. Почувствуйте устойчивость опоры. На это время отложите необходимость что-либо доказывать. Покой тоже может быть проявлением внутренней силы. Когда будете готовы, мягко верните внимание в комнату."
    },
    "en": {
      "version": "profile-meditation-v1-c7e764c15b5de3bf0bf6602b53d7b586283c3928396f5eb22ac39ae2813e416c",
      "title": "The dignity of silence",
      "body": "Find a comfortable position. Breathe naturally. If anything feels uncomfortable, stop or change position. Sit in a way that feels comfortable. Notice the steadiness of your support. For now, set aside the need to prove anything. Rest can also express inner strength. When you are ready, gently return your attention to the room."
    }
  }
}

export function archivedProfileMeditation(locale, coach) {
  if (!PUBLIC_COACH_PERSONA_IDS.includes(coach) || !['ru', 'en'].includes(locale)
    || !approvedGeminiVoice(coach, locale) || !Object.hasOwn(recordings, coach)) return null

  const { version, title, body } = recordings[coach][locale]
  return {
    id: 'rest-archive-01',
    version,
    title,
    body,
    audioHref: '/api/coaching/profile-meditation/' + locale + '/' + coach
      + '/rest-01?edition=' + ARCHIVED_PROFILE_MEDITATION_EDITION,
  }
}
