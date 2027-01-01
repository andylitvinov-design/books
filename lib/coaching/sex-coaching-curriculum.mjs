import {EROTIC_FANTASIES_TRACK} from './erotic-fantasies-curriculum.mjs'
// Authorial content only. This is not a registered executable AI release or entitlement.
// Existing adult guided session remains the canonical playable Express entry.
// No provider, persistence, network calls, private answer data or clinical scoring.
export const SEX_COACHING_CURRICULUM_VERSION="hh-sex-coaching-curriculum-v1-20261210"
const freeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const child of Object.values(value))freeze(child);Object.freeze(value)}return value}
export const SEX_COACHING_AXES=freeze([
  {
    "id": "desire",
    "label": {
      "en": "Understanding desire",
      "ru": "Понимание желания",
      "es": "Comprender el deseo"
    }
  },
  {
    "id": "body",
    "label": {
      "en": "Body awareness",
      "ru": "Контакт с телом",
      "es": "Conciencia corporal"
    }
  },
  {
    "id": "confidence",
    "label": {
      "en": "Confidence",
      "ru": "Сексуальная уверенность",
      "es": "Confianza sexual"
    }
  },
  {
    "id": "satisfaction",
    "label": {
      "en": "Satisfaction",
      "ru": "Удовлетворённость",
      "es": "Satisfacción"
    }
  },
  {
    "id": "expression",
    "label": {
      "en": "Expressing desires",
      "ru": "Выражение желаний",
      "es": "Expresar deseos"
    }
  },
  {
    "id": "boundaries",
    "label": {
      "en": "Boundaries and safety",
      "ru": "Границы и безопасность",
      "es": "Límites y seguridad"
    }
  },
  {
    "id": "closeness",
    "label": {
      "en": "Emotional closeness",
      "ru": "Эмоциональная близость",
      "es": "Cercanía emocional"
    }
  },
  {
    "id": "communication",
    "label": {
      "en": "Communication",
      "ru": "Интимная коммуникация",
      "es": "Comunicación íntima"
    }
  }
])
export const SEX_COACHING_PHASES=freeze([
  {
    "id": "S00",
    "label": {
      "en": "Memory and consent",
      "ru": "Память и согласие",
      "es": "Memoria y consentimiento"
    },
    "rule": {
      "en": "Before any private provider call: authenticated owner, adult attestation, scoped consent, same release/run, explicit Start/Continue/Restart. No answers shared across partners/coaches by default.",
      "ru": "До передачи приватных данных провайдеру: проверенный аккаунт, подтверждение 18+, согласие, точный релиз и запуск, явное Начать/Продолжить/Заново. Нет автоматической передачи между партнёрами и коучами.",
      "es": "Antes de enviar datos privados: cuenta verificada, confirmación 18+, consentimiento, versión y ejecución exactas, Inicio/Continuar/Reiniciar explícito. No compartir respuestas entre parejas o coaches por defecto."
    }
  },
  {
    "id": "S01",
    "label": {
      "en": "Contact and choice",
      "ru": "Контакт и выбор",
      "es": "Contacto y elección"
    },
    "rule": {
      "en": "Explain scope and skip/stop rights, check for unsafe circumstances, ask one client-chosen focus question.",
      "ru": "Объяснить границы работы, право пропуска и остановки; проверить небезопасные обстоятельства и задать один вопрос о запросе.",
      "es": "Explica alcance, derecho a omitir y parar; comprueba circunstancias inseguras y pregunta por el enfoque elegido."
    }
  },
  {
    "id": "S02",
    "label": {
      "en": "Baseline",
      "ru": "Исходное состояние",
      "es": "Estado inicial"
    },
    "rule": {
      "en": "Offer optional same-target 0–10 ratings; never infer a missing score or label low desire a disorder.",
      "ru": "Предложить добровольные оценки 0–10 по тому же параметру; не додумывать пропуски и не считать низкое желание расстройством.",
      "es": "Ofrece valoraciones opcionales 0–10 del mismo objetivo; no infieras faltantes ni patologices deseo bajo."
    }
  },
  {
    "id": "S03",
    "label": {
      "en": "Authored dialogue",
      "ru": "Авторский диалог",
      "es": "Diálogo escrito"
    },
    "rule": {
      "en": "Ask the scenario questions one at a time; reflect the answer empathetically, then ask the next relevant question. Clarify ambiguity once, respect skip, never demand details.",
      "ru": "Задавать авторские вопросы по одному; эмпатически отразить ответ, затем перейти к следующему уместному вопросу. Уточнить неоднозначность один раз, уважать пропуск, не требовать подробностей.",
      "es": "Haz las preguntas de una en una; refleja la respuesta con empatía y luego pregunta lo pertinente. Aclara ambigüedad una vez, respeta omisiones, no exijas detalles."
    }
  },
  {
    "id": "S04",
    "label": {
      "en": "Optional practice",
      "ru": "Добровольная практика",
      "es": "Práctica opcional"
    },
    "rule": {
      "en": "Explain the neutral method, ask separate consent, allow external anchor, normal breathing and stopping. No intimate enactment, touch instructions or trauma processing.",
      "ru": "Объяснить нейтральную практику, получить отдельное согласие, предложить внешний ориентир, естественное дыхание и остановку. Без интимного отыгрывания, инструкций прикосновений и проработки травмы.",
      "es": "Explica la práctica neutra, pide consentimiento separado y permite anclaje externo, respiración natural y parar. Sin representación íntima, instrucciones de contacto ni procesamiento de trauma."
    }
  },
  {
    "id": "S05",
    "label": {
      "en": "Integration",
      "ru": "Интеграция",
      "es": "Integración"
    },
    "rule": {
      "en": "Ask for one takeaway only once, one chosen reversible action or pause, and repeat only the same optional ratings. No forced improvement.",
      "ru": "Один раз спросить о главной мысли, выбрать обратимый шаг или паузу, повторить только те же добровольные оценки. Не требовать улучшения.",
      "es": "Pregunta una sola vez por una idea, elige un paso reversible o pausa y repite solo las mismas valoraciones opcionales. No exijas mejoras."
    }
  },
  {
    "id": "S06",
    "label": {
      "en": "Closing and reviewed save",
      "ru": "Завершение и проверенное сохранение",
      "es": "Cierre y guardado revisado"
    },
    "rule": {
      "en": "Confirm ending once; say farewell, show reviewed save form. Store only explicit confirmed permitted fields in existing encrypted owner scope; never log intimate content.",
      "ru": "Один раз подтвердить завершение; попрощаться и показать форму проверенного сохранения. Сохранять только явно подтверждённые разрешённые поля в существующем зашифрованном контуре владельца; не логировать интимные сведения.",
      "es": "Confirma el cierre una vez; despídete y muestra formulario de guardado revisado. Guarda solo campos permitidos y confirmados en el ámbito cifrado existente; nunca registres contenido íntimo."
    }
  }
])
export const SEX_COACHING_TRACKS=freeze([
  {
    "id": "sex_express",
    "title": {
      "en": "Express Sex Coaching",
      "ru": "Экспресс секс-коучинг",
      "es": "Coaching sexual exprés"
    },
    "minutes": 20,
    "mode": "authored_preview_existing_guided_entry",
    "sessions": [
      {
        "id": "sex_express_01",
        "title": {
          "en": "Express Sex Coaching",
          "ru": "Экспресс секс-коучинг",
          "es": "Coaching sexual exprés"
        },
        "focus": {
          "en": "Choose a personal wellness focus without judging desire or relationship status.",
          "ru": "Выбрать личный запрос без оценки нормы желания или семейного статуса.",
          "es": "Elegir un enfoque personal sin juzgar el deseo ni la situación de pareja."
        },
        "questions": [
          {
            "id": "sex_express_01_q1",
            "text": {
              "en": "What would you like to explore today?",
              "ru": "Что вам хотелось бы сегодня исследовать?",
              "es": "¿Qué te gustaría explorar hoy?"
            },
            "optional": true
          },
          {
            "id": "sex_express_01_q2",
            "text": {
              "en": "What feels satisfying in this area already?",
              "ru": "Что в этой сфере уже устраивает вас?",
              "es": "¿Qué te satisface ya en esta área?"
            },
            "optional": true
          },
          {
            "id": "sex_express_01_q3",
            "text": {
              "en": "Which of the eight areas matters most to you, regardless of its score?",
              "ru": "Какая из восьми сфер важнее всего для вас, независимо от оценки?",
              "es": "¿Cuál de las ocho áreas te importa más, independientemente de su puntuación?"
            },
            "optional": true
          },
          {
            "id": "sex_express_01_q4",
            "text": {
              "en": "What helps you feel comfortable, free and respected?",
              "ru": "Что помогает вам чувствовать комфорт, свободу и уважение?",
              "es": "¿Qué te ayuda a sentir comodidad, libertad y respeto?"
            },
            "optional": true
          },
          {
            "id": "sex_express_01_q5",
            "text": {
              "en": "What ordinary circumstances make your chosen change difficult?",
              "ru": "Какие обычные обстоятельства затрудняют желаемое изменение?",
              "es": "¿Qué circunstancias cotidianas dificultan el cambio elegido?"
            },
            "optional": true
          },
          {
            "id": "sex_express_01_q6",
            "text": {
              "en": "What boundary or preference is important to protect?",
              "ru": "Какую границу или предпочтение важно сохранить?",
              "es": "¿Qué límite o preferencia es importante proteger?"
            },
            "optional": true
          },
          {
            "id": "sex_express_01_q7",
            "text": {
              "en": "What would meaningful progress look like in three months?",
              "ru": "Как выглядело бы значимое изменение через три месяца?",
              "es": "¿Cómo sería un avance significativo en tres meses?"
            },
            "optional": true
          },
          {
            "id": "sex_express_01_q8",
            "text": {
              "en": "What small reversible step is within your control?",
              "ru": "Какой небольшой обратимый шаг зависит от вас?",
              "es": "¿Qué pequeño paso reversible depende de ti?"
            },
            "optional": true
          },
          {
            "id": "sex_express_01_q9",
            "text": {
              "en": "What support would make the step easier, or would you prefer to pause?",
              "ru": "Какая поддержка облегчила бы этот шаг, или вам лучше сделать паузу?",
              "es": "¿Qué apoyo facilitaría ese paso, o prefieres hacer una pausa?"
            },
            "optional": true
          },
          {
            "id": "sex_express_01_q10",
            "text": {
              "en": "What one insight would you like to keep from today?",
              "ru": "Какую одну мысль из сегодняшнего разговора вы хотели бы сохранить?",
              "es": "¿Qué idea de hoy te gustaría conservar?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Optionally rate the eight wellness areas 0–10 before and after; choose your own priority, write a non-sensitive next step or a pause.",
          "ru": "По желанию оцените восемь сфер от 0 до 10 до и после, выберите собственный приоритет и сформулируйте нейтральный следующий шаг или паузу.",
          "es": "Valora opcionalmente las ocho áreas del 0 al 10 antes y después; elige tu prioridad y un paso no íntimo o una pausa."
        },
        "outcome": {
          "en": "Client-chosen focus, paired optional ratings and a pressure-free next step.",
          "ru": "Выбранный клиентом запрос, добровольные сопоставимые оценки и шаг без давления.",
          "es": "Enfoque elegido, valoraciones opcionales comparables y un paso sin presión."
        }
      }
    ]
  },
  {
    "id": "sensual_awakening",
    "title": {
      "en": "Sensual Awakening · 14 days",
      "ru": "Sensual Awakening · 14 дней",
      "es": "Sensual Awakening · 14 días"
    },
    "minutes": 10,
    "mode": "self_guided_education",
    "sessions": [
      {
        "id": "sensual_01",
        "title": {
          "en": "My sexuality today",
          "ru": "Моя сексуальность сегодня",
          "es": "Mi sexualidad hoy"
        },
        "focus": {
          "en": "Self-knowledge without comparison.",
          "ru": "Самопознание без сравнения.",
          "es": "Autoconocimiento sin comparación."
        },
        "questions": [
          {
            "id": "sensual_01_q1",
            "text": {
              "en": "What does sexual wellbeing mean to you personally?",
              "ru": "Что лично для вас означает сексуальное благополучие?",
              "es": "¿Qué significa para ti el bienestar sexual?"
            },
            "optional": true
          },
          {
            "id": "sensual_01_q2",
            "text": {
              "en": "Which of the eight areas matters to you now?",
              "ru": "Какая из восьми сфер важна сейчас?",
              "es": "¿Qué área de las ocho te importa ahora?"
            },
            "optional": true
          },
          {
            "id": "sensual_01_q3",
            "text": {
              "en": "What expectation would you prefer to leave outside this course?",
              "ru": "Какое ожидание вы хотите оставить за пределами курса?",
              "es": "¿Qué expectativa prefieres dejar fuera del curso?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Complete the optional baseline wheel; choose one learning intention or simply observe.",
          "ru": "Заполните исходное колесо по желанию; выберите намерение или просто наблюдайте.",
          "es": "Completa la rueda inicial opcional y elige una intención o simplemente observa."
        },
        "outcome": {
          "en": "Personal intention and baseline.",
          "ru": "Личное намерение и исходная оценка.",
          "es": "Intención personal y valoración inicial."
        }
      },
      {
        "id": "sensual_02",
        "title": {
          "en": "Returning to the body",
          "ru": "Возвращение в тело",
          "es": "Volver al cuerpo"
        },
        "focus": {
          "en": "Neutral, voluntary body awareness.",
          "ru": "Нейтральное добровольное внимание к телу.",
          "es": "Conciencia corporal neutra y voluntaria."
        },
        "questions": [
          {
            "id": "sensual_02_q1",
            "text": {
              "en": "When do you feel at ease in your body?",
              "ru": "Когда вы чувствуете себя комфортно в своём теле?",
              "es": "¿Cuándo te sientes a gusto en tu cuerpo?"
            },
            "optional": true
          },
          {
            "id": "sensual_02_q2",
            "text": {
              "en": "What neutral sensation feels accessible today?",
              "ru": "Какое нейтральное ощущение сейчас доступно?",
              "es": "¿Qué sensación neutra te resulta accesible hoy?"
            },
            "optional": true
          },
          {
            "id": "sensual_02_q3",
            "text": {
              "en": "Would an external object be more comfortable to notice?",
              "ru": "Удобнее ли вам наблюдать внешний предмет?",
              "es": "¿Te resulta más cómodo observar un objeto externo?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Notice the chair, floor or a neutral object for 30–60 seconds; breathe normally, stop if uncomfortable.",
          "ru": "Заметьте стул, пол или нейтральный предмет на 30–60 секунд; дышите естественно, остановитесь при дискомфорте.",
          "es": "Observa una silla, el suelo o un objeto neutro 30–60 segundos; respira con naturalidad y detente si hay malestar."
        },
        "outcome": {
          "en": "One accessible grounding cue.",
          "ru": "Один доступный ориентир опоры.",
          "es": "Una señal de apoyo accesible."
        }
      },
      {
        "id": "sensual_03",
        "title": {
          "en": "Five senses",
          "ru": "Пять чувств",
          "es": "Cinco sentidos"
        },
        "focus": {
          "en": "Notice pleasant nonsexual experiences.",
          "ru": "Замечать приятные несексуальные впечатления.",
          "es": "Observar experiencias agradables no sexuales."
        },
        "questions": [
          {
            "id": "sensual_03_q1",
            "text": {
              "en": "Which everyday sound, color or texture do you enjoy?",
              "ru": "Какой повседневный звук, цвет или фактура вам приятны?",
              "es": "¿Qué sonido, color o textura cotidiana disfrutas?"
            },
            "optional": true
          },
          {
            "id": "sensual_03_q2",
            "text": {
              "en": "Which sense is easiest to attend to?",
              "ru": "На какое чувство легче направлять внимание?",
              "es": "¿A qué sentido te resulta más fácil prestar atención?"
            },
            "optional": true
          },
          {
            "id": "sensual_03_q3",
            "text": {
              "en": "What neutral experience could you revisit tomorrow?",
              "ru": "К какому нейтральному впечатлению можно вернуться завтра?",
              "es": "¿Qué experiencia neutra podrías repetir mañana?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Name up to five neutral pleasant impressions, one for each sense; skip any.",
          "ru": "Назовите до пяти приятных нейтральных впечатлений по органам чувств; пропускайте любые.",
          "es": "Nombra hasta cinco impresiones neutras agradables, una por sentido; omite las que quieras."
        },
        "outcome": {
          "en": "A personal sensory resource list.",
          "ru": "Список личных сенсорных ресурсов.",
          "es": "Lista personal de recursos sensoriales."
        }
      },
      {
        "id": "sensual_04",
        "title": {
          "en": "Permission for pleasure",
          "ru": "Разрешение на удовольствие",
          "es": "Permiso para disfrutar"
        },
        "focus": {
          "en": "Enjoyment is not an achievement or obligation.",
          "ru": "Удовольствие не достижение и не обязанность.",
          "es": "El disfrute no es un logro ni una obligación."
        },
        "questions": [
          {
            "id": "sensual_04_q1",
            "text": {
              "en": "What simple thing felt pleasant recently?",
              "ru": "Что простое недавно принесло вам удовольствие?",
              "es": "¿Qué cosa sencilla te resultó agradable últimamente?"
            },
            "optional": true
          },
          {
            "id": "sensual_04_q2",
            "text": {
              "en": "What makes it easier to notice enjoyment without evaluating it?",
              "ru": "Что помогает замечать удовольствие без оценки?",
              "es": "¿Qué facilita notar el disfrute sin juzgarlo?"
            },
            "optional": true
          },
          {
            "id": "sensual_04_q3",
            "text": {
              "en": "What pleasant moment would you make room for?",
              "ru": "Для какого приятного момента хочется найти время?",
              "es": "¿A qué momento agradable darías espacio?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Privately note three pleasant ordinary moments; no intimate details are needed.",
          "ru": "Отметьте для себя три приятных повседневных момента, без интимных подробностей.",
          "es": "Anota en privado tres momentos cotidianos agradables, sin detalles íntimos."
        },
        "outcome": {
          "en": "One enjoyable ordinary activity.",
          "ru": "Одно приятное повседневное действие.",
          "es": "Una actividad cotidiana agradable."
        }
      },
      {
        "id": "sensual_05",
        "title": {
          "en": "My attractiveness",
          "ru": "Моя привлекательность",
          "es": "Mi atractivo personal"
        },
        "focus": {
          "en": "Self-worth beyond appearance and approval.",
          "ru": "Самоценность вне внешности и одобрения.",
          "es": "Valor personal más allá de la apariencia y aprobación."
        },
        "questions": [
          {
            "id": "sensual_05_q1",
            "text": {
              "en": "Which three qualities do you appreciate in yourself?",
              "ru": "Какие три качества вы цените в себе?",
              "es": "¿Qué tres cualidades valoras en ti?"
            },
            "optional": true
          },
          {
            "id": "sensual_05_q2",
            "text": {
              "en": "When do you feel authentic rather than assessed?",
              "ru": "Когда вы чувствуете себя собой, а не объектом оценки?",
              "es": "¿Cuándo te sientes auténtico/a en vez de evaluado/a?"
            },
            "optional": true
          },
          {
            "id": "sensual_05_q3",
            "text": {
              "en": "What would a kinder inner voice say?",
              "ru": "Что сказал бы более доброжелательный внутренний голос?",
              "es": "¿Qué diría una voz interior más amable?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Write a supportive statement about one quality unrelated to appearance.",
          "ru": "Сформулируйте поддерживающую фразу об одном качестве, не связанном с внешностью.",
          "es": "Escribe una frase amable sobre una cualidad que no dependa de la apariencia."
        },
        "outcome": {
          "en": "A self-appreciation statement.",
          "ru": "Фраза самоценности.",
          "es": "Una frase de aprecio personal."
        }
      },
      {
        "id": "sensual_06",
        "title": {
          "en": "Language of desire",
          "ru": "Язык моего желания",
          "es": "Lenguaje de mi deseo"
        },
        "focus": {
          "en": "Preferences can be expressed without demands.",
          "ru": "Предпочтения можно выражать без требований.",
          "es": "Las preferencias pueden expresarse sin exigir."
        },
        "questions": [
          {
            "id": "sensual_06_q1",
            "text": {
              "en": "What kind of closeness or personal space feels important?",
              "ru": "Какая форма близости или личного пространства важна?",
              "es": "¿Qué tipo de cercanía o espacio personal te importa?"
            },
            "optional": true
          },
          {
            "id": "sensual_06_q2",
            "text": {
              "en": "How would you phrase this as a preference rather than a demand?",
              "ru": "Как сказать об этом как о предпочтении, а не требовании?",
              "es": "¿Cómo lo expresarías como preferencia y no exigencia?"
            },
            "optional": true
          },
          {
            "id": "sensual_06_q3",
            "text": {
              "en": "How would you respect a different answer?",
              "ru": "Как вы можете уважить другой ответ?",
              "es": "¿Cómo respetarías una respuesta diferente?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Use a neutral sentence: I would like to talk about what feels comfortable for both of us.",
          "ru": "Сформулируйте нейтральную фразу: мне хотелось бы обсудить, что комфортно нам обоим.",
          "es": "Usa una frase neutra: me gustaría hablar de lo que nos resulta cómodo a ambos."
        },
        "outcome": {
          "en": "A respectful preference statement.",
          "ru": "Уважительное выражение предпочтения.",
          "es": "Una expresión respetuosa de preferencia."
        }
      },
      {
        "id": "sensual_07",
        "title": {
          "en": "Context of desire",
          "ru": "Контекст желания",
          "es": "Contexto del deseo"
        },
        "focus": {
          "en": "Interest varies with context; there is no required amount.",
          "ru": "Интерес меняется с обстоятельствами; нормы количества нет.",
          "es": "El interés varía con el contexto; no hay una cantidad obligatoria."
        },
        "questions": [
          {
            "id": "sensual_07_q1",
            "text": {
              "en": "Which ordinary contexts support your interest or comfort?",
              "ru": "Какие обычные обстоятельства поддерживают интерес или комфорт?",
              "es": "¿Qué contextos cotidianos favorecen tu interés o comodidad?"
            },
            "optional": true
          },
          {
            "id": "sensual_07_q2",
            "text": {
              "en": "Which circumstances reduce it, if any?",
              "ru": "Какие обстоятельства снижают его, если такие есть?",
              "es": "¿Qué circunstancias lo reducen, si las hay?"
            },
            "optional": true
          },
          {
            "id": "sensual_07_q3",
            "text": {
              "en": "What supportive change is in your control?",
              "ru": "Какое поддерживающее изменение зависит от вас?",
              "es": "¿Qué cambio de apoyo depende de ti?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Make two columns: supports me / makes it harder; choose one gentle environmental change or no change.",
          "ru": "Составьте два столбца: поддерживает / затрудняет; выберите одно мягкое изменение или оставьте всё как есть.",
          "es": "Haz dos columnas: me apoya / me dificulta; elige un cambio suave o ninguno."
        },
        "outcome": {
          "en": "A context map, not a diagnosis.",
          "ru": "Карта обстоятельств, не диагноз.",
          "es": "Mapa de contexto, no diagnóstico."
        }
      },
      {
        "id": "sensual_08",
        "title": {
          "en": "Beliefs and choice",
          "ru": "Убеждения и выбор",
          "es": "Creencias y elección"
        },
        "focus": {
          "en": "Distinguish a chosen value from external pressure.",
          "ru": "Различать свою ценность и внешнее давление.",
          "es": "Distinguir un valor propio de la presión externa."
        },
        "questions": [
          {
            "id": "sensual_08_q1",
            "text": {
              "en": "What ordinary expectation about intimacy feels imposed?",
              "ru": "Какое обычное ожидание о близости ощущается навязанным?",
              "es": "¿Qué expectativa cotidiana sobre intimidad sientes impuesta?"
            },
            "optional": true
          },
          {
            "id": "sensual_08_q2",
            "text": {
              "en": "Which personal value would you choose instead?",
              "ru": "Какую личную ценность вы выбрали бы вместо этого?",
              "es": "¿Qué valor personal elegirías en su lugar?"
            },
            "optional": true
          },
          {
            "id": "sensual_08_q3",
            "text": {
              "en": "What permission would respect you and others?",
              "ru": "Какое разрешение уважает вас и других?",
              "es": "¿Qué permiso respetaría tanto a ti como a los demás?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Rewrite one manageable should statement as a voluntary choice; avoid traumatic memories.",
          "ru": "Переформулируйте одно посильное «надо» как добровольный выбор; не углубляйтесь в травматичные воспоминания.",
          "es": "Reformula un deber manejable como una elección voluntaria; evita recuerdos traumáticos."
        },
        "outcome": {
          "en": "A self-chosen value.",
          "ru": "Самостоятельно выбранная ценность.",
          "es": "Un valor elegido por ti."
        }
      },
      {
        "id": "sensual_09",
        "title": {
          "en": "The inner Lover metaphor",
          "ru": "Метафора внутреннего Любовника",
          "es": "Metáfora del Amante interior"
        },
        "focus": {
          "en": "Symbolic qualities, not a sexual personality diagnosis.",
          "ru": "Символические качества, не диагноз сексуального типа.",
          "es": "Cualidades simbólicas, no diagnóstico de tipo sexual."
        },
        "questions": [
          {
            "id": "sensual_09_q1",
            "text": {
              "en": "Which quality interests you: tenderness, playfulness, confidence or freedom?",
              "ru": "Какое качество интересно: нежность, игривость, уверенность или свобода?",
              "es": "¿Qué cualidad te interesa: ternura, juego, confianza o libertad?"
            },
            "optional": true
          },
          {
            "id": "sensual_09_q2",
            "text": {
              "en": "What everyday image could symbolize it?",
              "ru": "Какой повседневный образ мог бы его символизировать?",
              "es": "¿Qué imagen cotidiana podría simbolizarla?"
            },
            "optional": true
          },
          {
            "id": "sensual_09_q3",
            "text": {
              "en": "Where could you express that quality respectfully?",
              "ru": "Где можно уважительно проявить это качество?",
              "es": "¿Dónde podrías expresar esa cualidad con respeto?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Imagine or draw a neutral symbol of the quality, or name it in words.",
          "ru": "Представьте или нарисуйте нейтральный символ качества либо назовите его словами.",
          "es": "Imagina o dibuja un símbolo neutro de la cualidad, o nómbrala con palabras."
        },
        "outcome": {
          "en": "One symbolic resource.",
          "ru": "Один символический ресурс.",
          "es": "Un recurso simbólico."
        }
      },
      {
        "id": "sensual_10",
        "title": {
          "en": "Playfulness and contact",
          "ru": "Игривость и контакт",
          "es": "Juego y contacto"
        },
        "focus": {
          "en": "Invitation without pressure or expectation.",
          "ru": "Приглашение без давления и ожидания.",
          "es": "Invitación sin presión ni expectativas."
        },
        "questions": [
          {
            "id": "sensual_10_q1",
            "text": {
              "en": "What kind of light, friendly contact feels authentic?",
              "ru": "Какой лёгкий дружелюбный контакт вам естественен?",
              "es": "¿Qué contacto ligero y amistoso te resulta auténtico?"
            },
            "optional": true
          },
          {
            "id": "sensual_10_q2",
            "text": {
              "en": "How could you invite a conversation while allowing no?",
              "ru": "Как пригласить к разговору, сохраняя право отказа?",
              "es": "¿Cómo invitarías a hablar dejando espacio para un no?"
            },
            "optional": true
          },
          {
            "id": "sensual_10_q3",
            "text": {
              "en": "How would you respond respectfully to a refusal?",
              "ru": "Как вы уважительно отреагируете на отказ?",
              "es": "¿Cómo responderías respetuosamente a una negativa?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Rehearse a friendly invitation and a calm acceptance of no using a fictional example.",
          "ru": "На вымышленном примере отрепетируйте дружелюбное приглашение и спокойное принятие отказа.",
          "es": "Ensaya una invitación amistosa y la aceptación tranquila de un no en un ejemplo ficticio."
        },
        "outcome": {
          "en": "A no-pressure invitation.",
          "ru": "Приглашение без давления.",
          "es": "Una invitación sin presión."
        }
      },
      {
        "id": "sensual_11",
        "title": {
          "en": "My yes and no",
          "ru": "Мои да и нет",
          "es": "Mis sí y no"
        },
        "focus": {
          "en": "Consent is specific, voluntary and reversible.",
          "ru": "Согласие конкретно, добровольно и обратимо.",
          "es": "El consentimiento es específico, voluntario y revocable."
        },
        "questions": [
          {
            "id": "sensual_11_q1",
            "text": {
              "en": "What boundary is important in an ordinary interaction?",
              "ru": "Какая граница важна в обычном взаимодействии?",
              "es": "¿Qué límite te importa en una interacción cotidiana?"
            },
            "optional": true
          },
          {
            "id": "sensual_11_q2",
            "text": {
              "en": "What words help you ask for time or stop?",
              "ru": "Какие слова помогают попросить время или остановиться?",
              "es": "¿Qué palabras te ayudan a pedir tiempo o detenerte?"
            },
            "optional": true
          },
          {
            "id": "sensual_11_q3",
            "text": {
              "en": "How can you check in without assuming agreement?",
              "ru": "Как уточнить согласие, не предполагая его заранее?",
              "es": "¿Cómo puedes comprobar el consentimiento sin darlo por hecho?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Practice three neutral phrases: yes to this, not now, I need time. No partner participation required.",
          "ru": "Отрепетируйте три нейтральные фразы: на это согласен, не сейчас, мне нужно время. Участие партнёра не нужно.",
          "es": "Ensaya tres frases neutras: a esto sí, ahora no, necesito tiempo. No hace falta una pareja."
        },
        "outcome": {
          "en": "A personal boundary phrase.",
          "ru": "Личная фраза обозначения границы.",
          "es": "Una frase personal de límite."
        }
      },
      {
        "id": "sensual_12",
        "title": {
          "en": "Emotional closeness",
          "ru": "Эмоциональная близость",
          "es": "Cercanía emocional"
        },
        "focus": {
          "en": "Listening and trust without self-sacrifice.",
          "ru": "Слушание и доверие без отказа от себя.",
          "es": "Escucha y confianza sin renunciar a ti."
        },
        "questions": [
          {
            "id": "sensual_12_q1",
            "text": {
              "en": "What helps you feel heard?",
              "ru": "Что помогает вам чувствовать себя услышанным?",
              "es": "¿Qué te ayuda a sentir que te escuchan?"
            },
            "optional": true
          },
          {
            "id": "sensual_12_q2",
            "text": {
              "en": "What would you like to communicate without blame?",
              "ru": "Что хочется сказать без обвинений?",
              "es": "¿Qué te gustaría comunicar sin culpar?"
            },
            "optional": true
          },
          {
            "id": "sensual_12_q3",
            "text": {
              "en": "What question helps you hear another perspective?",
              "ru": "Какой вопрос помогает услышать другую точку зрения?",
              "es": "¿Qué pregunta ayuda a escuchar otra perspectiva?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Rehearse a short I-statement and one open listening question; a fictional conversation is sufficient.",
          "ru": "Отрепетируйте короткое «я-сообщение» и один открытый вопрос; достаточно вымышленного разговора.",
          "es": "Ensaya un mensaje en primera persona y una pregunta abierta; basta una conversación ficticia."
        },
        "outcome": {
          "en": "A listening and expression pair.",
          "ru": "Пара фраз для выражения и слушания.",
          "es": "Un par de frases para expresarte y escuchar."
        }
      },
      {
        "id": "sensual_13",
        "title": {
          "en": "My desired intimate life",
          "ru": "Моя желаемая интимная жизнь",
          "es": "Mi vida íntima deseada"
        },
        "focus": {
          "en": "Define personally meaningful quality of life.",
          "ru": "Определить лично значимое качество жизни.",
          "es": "Definir una calidad de vida significativa para ti."
        },
        "questions": [
          {
            "id": "sensual_13_q1",
            "text": {
              "en": "What quality of closeness or independence would you like more of?",
              "ru": "Какого качества близости или самостоятельности хотелось бы больше?",
              "es": "¿Qué cualidad de cercanía o independencia te gustaría tener más?"
            },
            "optional": true
          },
          {
            "id": "sensual_13_q2",
            "text": {
              "en": "What would a respectful ordinary day look like?",
              "ru": "Как выглядел бы уважительный обычный день?",
              "es": "¿Cómo sería un día cotidiano respetuoso?"
            },
            "optional": true
          },
          {
            "id": "sensual_13_q3",
            "text": {
              "en": "What is one realistic sign of progress?",
              "ru": "Какой один признак изменения был бы реалистичным?",
              "es": "¿Qué señal realista indicaría progreso?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Describe a future ordinary day using values and emotional qualities, not intimate acts.",
          "ru": "Опишите обычный день в будущем через ценности и эмоциональные качества, без интимных действий.",
          "es": "Describe un día futuro mediante valores y cualidades emocionales, no actos íntimos."
        },
        "outcome": {
          "en": "A values-based future statement.",
          "ru": "Видение, основанное на ценностях.",
          "es": "Una visión basada en valores."
        }
      },
      {
        "id": "sensual_14",
        "title": {
          "en": "A new chapter",
          "ru": "Новая глава",
          "es": "Una nueva etapa"
        },
        "focus": {
          "en": "Review without pressure to improve scores.",
          "ru": "Подведение итогов без требования повышения оценок.",
          "es": "Revisión sin obligación de mejorar puntuaciones."
        },
        "questions": [
          {
            "id": "sensual_14_q1",
            "text": {
              "en": "What has become clearer during the program?",
              "ru": "Что стало яснее во время программы?",
              "es": "¿Qué se ha aclarado durante el programa?"
            },
            "optional": true
          },
          {
            "id": "sensual_14_q2",
            "text": {
              "en": "Which changes or unchanged areas do you accept?",
              "ru": "Какие изменения или неизменные сферы вы принимаете?",
              "es": "¿Qué cambios o áreas sin cambios aceptas?"
            },
            "optional": true
          },
          {
            "id": "sensual_14_q3",
            "text": {
              "en": "What step or pause would you choose for the next month?",
              "ru": "Какой шаг или паузу вы выбираете на следующий месяц?",
              "es": "¿Qué paso o pausa eliges para el próximo mes?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Repeat the same optional wellness ratings; compare paired answers only; choose one small action and review date.",
          "ru": "Повторите те же добровольные оценки; сравните только пары ответов; выберите небольшой шаг и дату сверки.",
          "es": "Repite las mismas valoraciones opcionales; compara solo pares de respuestas y elige un paso y fecha de revisión."
        },
        "outcome": {
          "en": "Personal reflection and a flexible next-month plan.",
          "ru": "Личная рефлексия и гибкий план на месяц.",
          "es": "Reflexión personal y plan flexible para el mes."
        }
      }
    ]
  },
  {
    "id": "sex_pro",
    "title": {
      "en": "Pro Sex Coaching · 8 sessions",
      "ru": "Pro Sex Coaching · 8 сессий",
      "es": "Pro Sex Coaching · 8 sesiones"
    },
    "minutes": 35,
    "mode": "authored_ai_plan_not_admitted",
    "sessions": [
      {
        "id": "sex_pro_01",
        "title": {
          "en": "My sexual identity",
          "ru": "Моя сексуальная личность",
          "es": "Mi identidad sexual"
        },
        "focus": {
          "en": "Explore identity, values and individual preferences without labels or assumptions.",
          "ru": "Исследовать индивидуальность, ценности и предпочтения без ярлыков и предположений.",
          "es": "Explorar identidad, valores y preferencias sin etiquetas ni suposiciones."
        },
        "questions": [
          {
            "id": "sex_pro_01_q1",
            "text": {
              "en": "What would you like to understand about yourself?",
              "ru": "Что вы хотели бы лучше понять в себе?",
              "es": "¿Qué te gustaría comprender mejor de ti?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_01_q2",
            "text": {
              "en": "Which values guide your intimate life?",
              "ru": "Какие ценности определяют вашу интимную жизнь?",
              "es": "¿Qué valores orientan tu vida íntima?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_01_q3",
            "text": {
              "en": "Which expectations feel like your own and which feel external?",
              "ru": "Какие ожидания ваши, а какие ощущаются внешними?",
              "es": "¿Qué expectativas son propias y cuáles parecen externas?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_01_q4",
            "text": {
              "en": "What part of yourself would you like to accept more fully?",
              "ru": "Какую часть себя хочется полнее принять?",
              "es": "¿Qué parte de ti te gustaría aceptar mejor?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_01_q5",
            "text": {
              "en": "What personal intention will guide the next session?",
              "ru": "Какое личное намерение станет ориентиром следующей сессии?",
              "es": "¿Qué intención personal guiará la próxima sesión?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Map chosen values, preferences and boundaries in three non-sensitive categories; no labels required.",
          "ru": "Составьте карту своих ценностей, предпочтений и границ в трёх нейтральных категориях; ярлыки не нужны.",
          "es": "Traza valores, preferencias y límites en tres categorías no íntimas, sin etiquetas."
        },
        "outcome": {
          "en": "Identity map, personal values and one intention.",
          "ru": "Карта индивидуальности, ценности и намерение.",
          "es": "Mapa de identidad, valores e intención."
        }
      },
      {
        "id": "sex_pro_02",
        "title": {
          "en": "Body and sensuality",
          "ru": "Тело и чувственность",
          "es": "Cuerpo y sensualidad"
        },
        "focus": {
          "en": "Build a voluntary, neutral connection to sensations and self-respect.",
          "ru": "Развить добровольный нейтральный контакт с ощущениями и уважение к себе.",
          "es": "Desarrollar contacto voluntario y neutro con sensaciones y respeto propio."
        },
        "questions": [
          {
            "id": "sex_pro_02_q1",
            "text": {
              "en": "When does your body feel comfortable and supported?",
              "ru": "Когда тело ощущается комфортно и устойчиво?",
              "es": "¿Cuándo sientes comodidad y apoyo en tu cuerpo?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_02_q2",
            "text": {
              "en": "What makes noticing sensations easier or harder?",
              "ru": "Что облегчает или затрудняет внимание к ощущениям?",
              "es": "¿Qué facilita o dificulta notar sensaciones?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_02_q3",
            "text": {
              "en": "What kind of attention would feel safe today?",
              "ru": "Какой вид внимания сейчас ощущается безопасным?",
              "es": "¿Qué tipo de atención se sentiría segura hoy?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_02_q4",
            "text": {
              "en": "Which ordinary sensory experiences are pleasant for you?",
              "ru": "Какие обычные сенсорные впечатления приятны?",
              "es": "¿Qué experiencias sensoriales cotidianas disfrutas?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_02_q5",
            "text": {
              "en": "Which neutral cue would you like to keep?",
              "ru": "Какой нейтральный ориентир хотелось бы сохранить?",
              "es": "¿Qué señal neutra te gustaría conservar?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "With separate consent, notice the floor or a neutral object and one comfortable sense; eyes open if preferred, stop freely.",
          "ru": "С отдельного согласия заметьте пол или нейтральный предмет и одно комфортное ощущение; глаза можно оставить открытыми, остановиться в любой момент.",
          "es": "Con consentimiento separado, observa el suelo u objeto neutro y una sensación cómoda; ojos abiertos si prefieres y libertad de parar."
        },
        "outcome": {
          "en": "Personal comfort map and accessible sensory cue.",
          "ru": "Карта комфорта и доступный сенсорный ориентир.",
          "es": "Mapa de comodidad y señal sensorial accesible."
        }
      },
      {
        "id": "sex_pro_03",
        "title": {
          "en": "Nature of my desire",
          "ru": "Природа моего желания",
          "es": "Naturaleza de mi deseo"
        },
        "focus": {
          "en": "Understand contextual, spontaneous and responsive desire without a performance target.",
          "ru": "Понять контекст, спонтанное и ответное желание без цели соответствовать норме.",
          "es": "Comprender deseo contextual, espontáneo y receptivo sin metas de rendimiento."
        },
        "questions": [
          {
            "id": "sex_pro_03_q1",
            "text": {
              "en": "How do you describe desire or lack of desire in your own terms?",
              "ru": "Как вы своими словами описали бы желание или его отсутствие?",
              "es": "¿Cómo describes el deseo o su ausencia con tus palabras?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_03_q2",
            "text": {
              "en": "In what everyday conditions do you notice interest or ease?",
              "ru": "В каких обычных условиях возникает интерес или лёгкость?",
              "es": "¿En qué condiciones cotidianas notas interés o comodidad?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_03_q3",
            "text": {
              "en": "Which expectations, stressors or circumstances interfere with comfort?",
              "ru": "Какие ожидания, стресс или обстоятельства мешают комфорту?",
              "es": "¿Qué expectativas, estrés o circunstancias dificultan la comodidad?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_03_q4",
            "text": {
              "en": "Is this something you personally wish to change, or is your current pace right for you?",
              "ru": "Вы лично хотите что-то менять или нынешний темп вам подходит?",
              "es": "¿Deseas cambiar algo personalmente o tu ritmo actual te resulta adecuado?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_03_q5",
            "text": {
              "en": "What one contextual adjustment or pause feels realistic?",
              "ru": "Какое изменение обстоятельств или пауза реалистичны?",
              "es": "¿Qué ajuste del contexto o pausa te parece realista?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Compare supportive and inhibiting contexts using ordinary examples; choose one controllable change or acceptance of the current state.",
          "ru": "Сравните поддерживающие и затрудняющие обстоятельства на обычных примерах; выберите управляемое изменение или принятие текущего состояния.",
          "es": "Compara contextos de apoyo y dificultad con ejemplos cotidianos; elige un cambio controlable o aceptar el estado actual."
        },
        "outcome": {
          "en": "Desire context map and client-owned choice.",
          "ru": "Карта динамики желания и личный выбор.",
          "es": "Mapa del contexto del deseo y elección propia."
        }
      },
      {
        "id": "sex_pro_04",
        "title": {
          "en": "My archetypal resources",
          "ru": "Мои эротические архетипы",
          "es": "Mis recursos arquetípicos"
        },
        "focus": {
          "en": "Use fictional archetypes as symbolic qualities, not psychological types.",
          "ru": "Использовать архетипы как символы качеств, а не психологические типы.",
          "es": "Usar arquetipos ficticios como símbolos, no tipos psicológicos."
        },
        "questions": [
          {
            "id": "sex_pro_04_q1",
            "text": {
              "en": "What quality would you like to explore: tenderness, freedom, dignity, confidence or playfulness?",
              "ru": "Какое качество хочется исследовать: нежность, свободу, достоинство, уверенность или игривость?",
              "es": "¿Qué cualidad quieres explorar: ternura, libertad, dignidad, confianza o juego?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_04_q2",
            "text": {
              "en": "What neutral symbol represents that quality to you?",
              "ru": "Какой нейтральный символ отражает это качество?",
              "es": "¿Qué símbolo neutro representa esa cualidad?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_04_q3",
            "text": {
              "en": "Where do you already express it in daily life?",
              "ru": "Где оно уже проявляется в вашей жизни?",
              "es": "¿Dónde lo expresas ya en tu vida cotidiana?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_04_q4",
            "text": {
              "en": "What boundary should accompany this quality?",
              "ru": "Какая граница должна сопровождать это качество?",
              "es": "¿Qué límite debe acompañar a esa cualidad?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_04_q5",
            "text": {
              "en": "What small expression of the quality feels authentic?",
              "ru": "Какое небольшое проявление качества ощущается естественным?",
              "es": "¿Qué expresión pequeña de la cualidad te resulta auténtica?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Offer a neutral image or word exercise: Dionysus as vitality, Aphrodite as beauty, Carmen as independence, Cleopatra as dignity, Apollo as confidence, Isis as care; no enactment or erotic interaction.",
          "ru": "Предложите нейтральный образ или слово: Дионис — жизненность, Афродита — красота, Кармен — независимость, Клеопатра — достоинство, Аполлон — уверенность, Исида — забота; без отыгрывания интимных сцен.",
          "es": "Ofrece una imagen o palabra neutra: Dioniso como vitalidad, Afrodita como belleza, Carmen como independencia, Cleopatra como dignidad, Apolo como confianza e Isis como cuidado; sin representación erótica."
        },
        "outcome": {
          "en": "Chosen metaphor, quality and respectful everyday expression.",
          "ru": "Выбранная метафора, качество и уважительное проявление.",
          "es": "Metáfora, cualidad y expresión cotidiana respetuosa."
        }
      },
      {
        "id": "sex_pro_05",
        "title": {
          "en": "Shame, beliefs and choice",
          "ru": "Стыд, запреты и свобода",
          "es": "Vergüenza, creencias y elección"
        },
        "focus": {
          "en": "Explore manageable beliefs without trauma processing or forced disclosure.",
          "ru": "Исследовать посильные убеждения без проработки травм и принуждения к раскрытию.",
          "es": "Explorar creencias manejables sin procesar trauma ni forzar revelaciones."
        },
        "questions": [
          {
            "id": "sex_pro_05_q1",
            "text": {
              "en": "Which current expectation makes it harder to feel free?",
              "ru": "Какое нынешнее ожидание мешает чувствовать свободу?",
              "es": "¿Qué expectativa actual dificulta sentir libertad?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_05_q2",
            "text": {
              "en": "Whose expectation is it, as far as you can tell?",
              "ru": "Чьё это ожидание, насколько вы можете определить?",
              "es": "¿De quién es esa expectativa, según lo que puedes identificar?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_05_q3",
            "text": {
              "en": "What is the difference between a value and a rule imposed on you?",
              "ru": "Чем личная ценность отличается от навязанного правила?",
              "es": "¿Qué diferencia hay entre un valor y una regla impuesta?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_05_q4",
            "text": {
              "en": "What kinder alternative would still respect your boundaries and others?",
              "ru": "Какая более бережная альтернатива уважает ваши границы и других людей?",
              "es": "¿Qué alternativa más amable respeta tus límites y a los demás?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_05_q5",
            "text": {
              "en": "What support or pause would help if the subject feels difficult?",
              "ru": "Какая поддержка или пауза поможет, если тема непростая?",
              "es": "¿Qué apoyo o pausa ayudaría si el tema resulta difícil?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Rewrite one non-traumatic belief as a chosen statement; use an external neutral anchor or stop if distress rises.",
          "ru": "Перепишите одно нетравматичное убеждение как собственный выбор; при нарастании дистресса используйте внешний нейтральный ориентир или остановитесь.",
          "es": "Reformula una creencia no traumática como elección; si aumenta el malestar, usa un anclaje externo neutro o detente."
        },
        "outcome": {
          "en": "A chosen belief and support boundary.",
          "ru": "Выбранное убеждение и граница поддержки.",
          "es": "Creencia elegida y límite de apoyo."
        }
      },
      {
        "id": "sex_pro_06",
        "title": {
          "en": "The art of pleasure",
          "ru": "Искусство удовольствия",
          "es": "El arte del disfrute"
        },
        "focus": {
          "en": "Reduce pressure to perform; explore ordinary enjoyment and personal agency.",
          "ru": "Уменьшить давление результата; исследовать повседневное удовольствие и самостоятельный выбор.",
          "es": "Reducir la presión por rendir; explorar disfrute cotidiano y autonomía."
        },
        "questions": [
          {
            "id": "sex_pro_06_q1",
            "text": {
              "en": "What does enjoyment mean to you beyond performance?",
              "ru": "Что для вас значит удовольствие вне оценки успешности?",
              "es": "¿Qué significa para ti disfrutar más allá del rendimiento?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_06_q2",
            "text": {
              "en": "When does trying to achieve a result make enjoyment harder?",
              "ru": "Когда стремление к результату мешает удовольствию?",
              "es": "¿Cuándo intentar lograr un resultado dificulta disfrutar?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_06_q3",
            "text": {
              "en": "Which simple experiences feel genuinely pleasant?",
              "ru": "Какие простые впечатления по-настоящему приятны?",
              "es": "¿Qué experiencias sencillas te resultan realmente agradables?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_06_q4",
            "text": {
              "en": "How do you know when to pause or change direction?",
              "ru": "Как вы понимаете, что пора сделать паузу или сменить направление?",
              "es": "¿Cómo sabes cuándo pausar o cambiar de rumbo?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_06_q5",
            "text": {
              "en": "What enjoyable ordinary activity would you choose this week?",
              "ru": "Какое приятное повседневное занятие выберете на эту неделю?",
              "es": "¿Qué actividad cotidiana agradable elegirías esta semana?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Keep a private log of ordinary pleasant moments; notice whether the activity feels voluntary; no intimate instructions.",
          "ru": "Ведите личный дневник обычных приятных моментов; замечайте добровольность занятия; без интимных инструкций.",
          "es": "Lleva un diario privado de momentos cotidianos agradables; observa si la actividad es voluntaria, sin instrucciones íntimas."
        },
        "outcome": {
          "en": "An enjoyment resource and freedom-to-stop cue.",
          "ru": "Ресурс удовольствия и ориентир свободы остановиться.",
          "es": "Recurso de disfrute y señal de libertad para parar."
        }
      },
      {
        "id": "sex_pro_07",
        "title": {
          "en": "Intimate communication and consent",
          "ru": "Искусство интимного контакта",
          "es": "Comunicación íntima y consentimiento"
        },
        "focus": {
          "en": "Practice clear preferences, boundaries and mutual respect.",
          "ru": "Практиковать ясное выражение предпочтений, границ и взаимное уважение.",
          "es": "Practicar preferencias claras, límites y respeto mutuo."
        },
        "questions": [
          {
            "id": "sex_pro_07_q1",
            "text": {
              "en": "What would you like to be able to say more clearly?",
              "ru": "Что хотелось бы уметь говорить яснее?",
              "es": "¿Qué te gustaría poder decir con mayor claridad?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_07_q2",
            "text": {
              "en": "What boundary needs to remain non-negotiable for you?",
              "ru": "Какая граница должна сохраняться для вас?",
              "es": "¿Qué límite debe mantenerse para ti?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_07_q3",
            "text": {
              "en": "How can you make a request without expecting agreement?",
              "ru": "Как попросить, не ожидая обязательного согласия?",
              "es": "¿Cómo puedes pedir algo sin esperar acuerdo obligatorio?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_07_q4",
            "text": {
              "en": "How would you accept no, uncertainty or a change of mind?",
              "ru": "Как вы примете отказ, неопределённость или изменение решения?",
              "es": "¿Cómo aceptarías un no, duda o cambio de opinión?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_07_q5",
            "text": {
              "en": "When and how would it be safe to invite a conversation, if you choose?",
              "ru": "Когда и как безопасно предложить разговор, если вы этого хотите?",
              "es": "¿Cuándo y cómo sería seguro invitar a conversar, si así lo eliges?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "With separate consent, rehearse a neutral conversation using I-statements, checking consent and accepting refusal; do not involve a partner if unsafe.",
          "ru": "С отдельного согласия отрепетируйте нейтральный разговор: я-сообщение, уточнение согласия и принятие отказа; не вовлекайте партнёра, если это небезопасно.",
          "es": "Con consentimiento separado, ensaya una conversación neutra con mensajes en primera persona, verificación del consentimiento y aceptación del no; no involucres a la pareja si no es seguro."
        },
        "outcome": {
          "en": "A voluntary conversation plan and boundary phrase.",
          "ru": "Добровольный план разговора и фраза границы.",
          "es": "Plan voluntario de diálogo y frase de límite."
        }
      },
      {
        "id": "sex_pro_08",
        "title": {
          "en": "My desired intimate life",
          "ru": "Сексуальная жизнь моей мечты",
          "es": "Mi vida íntima deseada"
        },
        "focus": {
          "en": "Integrate values and create a realistic 30-day plan with optional review.",
          "ru": "Интегрировать ценности и составить реалистичный план на 30 дней с добровольной сверкой.",
          "es": "Integrar valores y crear un plan realista de 30 días con revisión opcional."
        },
        "questions": [
          {
            "id": "sex_pro_08_q1",
            "text": {
              "en": "What insight from the earlier sessions matters most to you now?",
              "ru": "Какой вывод предыдущих сессий сейчас важнее всего?",
              "es": "¿Qué aprendizaje de sesiones anteriores te importa más ahora?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_08_q2",
            "text": {
              "en": "What quality of life would you like to experience in a month?",
              "ru": "Какое качество жизни хотелось бы ощущать через месяц?",
              "es": "¿Qué calidad de vida te gustaría experimentar en un mes?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_08_q3",
            "text": {
              "en": "What change is within your control and respects everyone's boundaries?",
              "ru": "Какое изменение зависит от вас и уважает границы всех участников?",
              "es": "¿Qué cambio depende de ti y respeta los límites de todos?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_08_q4",
            "text": {
              "en": "What resource, support or alternative would help you?",
              "ru": "Какой ресурс, поддержка или альтернатива помогут?",
              "es": "¿Qué recurso, apoyo o alternativa te ayudaría?"
            },
            "optional": true
          },
          {
            "id": "sex_pro_08_q5",
            "text": {
              "en": "When would you like to review your plan, or would you prefer no commitment?",
              "ru": "Когда вы хотите сверить план, или предпочтёте не брать обязательств?",
              "es": "¿Cuándo quieres revisar el plan, o prefieres no asumir un compromiso?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Repeat the same optional baseline measures, compare confirmed pairs only, and choose a small action, timing, support and optional review date.",
          "ru": "Повторите те же добровольные исходные оценки, сравните только подтверждённые пары, выберите небольшой шаг, срок, поддержку и необязательную дату сверки.",
          "es": "Repite las mismas valoraciones opcionales, compara solo pares confirmados y elige un paso, plazo, apoyo y fecha opcional de revisión."
        },
        "outcome": {
          "en": "A client-owned 30-day plan and reviewed progress.",
          "ru": "Личный план на 30 дней и сверка изменений.",
          "es": "Plan propio de 30 días y revisión del progreso."
        }
      }
    ]
  },
  {
    "id": "sex_couples",
    "title": {
      "en": "Couples & Intimacy · 4 sessions",
      "ru": "Couples & Intimacy · 4 сессии",
      "es": "Couples & Intimacy · 4 sesiones"
    },
    "minutes": 35,
    "mode": "authored_joint_plan_not_admitted",
    "sessions": [
      {
        "id": "sex_couples_01",
        "title": {
          "en": "Our needs",
          "ru": "Наши потребности",
          "es": "Nuestras necesidades"
        },
        "focus": {
          "en": "Each adult has independent needs, preferences and the right not to participate.",
          "ru": "У каждого взрослого свои потребности, предпочтения и право не участвовать.",
          "es": "Cada adulto tiene necesidades propias y derecho a no participar."
        },
        "questions": [
          {
            "id": "sex_couples_01_q1",
            "text": {
              "en": "What does closeness mean to you personally?",
              "ru": "Что близость значит лично для вас?",
              "es": "¿Qué significa la cercanía para ti?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_01_q2",
            "text": {
              "en": "Which need can you express without asking the other person to change?",
              "ru": "Какую потребность можно выразить без требования изменить другого?",
              "es": "¿Qué necesidad puedes expresar sin pedir que la otra persona cambie?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_01_q3",
            "text": {
              "en": "What do you need to feel safe having a conversation?",
              "ru": "Что нужно для ощущения безопасности в разговоре?",
              "es": "¿Qué necesitas para sentir seguridad al conversar?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_01_q4",
            "text": {
              "en": "Which information would you prefer to keep private?",
              "ru": "Какую информацию вы предпочитаете сохранить в тайне?",
              "es": "¿Qué información prefieres mantener privada?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_01_q5",
            "text": {
              "en": "What one mutually voluntary topic could be discussed later?",
              "ru": "Какую одну тему можно обсудить позже по обоюдному желанию?",
              "es": "¿Qué tema podrían conversar luego de forma mutuamente voluntaria?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Reflect individually first; share only a chosen neutral statement if both adults explicitly agree. No sharing private answers automatically.",
          "ru": "Сначала индивидуальная рефлексия; делитесь только выбранной нейтральной фразой при явном согласии обоих взрослых. Ответы автоматически не передаются.",
          "es": "Reflexiona primero individualmente; comparte solo una frase neutra elegida si ambos adultos aceptan explícitamente. No se comparten respuestas privadas automáticamente."
        },
        "outcome": {
          "en": "Individual needs and optional shared topic.",
          "ru": "Индивидуальные потребности и необязательная общая тема.",
          "es": "Necesidades individuales y tema compartido opcional."
        }
      },
      {
        "id": "sex_couples_02",
        "title": {
          "en": "Differences in desire",
          "ru": "Различия в желаниях",
          "es": "Diferencias en el deseo"
        },
        "focus": {
          "en": "Different levels and forms of desire are not failures; no pressure to match.",
          "ru": "Различия в желании не являются неудачей; не нужно подгонять друг друга под норму.",
          "es": "Las diferencias de deseo no son fracasos; no hay presión por igualarlas."
        },
        "questions": [
          {
            "id": "sex_couples_02_q1",
            "text": {
              "en": "What difference in preferences feels relevant to you?",
              "ru": "Какая разница предпочтений значима для вас?",
              "es": "¿Qué diferencia de preferencias te parece relevante?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_02_q2",
            "text": {
              "en": "What does each person's right to choose mean here?",
              "ru": "Что здесь означает право каждого выбирать?",
              "es": "¿Qué significa aquí el derecho de cada persona a elegir?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_02_q3",
            "text": {
              "en": "What assumptions about the other person could you replace with a question?",
              "ru": "Какие предположения о другом можно заменить вопросом?",
              "es": "¿Qué suposición sobre la otra persona podrías reemplazar por una pregunta?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_02_q4",
            "text": {
              "en": "What kinds of nonsexual connection would be welcome, if any?",
              "ru": "Какие формы несексуального общения были бы приятны, если такие есть?",
              "es": "¿Qué formas de conexión no sexual serían bienvenidas, si las hay?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_02_q5",
            "text": {
              "en": "What option respects both people's choices, including doing nothing?",
              "ru": "Какой вариант уважает выбор обоих, включая отсутствие действия?",
              "es": "¿Qué opción respeta las elecciones de ambos, incluida no hacer nada?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Individually separate wants, boundaries and uncertainty; if both consent, discuss one neutral overlap, not a compromise that overrides no.",
          "ru": "Индивидуально разделите желания, границы и неопределённость; при согласии обоих обсудите одну нейтральную общую точку, не компромисс через отказ.",
          "es": "Distingue individualmente deseos, límites e incertidumbre; si ambos consienten, conversa sobre un punto neutro común, nunca un acuerdo que invalide un no."
        },
        "outcome": {
          "en": "Understanding of differences and an optional shared preference.",
          "ru": "Понимание различий и необязательное общее предпочтение.",
          "es": "Comprensión de diferencias y preferencia compartida opcional."
        }
      },
      {
        "id": "sex_couples_03",
        "title": {
          "en": "Intimate dialogue and boundaries",
          "ru": "Интимный диалог и границы",
          "es": "Diálogo íntimo y límites"
        },
        "focus": {
          "en": "Hear preferences and refusals without negotiation pressure.",
          "ru": "Слышать предпочтения и отказы без давления переговоров.",
          "es": "Escuchar preferencias y negativas sin presión de negociación."
        },
        "questions": [
          {
            "id": "sex_couples_03_q1",
            "text": {
              "en": "What topic would be safe and manageable to discuss?",
              "ru": "Какую тему безопасно и посильно обсудить?",
              "es": "¿Qué tema sería seguro y manejable conversar?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_03_q2",
            "text": {
              "en": "How would you express your preference using an I-statement?",
              "ru": "Как выразить предпочтение через я-сообщение?",
              "es": "¿Cómo expresarías tu preferencia en primera persona?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_03_q3",
            "text": {
              "en": "What would help you listen without interrupting?",
              "ru": "Что поможет слушать, не перебивая?",
              "es": "¿Qué te ayudaría a escuchar sin interrumpir?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_03_q4",
            "text": {
              "en": "What words would make a pause or no clear?",
              "ru": "Какие слова ясно обозначат паузу или отказ?",
              "es": "¿Qué palabras expresarían con claridad una pausa o un no?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_03_q5",
            "text": {
              "en": "What would a respectful conclusion to the conversation sound like?",
              "ru": "Как прозвучало бы уважительное завершение разговора?",
              "es": "¿Cómo sonaría un cierre respetuoso de la conversación?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Rehearse separately with a fictional low-stakes topic; joint dialogue only after independent consent and safety check; stop at any refusal.",
          "ru": "Репетиция отдельно на вымышленной нейтральной теме; общий диалог только после независимого согласия и проверки безопасности; при отказе остановиться.",
          "es": "Ensaya por separado con un tema ficticio de bajo riesgo; diálogo conjunto solo tras consentimiento independiente y verificación de seguridad; detente ante cualquier negativa."
        },
        "outcome": {
          "en": "Neutral dialogue script and shared stopping rule only if agreed.",
          "ru": "Нейтральный сценарий разговора и правило остановки только при согласии.",
          "es": "Guion neutro de diálogo y regla de parada solo si se acuerda."
        }
      },
      {
        "id": "sex_couples_04",
        "title": {
          "en": "A shared space for closeness",
          "ru": "Пространство близости",
          "es": "Un espacio compartido de cercanía"
        },
        "focus": {
          "en": "Develop pressure-free shared habits, not sexual performance targets.",
          "ru": "Создавать общие привычки без давления, а не нормы сексуальной успешности.",
          "es": "Crear hábitos compartidos sin presión, no metas de rendimiento sexual."
        },
        "questions": [
          {
            "id": "sex_couples_04_q1",
            "text": {
              "en": "What ordinary shared moment feels meaningful to you?",
              "ru": "Какой обычный совместный момент значим для вас?",
              "es": "¿Qué momento cotidiano compartido te resulta significativo?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_04_q2",
            "text": {
              "en": "What personal space or boundary should be preserved?",
              "ru": "Какое личное пространство или границу нужно сохранить?",
              "es": "¿Qué espacio personal o límite debe preservarse?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_04_q3",
            "text": {
              "en": "Which small shared action would be welcome only with mutual agreement?",
              "ru": "Какой небольшой общий шаг желателен только по взаимному согласию?",
              "es": "¿Qué pequeño paso compartido sería bienvenido solo con acuerdo mutuo?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_04_q4",
            "text": {
              "en": "How can either person change their mind without penalty?",
              "ru": "Как любой из двоих может изменить решение без негативных последствий?",
              "es": "¿Cómo puede cualquiera cambiar de opinión sin penalización?"
            },
            "optional": true
          },
          {
            "id": "sex_couples_04_q5",
            "text": {
              "en": "What review question or pause would respect both people?",
              "ru": "Какой вопрос для сверки или пауза уважает обоих?",
              "es": "¿Qué pregunta de revisión o pausa respetaría a ambos?"
            },
            "optional": true
          }
        ],
        "practice": {
          "en": "Choose a reversible nonsexual shared activity or no activity. If both consent, agree a time to check whether it still feels right.",
          "ru": "Выберите обратимое несексуальное совместное занятие или ничего не планируйте. При согласии обоих договоритесь о времени сверки комфорта.",
          "es": "Elige una actividad compartida no sexual y reversible o ninguna. Si ambos consienten, acuerden cuándo revisar si sigue siendo adecuada."
        },
        "outcome": {
          "en": "Optional shared plan with individual right to stop.",
          "ru": "Необязательный общий план с личным правом остановиться.",
          "es": "Plan compartido opcional con derecho individual a parar."
        }
      }
    ]
  }
  ,EROTIC_FANTASIES_TRACK
])
export const SEX_COACHING_RESOURCE_OUTLINES=freeze([
  {
    "id": "sex_resource_body",
    "minutes": 8,
    "title": {
      "en": "Returning to the body",
      "ru": "Возвращение в тело",
      "es": "Volver al cuerpo"
    },
    "practice": {
      "en": "Notice neutral support; choose the floor, chair or a visible object; return to the room.",
      "ru": "Заметьте нейтральную опору: пол, стул или видимый предмет; вернитесь к окружающему пространству.",
      "es": "Observa un apoyo neutro: suelo, silla u objeto visible; vuelve a la habitación."
    },
    "delivery": "authored_outline_not_recorded",
    "consentRequired": true
  },
  {
    "id": "sex_resource_senses",
    "minutes": 10,
    "title": {
      "en": "Five senses",
      "ru": "Пять чувств",
      "es": "Cinco sentidos"
    },
    "practice": {
      "en": "Notice a pleasant neutral color, sound or texture; choose one and let attention rest briefly.",
      "ru": "Заметьте приятный нейтральный цвет, звук или фактуру; выберите один ориентир и ненадолго удержите внимание.",
      "es": "Observa un color, sonido o textura neutra agradable; elige uno y descansa brevemente la atención."
    },
    "delivery": "authored_outline_not_recorded",
    "consentRequired": true
  },
  {
    "id": "sex_resource_lover",
    "minutes": 12,
    "title": {
      "en": "The inner Lover metaphor",
      "ru": "Метафора внутреннего Любовника",
      "es": "Metáfora del Amante interior"
    },
    "practice": {
      "en": "Choose a symbolic quality, picture a neutral color or object, and name a respectful ordinary expression.",
      "ru": "Выберите символическое качество, представьте нейтральный цвет или предмет и назовите уважительное проявление в повседневности.",
      "es": "Elige una cualidad simbólica, imagina un color u objeto neutro y nombra una expresión cotidiana respetuosa."
    },
    "delivery": "authored_outline_not_recorded",
    "consentRequired": true
  },
  {
    "id": "sex_resource_beauty",
    "minutes": 10,
    "title": {
      "en": "My inner beauty",
      "ru": "Моя внутренняя красота",
      "es": "Mi belleza interior"
    },
    "practice": {
      "en": "Notice one valued personal quality unrelated to appearance; offer yourself a kind sentence.",
      "ru": "Заметьте ценное личное качество вне внешности и сформулируйте себе добрую фразу.",
      "es": "Observa una cualidad propia ajena a la apariencia y ofrece una frase amable."
    },
    "delivery": "authored_outline_not_recorded",
    "consentRequired": true
  },
  {
    "id": "sex_resource_pleasure",
    "minutes": 10,
    "title": {
      "en": "Permission for enjoyment",
      "ru": "Разрешение на удовольствие",
      "es": "Permiso para disfrutar"
    },
    "practice": {
      "en": "Recall one ordinary pleasant moment if comfortable, then choose a small pressure-free activity.",
      "ru": "При желании вспомните обычный приятный момент, затем выберите небольшое занятие без давления.",
      "es": "Recuerda si quieres un momento cotidiano agradable y elige una actividad pequeña sin presión."
    },
    "delivery": "authored_outline_not_recorded",
    "consentRequired": true
  },
  {
    "id": "sex_resource_freedom",
    "minutes": 12,
    "title": {
      "en": "Freedom to be myself",
      "ru": "Свобода быть собой",
      "es": "Libertad de ser yo"
    },
    "practice": {
      "en": "Distinguish a chosen value from an ordinary expectation; choose a phrase expressing your freedom to decide.",
      "ru": "Различите личную ценность и обычное ожидание; выберите фразу о свободе решения.",
      "es": "Distingue un valor elegido de una expectativa cotidiana; elige una frase que exprese libertad de decidir."
    },
    "delivery": "authored_outline_not_recorded",
    "consentRequired": true
  },
  {
    "id": "sex_resource_trust",
    "minutes": 12,
    "title": {
      "en": "Trust and boundaries",
      "ru": "Доверие и границы",
      "es": "Confianza y límites"
    },
    "practice": {
      "en": "Imagine a neutral safe place or look around the room; recall the right to pause, say no and choose distance.",
      "ru": "Представьте нейтральное безопасное место или осмотритесь; вспомните право на паузу, отказ и дистанцию.",
      "es": "Imagina un lugar neutro seguro u observa la habitación; recuerda tu derecho a pausar, decir no y elegir distancia."
    },
    "delivery": "authored_outline_not_recorded",
    "consentRequired": true
  },
  {
    "id": "sex_resource_future",
    "minutes": 15,
    "title": {
      "en": "My desired life",
      "ru": "Образ моей желаемой жизни",
      "es": "Mi vida deseada"
    },
    "practice": {
      "en": "Picture an ordinary future day with a chosen value; return to the present and select a small reversible action.",
      "ru": "Представьте обычный будущий день с выбранной ценностью; вернитесь в настоящее и выберите небольшой обратимый шаг.",
      "es": "Imagina un día futuro cotidiano con un valor elegido; vuelve al presente y elige un paso pequeño y reversible."
    },
    "delivery": "authored_outline_not_recorded",
    "consentRequired": true
  }
])
export function sexCoachingScenario(id){
 for(const track of SEX_COACHING_TRACKS){const scenario=track.sessions.find(s=>s.id===id);if(scenario)return Object.freeze({version:SEX_COACHING_CURRICULUM_VERSION,trackId:track.id,minutes:track.minutes,mode:track.mode,scenario})}
 return null
}
// Null, empty, non-integers and out-of-range values are not observations.
export function sexCoachingPairedRatings(before={},after={}){
 const valid=n=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=10
 return SEX_COACHING_AXES.filter(a=>valid(before?.[a.id])&&valid(after?.[a.id])).map(a=>({id:a.id,before:before[a.id],after:after[a.id],delta:after[a.id]-before[a.id]}))
}
