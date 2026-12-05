// Rest-first guided sequence: three gentle invitations, with real quiet between them.
// The Free provider receives neutral, nonpersonal cues only. Do not read the entire sequence at once.
const rows={
  "mira": {
    "ru": [
      "Почувствуйте, как поверхность под вами принимает вес тела, настолько, насколько вам комфортно.",
      "Дыхание может оставаться таким, как есть. Вам не нужно всё удерживать.",
      "Побудьте несколько мгновений с этим простым ощущением опоры."
    ],
    "en": [
      "Let the surface beneath you carry your weight, as much as feels comfortable.",
      "Your breathing can stay just as it is. There is nothing to hold up here.",
      "Stay with that ordinary feeling of support for a few quiet moments."
    ],
    "es": [
      "Deja que la superficie bajo tu cuerpo sostenga tu peso cuanto resulte cómodo.",
      "Deja que la respiración siga como está. Aquí no tienes que sostenerlo todo.",
      "Quédate unos instantes con esa sencilla sensación de apoyo."
    ],
    "privateRu": [
      "Почувствуйте, как поверхность под вами принимает вес тела, настолько, насколько вам комфортно.",
      "Дыхание может оставаться таким, как есть. Вам не нужно всё удерживать.",
      "Побудьте несколько мгновений с этим простым ощущением опоры."
    ]
  },
  "harry": {
    "ru": [
      "Пусть выбранная вами часть тела спокойно отдыхает. Не нужно специально напрягать её.",
      "Если удобно, позвольте плечам и лицу немного смягчиться.",
      "Побудьте в этом тихом отдыхе. Ничего не нужно делать через силу."
    ],
    "en": [
      "Let the area you chose rest, without changing or tensing it on purpose.",
      "If it feels comfortable, allow your shoulders and face to soften in their own way.",
      "Let your body enjoy this quiet moment. Nothing needs to be forced."
    ],
    "es": [
      "Deja descansar la zona que elegiste, sin cambiarla ni tensarla a propósito.",
      "Si resulta cómodo, deja que los hombros y el rostro se suavicen a su manera.",
      "Deja que el cuerpo disfrute de este momento tranquilo, sin forzar nada."
    ],
    "privateRu": [
      "Пусть выбранная вами часть тела спокойно отдыхает. Не нужно специально напрягать её.",
      "Если удобно, позвольте плечам и лицу немного смягчиться.",
      "Побудьте в этом тихом отдыхе. Ничего не нужно делать через силу."
    ]
  },
  "sofia": {
    "ru": [
      "В эти мгновения можно быть таким, какой вы есть.",
      "Если вам близки эти слова, пусть они прозвучат мягко: «Я могу быть бережнее к себе».",
      "Побудьте немного в этом тепле. Ни одно чувство не обязано измениться."
    ],
    "en": [
      "For these moments, you can be just as you are.",
      "If the words feel welcome, let them be gentle: I can be kind to myself.",
      "Stay in that gentle company for a little while. No feeling has to change."
    ],
    "es": [
      "Por estos instantes puedes ser tal como eres.",
      "Si te sirven estas palabras, deja que suenen con suavidad: puedo tratarme con cariño.",
      "Quédate un momento con esa amabilidad. No tiene que cambiar ninguna emoción."
    ],
    "privateRu": [
      "В эти мгновения можно быть таким, какой вы есть.",
      "Если вам близки эти слова, пусть они прозвучат мягко: «Я могу быть бережнее к себе».",
      "Побудьте немного в этом тепле. Ни одно чувство не обязано измениться."
    ]
  },
  "alex": {
    "ru": [
      "На эти несколько мгновений можно оставить планы и решения в покое.",
      "Если приходит мысль о деле, пусть она будет. Сейчас можно не следовать за ней.",
      "Пусть ваш разум немного отдохнёт таким, какой он есть."
    ],
    "en": [
      "For this little while, there is nothing you need to plan or decide.",
      "If a thought about a task comes, let it be there; it can wait. No need to follow it.",
      "Give your mind a few quiet moments of rest, just as it is."
    ],
    "es": [
      "Por estos instantes no tienes que planificar ni decidir nada.",
      "Si aparece una idea sobre una tarea, déjala estar; puede esperar. No hace falta seguirla.",
      "Deja que tu mente descanse unos instantes tal como está."
    ],
    "privateRu": [
      "На эти несколько мгновений можно оставить планы и решения в покое.",
      "Если приходит мысль о деле, пусть она будет. Сейчас можно не следовать за ней.",
      "Пусть ваш разум немного отдохнёт таким, какой он есть."
    ]
  },
  "merlin": {
    "ru": [
      "Если удобно, пусть взгляд спокойно остановится на предмете или внимание — на обычном звуке.",
      "Мысли могут приходить и уходить, как облака. Не нужно следовать за ними.",
      "У этого мгновения есть своё пространство. Побудем в нём немного, в тишине."
    ],
    "en": [
      "If comfortable, let your gaze rest on a neutral object, or listen to an ordinary sound.",
      "Thoughts may come and go, like clouds across the sky. You need not follow them.",
      "There is room for this moment, exactly as it is. Let us stay quietly here."
    ],
    "es": [
      "Si te resulta cómodo, deja reposar la mirada en un objeto neutro o escucha un sonido habitual.",
      "Los pensamientos pueden venir e irse, como nubes. No hace falta seguirlos.",
      "Hay espacio para este instante tal como es. Quedémonos aquí un momento en silencio."
    ],
    "privateRu": [
      "Если удобно, пусть взгляд спокойно остановится на предмете или внимание — на обычном звуке.",
      "Мысли могут приходить и уходить, как облака. Не нужно следовать за ними.",
      "У этого мгновения есть своё пространство. Побудем в нём немного, в тишине."
    ]
  },
  "genie": {
    "ru": [
      "Если хочется, представьте мягкий свет тихого сада. Или побудьте с выбранной деталью рядом.",
      "Пусть одного комфортного цвета, звука или ощущения будет достаточно. Не нужна чёткая картинка.",
      "Побудьте в этом маленьком оазисе несколько тихих мгновений."
    ],
    "en": [
      "If you like, imagine soft light in a quiet garden, or stay with the detail you chose nearby.",
      "Let one comfortable color, sound or sensation be enough. The image need not be clear.",
      "Enjoy this little oasis as it is, for a few quiet moments."
    ],
    "es": [
      "Si quieres, imagina la luz suave de un jardín tranquilo, o quédate con el detalle cercano que elegiste.",
      "Deja que baste un color, un sonido o una sensación cómoda. No hace falta una imagen clara.",
      "Quédate unos instantes en este pequeño oasis tal como es."
    ],
    "privateRu": [
      "Если хочется, представьте мягкий свет тихого сада. Или побудьте с выбранной деталью рядом.",
      "Пусть одного комфортного цвета, звука или ощущения будет достаточно. Не нужна чёткая картинка.",
      "Побудьте в этом маленьком оазисе несколько тихих мгновений."
    ]
  },
  "max": {
    "ru": [
      "Если удобно, устройтесь так, как вам хочется. Сейчас можно ничего не делать.",
      "Отдых не нужно заслуживать. Вы можете просто быть здесь.",
      "Пусть той опоры и лёгкости, которые доступны сейчас, будет достаточно. Больше ничего не требуется."
    ],
    "en": [
      "Settle as you like, if that feels comfortable. You need not do anything now.",
      "Rest is not something you have to earn. You can simply be here.",
      "Let the support and ease that are available be enough. Nothing else is required."
    ],
    "es": [
      "Si te resulta cómodo, ponte a gusto. Ahora puedes no hacer nada.",
      "No tienes que ganarte el descanso. Puedes simplemente estar aquí.",
      "Deja que el apoyo y la calma disponibles ahora sean suficientes. No se exige nada más."
    ],
    "privateRu": [
      "Если удобно, устройтесь так, как вам хочется. Сейчас можно ничего не делать.",
      "Отдых не нужно заслуживать. Вы можете просто быть здесь.",
      "Пусть той опоры и лёгкости, которые доступны сейчас, будет достаточно. Больше ничего не требуется."
    ]
  }
}
export function expressRelaxScript(coachId,locale,{nonpersonal=true}={}){if(!Object.hasOwn(rows,coachId)||!['en','ru','es'].includes(locale))return null;const row=rows[coachId];return (locale==='ru'&&!nonpersonal?row.privateRu:row[locale]).slice()}
