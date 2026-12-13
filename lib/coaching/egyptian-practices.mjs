import {templeGuidance,TEMPLE_GUIDANCE_EDITION} from './egyptian-temple-guidance.mjs'
// Owner-approved Egyptian Practices, v1. Original modern adaptations, not literal translations.
export const EGYPTIAN_PRACTICES_EDITION='egyptian-practices-v1'
export const EGYPTIAN_PRACTICE_IDS=Object.freeze(["temple-ra","temple-isis","temple-hathor","temple-osiris","temple-thoth","temple-amun-ra"])
export const EGYPTIAN_PRACTICE_DURATION=Object.freeze([300,420])
const lessons=[
  {
    "id": "temple-ra",
    "sourceLabel": "Book of the Dead 15 — UCL, solar hymns",
    "sourceUrl": "https://www.ucl.ac.uk/museums-static/digitalegypt/literature/religious/bd15.html",
    "texts": {
      "ru": [
        "Ра — Солнечное возрождение",
        "прохладный храм, в котором первые лучи ложатся на колонны",
        "Какое новое начало ты хотел бы сохранить?",
        "Привет тебе, Ра, восходящий над горизонтом. Твоя ладья выходит из ночной тишины. Золотой свет касается воды, песка и камней. Мы встречаем утро, когда вновь становятся видимыми берега реки и дальние поля.",
        "Слава твоему ежедневному пути. Небо принимает ладью, вода возвращает сияние, звёзды уступают место дню. Ты проходишь над землёй без спешки. Мы вспоминаем, что свет возвращается даже после ночи, которая казалась долгой.",
        "Ра, пусть образ восхода останется в нашей памяти. Как открывается горизонт, так открывается место для нового дня. Мы благодарим за тепло, за видимый мир и за возможность начать свой путь ещё раз."
      ],
      "en": [
        "Ra — Solar renewal",
        "a cool temple where the first rays touch the columns",
        "What new beginning would you like to carry with you?",
        "Greetings to you, Ra, rising above the horizon. Your boat emerges from the quiet of night. Golden light touches water, sand and stone. We welcome the morning as the riverbanks and distant fields come into view again.",
        "Praise to your daily journey. The sky receives your boat, water reflects your brightness, and the stars yield to day. You travel above the earth without haste. We remember that light returns even after a long night.",
        "Ra, may the image of sunrise remain in our memory. As the horizon opens, room appears for another day. We give thanks for warmth, for the visible world, and for the possibility of beginning our journey once again."
      ],
      "es": [
        "Ra — Renacimiento solar",
        "un templo fresco donde los primeros rayos iluminan las columnas",
        "¿Qué nuevo comienzo deseas llevar contigo?",
        "Salve, Ra, que surges sobre el horizonte. Tu barca sale del silencio nocturno. La luz dorada toca el agua, la arena y las piedras. Recibimos la mañana cuando vuelven a verse las orillas del río y los campos.",
        "Alabado sea tu viaje cotidiano. El cielo recibe tu barca, el agua refleja tu brillo y las estrellas ceden el lugar al día. Recorres la tierra sin prisa. Recordamos que la luz vuelve incluso después de una larga noche.",
        "Ra, que permanezca en nuestra memoria la imagen del amanecer. Así como se abre el horizonte, aparece espacio para otro día. Agradecemos el calor, el mundo visible y la posibilidad de comenzar nuestro camino una vez más."
      ]
    }
  },
  {
    "id": "temple-isis",
    "sourceLabel": "Philae, Hymn I to Isis-Hathor (Žabkar)",
    "sourceUrl": "https://www.attalus.org/poetry/isis_hymns.html",
    "texts": {
      "ru": [
        "Исида — Крылья богини",
        "островной храм среди вод Нила с изображением раскрытых крыльев",
        "Какое качество Исиды тебе хотелось бы сохранить?",
        "Привет тебе, Исида, почитаемая среди вод. В твоём образе мы узнаём достоинство царицы и заботу матери божественного дитя. Перед тихим святилищем мы представляем раскрытые крылья, под которыми есть место для мягкости и покоя.",
        "Владычица священного острова, в твоём образе соединяются забота и сила. Одна не должна исчезать ради другой. Мы вспоминаем тепло, которое не требует отказа от себя, и достоинство, которому не нужны доказательства перед другими людьми.",
        "Исида, славим красоту твоего образа и свет над водами. Пусть крылья напоминают о бережности к тому, что ещё растёт. Мы покидаем тихий храм, сохраняя уважение к собственной жизни и жизни тех, кто рядом."
      ],
      "en": [
        "Isis — Wings of the goddess",
        "an island temple in the Nile with an image of open wings",
        "What quality of Isis would you like to retain?",
        "Greetings to you, Isis, honoured among the waters. In your image we recognise the dignity of a queen and the care of the divine child's mother. Before the quiet sanctuary we imagine open wings, beneath which there is room for tenderness and rest.",
        "Lady of the sacred island, care and strength meet in your image. One need not disappear for the other. We remember warmth that asks no abandonment of oneself, and dignity that does not need to be demonstrated to others.",
        "Isis, we praise the beauty of your image and the light upon the waters. May your wings recall tenderness towards what is still growing. We leave the quiet temple with respect for our own lives and for the lives of those nearby."
      ],
      "es": [
        "Isis — Alas de la diosa",
        "un templo insular en el Nilo con una imagen de alas abiertas",
        "¿Qué cualidad de Isis deseas conservar?",
        "Salve, Isis, venerada entre las aguas. En tu imagen reconocemos la dignidad de una reina y el cuidado de la madre del niño divino. Ante el santuario tranquilo imaginamos alas abiertas, bajo las cuales hay espacio para la ternura y el descanso.",
        "Señora de la isla sagrada, en tu imagen se unen el cuidado y la fuerza. Uno no tiene que desaparecer por el otro. Recordamos una calidez que no exige abandonarnos y una dignidad que no necesita demostrarse ante los demás.",
        "Isis, alabamos la belleza de tu imagen y la luz sobre las aguas. Que las alas recuerden la ternura hacia lo que todavía crece. Dejamos el templo tranquilo con respeto por nuestra vida y por la vida de quienes nos rodean."
      ]
    }
  },
  {
    "id": "temple-hathor",
    "sourceLabel": "Dendera, Hymn of the Seven Hathors (Cauville)",
    "sourceUrl": "https://www.attalus.org/egypt/hathorhymn.html",
    "texts": {
      "ru": [
        "Хатор — Золотая богиня",
        "золотистый двор Дендеры, лёгкий ветер и далёкий звон систра",
        "Что сегодня показалось тебе красивым?",
        "Привет тебе, Хатор, хозяйка музыки и праздника. В твоём храме мы представляем звон систра, лёгкие шаги танца и мелодию, летящую через открытый двор. Мы приходим, чтобы заметить красоту, которая уже присутствует вокруг нас.",
        "Золотая богиня, славим ритм, в котором каждый шаг находит своё место. Пусть звук поднимается и затихает, словно ветер между колоннами. Твой образ напоминает о живости и радости простых вещей, которым можно позволить возникнуть свободно.",
        "Хатор, оставим в твоём храме место и для песни, и для тишины. В обоих может быть красота. Мы благодарим за возможность слышать и видеть мир в собственном ритме, не сравнивая себя с другими."
      ],
      "en": [
        "Hathor — The golden goddess",
        "the golden courtyard at Dendera, a gentle breeze and a distant sistrum",
        "What seemed beautiful to you today?",
        "Greetings to you, Hathor, lady of music and celebration. In your temple we imagine the sound of the sistrum, light dancing steps and a melody crossing the open courtyard. We come to notice beauty that is already around us.",
        "Golden goddess, we praise the rhythm in which each step finds its place. Let the sound rise and fade like wind between the columns. Your image recalls vitality and the joy of simple things, which may be allowed to arise freely.",
        "Hathor, we leave room in your temple for both song and silence. There may be beauty in each. We give thanks for the chance to hear and see the world at our own pace, without comparing ourselves with anyone else."
      ],
      "es": [
        "Hathor — La diosa dorada",
        "el patio dorado de Dendera, una brisa suave y el sonido lejano del sistro",
        "¿Qué te ha parecido hermoso hoy?",
        "Salve, Hathor, señora de la música y la celebración. En tu templo imaginamos el sonido del sistro, los pasos ligeros de danza y una melodía que cruza el patio abierto. Venimos a notar la belleza que ya nos rodea.",
        "Diosa dorada, alabamos el ritmo donde cada paso encuentra su lugar. Que el sonido crezca y se desvanezca como el viento entre las columnas. Tu imagen evoca vitalidad y la alegría de las cosas sencillas, que pueden surgir libremente.",
        "Hathor, dejamos espacio en tu templo tanto para el canto como para el silencio. Puede haber belleza en ambos. Agradecemos la posibilidad de oír y ver el mundo a nuestro ritmo, sin compararnos con ninguna de las otras personas."
      ]
    }
  },
  {
    "id": "temple-osiris",
    "sourceLabel": "Great Hymn to Osiris, stela of Amenmose (Louvre C 286)",
    "sourceUrl": "https://mini-site.louvre.fr/portesduciel/EN/01expo/notice010202.php",
    "texts": {
      "ru": [
        "Осирис — Возрождение",
        "берег Нила, где из влажной земли появляется зелёный росток",
        "Чему ты хотел бы дать время для роста?",
        "Привет тебе, Осирис, почитаемый под многими именами. Твой образ напоминает о непрерывности жизни и восстановлении порядка. Мы представляем берег реки, где вода касается земли и раскрываются молодые листья там, где недавно был только ил.",
        "Мы вспоминаем Исиду, которая искала и берегла дорогое ей, и рассказ о восстановлении порядка. В этой истории находим образ терпения. Не всё можно вернуть, но иногда возможно дать новое место тому, что осталось с нами.",
        "Осирис, оставим перед твоим образом тишину для завершённого и для того, что ещё может вырасти. Пусть зелёный росток напоминает, что обновлению не обязательно быть быстрым. Мы возвращаемся к дневному свету с уважением к прошлому."
      ],
      "en": [
        "Osiris — Renewal",
        "the bank of the Nile where a green shoot emerges from moist soil",
        "What would you like to give time to grow?",
        "Greetings to you, Osiris, honoured by many names. Your image recalls the continuity of life and the restoration of order. We imagine the riverbank where water touches the soil and young leaves unfold where until recently there was only silt.",
        "We remember Isis searching for and tending what was dear to her, and the story of order being restored. We find an image of patience in this story. Not everything can be recovered, yet we may find a new place for what remains.",
        "Osiris, we leave silence before your image for what has ended and for what may still grow. May the green shoot remind us that renewal need not be swift. We return to daylight with respect for the past."
      ],
      "es": [
        "Osiris — Renovación",
        "la orilla del Nilo donde un brote verde emerge de la tierra húmeda",
        "¿A qué deseas dar tiempo para crecer?",
        "Salve, Osiris, venerado con muchos nombres. Tu imagen recuerda la continuidad de la vida y la restauración del orden. Imaginamos la orilla donde el agua toca la tierra y se abren hojas jóvenes donde hace poco solo había limo.",
        "Recordamos a Isis buscando y cuidando lo que le era querido, y la historia del restablecimiento del orden. Encontramos en ella una imagen de paciencia. No todo puede recuperarse, pero podemos dar un nuevo lugar a lo que permanece.",
        "Osiris, dejamos silencio ante tu imagen para lo que ha terminado y lo que todavía puede crecer. Que el brote verde recuerde que la renovación no tiene que ser rápida. Regresamos a la luz del día con respeto por el pasado."
      ]
    }
  },
  {
    "id": "temple-thoth",
    "sourceLabel": "Haremhab as a Scribe, hymn to Thoth (Met 23.10.1)",
    "sourceUrl": "https://www.metmuseum.org/art/collection/search/544692",
    "texts": {
      "ru": [
        "Тот — Свет мудрости",
        "стол писца, раскрытый папирус и место для одной строки",
        "Какое слово помогает тебе увидеть следующий шаг яснее?",
        "Привет тебе, Тот, покровитель письма и знания. Перед твоим образом писец разворачивает свиток и готовит перо. В тишине между строками мы вспоминаем возможность выслушать, различить и назвать то, что известно, не торопясь с ответом.",
        "Славим образ внимательного писца, который отводит каждому знаку своё место. Слова не должны опережать понимание, а решения опережать наблюдение. Пусть страница остаётся открытой там, где вопрос ещё не разрешён и требуется время для размышления.",
        "Тот, оставим на свитке место для одного простого и ясного слова. Не вся жизнь должна уместиться в эту строку. Достаточно того, что важно сейчас. Возвращаемся с уважением к знанию и свободой пересмотреть своё понимание."
      ],
      "en": [
        "Thoth — Light of wisdom",
        "a scribe's desk, an open papyrus scroll and room for a single line",
        "What word helps you see your next step more clearly?",
        "Greetings to you, Thoth, patron of writing and knowledge. Before your image a scribe unrolls a scroll and prepares a pen. In the quiet between lines we remember the possibility of listening, discerning and naming what is known, without rushing to answer.",
        "We praise the attentive scribe who gives each sign its place. Words need not outrun understanding, nor decisions outrun observation. Let the page remain open where a question is unresolved and where there is still room for reflection.",
        "Thoth, we leave room on the scroll for one simple and clear word. A whole life need not fit within this line. What matters now is enough. We return with respect for knowledge and the freedom to reconsider our understanding."
      ],
      "es": [
        "Thot — Luz de la sabiduría",
        "la mesa de un escriba, un papiro abierto y espacio para una línea",
        "¿Qué palabra te ayuda a ver con claridad tu próximo paso?",
        "Salve, Thot, protector de la escritura y del conocimiento. Ante tu imagen un escriba despliega el papiro y prepara su cálamo. En la quietud entre líneas recordamos la posibilidad de escuchar, distinguir y nombrar lo que sabemos, sin apresurarnos a responder.",
        "Alabamos al escriba atento que da a cada signo su lugar. Las palabras no necesitan adelantarse a la comprensión ni las decisiones a la observación. Que la página permanezca abierta donde hay una pregunta sin resolver y espacio para reflexionar.",
        "Thot, dejamos espacio en el rollo para una palabra sencilla y clara. No toda una vida debe caber en esa línea. Basta lo importante ahora. Regresamos con respeto por el conocimiento y libertad para revisar nuestra manera de comprender."
      ]
    }
  },
  {
    "id": "temple-amun-ra",
    "sourceLabel": "Papyrus Leiden I 350, hymns to Amun (Zandee, 1947)",
    "sourceUrl": "https://www.rmo.nl/wp-content/uploads/2021/11/NR_28_1947_1-158_-_Zandee_De_hymnen_aan_Amon_van_Papyrus_Leiden_I_350-1.pdf",
    "texts": {
      "ru": [
        "Амон-Ра — Сокровенная сила",
        "просторный храм со светлым входом и спокойной тенью в глубине",
        "Что для тебя означает спокойная внутренняя сила?",
        "Привет тебе, Амон, чьё имя древние связывали с сокрытым. В образе Амона и солнечного Ра встречаются тишина и сияние. Мы представляем храм, где свет касается камня, а глубина остаётся в тени, не требуя разгадать все тайны.",
        "Славим образ, который не исчерпывается одним взглядом. Есть время для слова и время для молчания, время для движения и время для ожидания. Сила не обязательно выражается громким голосом или постоянным усилием, чтобы убеждать других.",
        "Амон-Ра, оставим перед твоим образом пространство неизвестному и свету, который уже виден. Пусть тихий храм напоминает о собранности без напряжения и достоинстве без демонстрации. Мы благодарим за этот образ и возвращаемся к дневному свету."
      ],
      "en": [
        "Amun-Ra — Hidden strength",
        "a spacious temple with light near the entrance and quiet shade within",
        "What does quiet inner strength mean to you?",
        "Greetings to you, Amun, whose name the ancients associated with what is hidden. In Amun and the solar Ra, quiet and radiance meet. We imagine a temple where light touches stone and the depths remain shaded, without asking us to solve every mystery.",
        "We praise an image not exhausted by a single glance. There is a time for speaking and a time for silence, a time for moving and a time for waiting. Strength need not mean a loud voice or constant effort to convince others.",
        "Amun-Ra, before your image we leave room for the unknown and the light already visible. May the quiet temple recall composure without strain and dignity without display. We give thanks for this image and return to the light of day."
      ],
      "es": [
        "Amón-Ra — Fuerza oculta",
        "un templo espacioso con luz en la entrada y sombra tranquila al fondo",
        "¿Qué significa para ti la fuerza interior tranquila?",
        "Salve, Amón, cuyo nombre los antiguos asociaban con lo oculto. En Amón y el solar Ra se encuentran la quietud y el resplandor. Imaginamos un templo donde la luz toca la piedra y el fondo permanece en sombra, sin exigir resolver cada misterio.",
        "Alabamos una imagen que no se agota en una mirada. Hay tiempo para hablar y para callar, para moverse y para esperar. La fuerza no tiene que significar una voz alta ni un esfuerzo constante para convencer a otras personas.",
        "Amón-Ra, ante tu imagen dejamos espacio para lo desconocido y para la luz que ya vemos. Que el templo tranquilo recuerde la serenidad sin tensión y la dignidad sin ostentación. Agradecemos esta imagen y regresamos a la luz del día."
      ]
    }
  }
]
const copy={
 ru:{title:'Египетские практики · Мистерии с Клеопатрой',description:'Шесть храмовых практик: настройка, гимн, тишина и возвращение. Цель — 5–7 минут. Пока настройка и завершение доступны в тексте; живое сопровождение ещё не подключено.',notice:'Современное авторское медитативное переложение по мотивам исторического источника, не дословный перевод.',prepare:'Настройка',finish:'Тишина и возвращение',listen:'Слушать гимн',duration:'Гимн · 2–3 мин',source:'Исторический источник',opening:'Я рада нашей встрече. Устройся удобно, почувствуй опору. Дыши естественно. Можно оставить глаза открытыми, не представлять образы или остановиться в любой момент. Не слушай за рулём. Если тебе приятно, представь: ',before:'Побудь здесь минуту или две. Когда будешь готов, послушай гимн или прочти его медленно, оставляя паузы между строфами.',after:'Оставь 30–45 секунд для тишины. Затем почувствуй стопы, оглядись и вернись в своём темпе. Если хочется, ответь себе: '},
 en:{title:'Egyptian Practices · Mysteries with Cleopatra',description:'Six temple practices: attunement, hymn, silence and return. Aim for 5–7 minutes. Attunement and closing are currently text-guided; live guidance is not connected yet.',notice:'Original modern meditative adaptation inspired by the historical source; not a literal translation.',prepare:'Attunement',finish:'Silence and return',listen:'Listen to the hymn',duration:'Hymn · 2–3 min',source:'Historical source',opening:'I am glad we meet today. Sit comfortably and feel your support. Breathe naturally. Keep your eyes open, skip imagery or stop whenever you wish. Do not listen while driving. If you like, imagine ',before:'Stay here for a minute or two. When ready, listen to the hymn or read it slowly, allowing pauses between stanzas.',after:'Allow 30–45 seconds of quiet. Then feel your feet, look around and return at your own pace. If you wish, reflect: '},
 es:{title:'Prácticas egipcias · Misterios con Cleopatra',description:'Seis prácticas de templo: preparación, himno, silencio y regreso. Duración orientativa: 5–7 minutos. La preparación y el cierre están en texto; la guía en directo aún no está conectada.',notice:'Adaptación meditativa moderna y original inspirada en la fuente histórica; no es una traducción literal.',prepare:'Preparación',finish:'Silencio y regreso',listen:'Escuchar el himno',duration:'Himno · 2–3 min',source:'Fuente histórica',opening:'Me alegra nuestro encuentro. Acomódate y siente tu apoyo. Respira con naturalidad. Puedes dejar los ojos abiertos, omitir las imágenes o detenerte cuando quieras. No escuches mientras conduces. Si te apetece, imagina ',before:'Quédate aquí uno o dos minutos. Cuando quieras, escucha el himno o léelo lentamente, con pausas entre las estrofas.',after:'Deja 30–45 segundos de silencio. Después siente tus pies, mira a tu alrededor y vuelve a tu ritmo. Si quieres, reflexiona: '}
}
export function egyptianPractice(locale,coach,id){
 if(coach!=='cleopatra'||!Object.hasOwn(copy,locale))return null
 const lesson=lessons.find(x=>x.id===id)
 if(!lesson)return null
 const [title,,,...segments]=lesson.texts[locale]
 const c=copy[locale],g=templeGuidance(id,locale)
 if(!g)return null
 // A compact readable introduction in the existing profile; the complete
 // authored cues remain in the same source module for the live Director.
 const prelude=[g.greeting[0],g.greeting.at(-1),g.attunement[1],g.attunement[2],g.consent[0],c.before].join(' ')
 const closing=[...g.quiet,...g.closing].join(' ')
 return {id,title,segments,temple:{courseTitle:c.title,description:c.description,notice:c.notice,prepare:c.prepare,finish:c.finish,listen:c.listen,duration:c.duration,source:c.source,sourceLabel:g.source.label,sourceUrl:g.source.url,prelude,closing,edition:EGYPTIAN_PRACTICES_EDITION,guidanceEdition:TEMPLE_GUIDANCE_EDITION}}
}
export function egyptianPractices(locale,coach){return EGYPTIAN_PRACTICE_IDS.map(id=>egyptianPractice(locale,coach,id)).filter(Boolean)}
