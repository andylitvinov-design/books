// Review-only immutable candidate definitions. Not imported into the canonical assessment registry.
import {deepFreeze} from '../../lib/assessments/contracts.js'
export const V16_RUSSIAN_REVIEW_DEFINITIONS=deepFreeze([
  {
    "id": "c27075a1-7746-8b10-9c70-9a027ad34960",
    "key": "erq",
    "title": "Регуляция эмоций (ERQ)",
    "source": {
      "url": "https://www.cmu.edu/common-cold-project/measures-by-study/psychological-and-social-constructs/other-psychological-measures/emotion-regulation.html",
      "title": "Emotion Regulation Questionnaire (ERQ)",
      "citation": "Gross JJ, John OP. Journal of Personality and Social Psychology. 2003;85:348-362.",
      "permission": "public-domain",
      "retrievedAt": "2026-10-06",
      "translationSourceDefinitionId": "b3cb9fb1-0626-52c6-a678-fc71b1ae34b3",
      "translationSourceContentHash": "sha256:86b3c6a2fc11462c66620b6835de10fc8beac4f568d756c7783b0fcdb6609181",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://www.cmu.edu/common-cold-project/measures-by-study/psychological-and-social-constructs/other-psychological-measures/emotion-regulation.html",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "resources.erq.reappraisal",
          "max": 7,
          "min": 1,
          "items": [
            "erq.01",
            "erq.03",
            "erq.05",
            "erq.07",
            "erq.08",
            "erq.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "dimensionClass": "resources",
          "sourceConstruct": "Cognitive reappraisal"
        },
        {
          "key": "resources.erq.suppression",
          "max": 7,
          "min": 1,
          "items": [
            "erq.02",
            "erq.04",
            "erq.06",
            "erq.09"
          ],
          "method": "mean",
          "direction": "non-normative",
          "dimensionClass": "resources",
          "sourceConstruct": "Expressive suppression"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "erq.01",
        "text": "Когда я хочу испытывать больше положительных эмоций (например, радости или веселья), я меняю то, о чём думаю.",
        "required": true
      },
      {
        "id": "erq.02",
        "text": "Я держу свои эмоции при себе.",
        "required": true
      },
      {
        "id": "erq.03",
        "text": "Когда я хочу испытывать меньше отрицательных эмоций (например, печали или гнева), я меняю то, о чём думаю.",
        "required": true
      },
      {
        "id": "erq.04",
        "text": "Когда я испытываю положительные эмоции, я стараюсь их не выражать.",
        "required": true
      },
      {
        "id": "erq.05",
        "text": "Сталкиваясь со стрессовой ситуацией, я заставляю себя думать о ней так, чтобы сохранять спокойствие.",
        "required": true
      },
      {
        "id": "erq.06",
        "text": "Я контролирую свои эмоции, не выражая их.",
        "required": true
      },
      {
        "id": "erq.07",
        "text": "Когда я хочу испытывать больше положительных эмоций, я меняю то, как думаю о ситуации.",
        "required": true
      },
      {
        "id": "erq.08",
        "text": "Я контролирую свои эмоции, меняя то, как думаю о ситуации, в которой нахожусь.",
        "required": true
      },
      {
        "id": "erq.09",
        "text": "Когда я испытываю отрицательные эмоции, я слежу за тем, чтобы их не выражать.",
        "required": true
      },
      {
        "id": "erq.10",
        "text": "Когда я хочу испытывать меньше отрицательных эмоций, я меняю то, как думаю о ситуации.",
        "required": true
      }
    ],
    "timeframe": "general",
    "scoringKey": "configured",
    "answerScale": {
      "max": 7,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не согласен(-на)",
      "Не согласен(-на)",
      "Скорее не согласен(-на)",
      "Нейтрально",
      "Скорее согласен(-на)",
      "Согласен(-на)",
      "Полностью согласен(-на)"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:48841ee318db5f4f1eed6cbe787da06706d68518c73a88454bee3ae0537617e0"
  },
  {
    "id": "bae35038-a0ad-874b-8c5a-137beeda1829",
    "key": "cbi-personal",
    "title": "Личное выгорание (CBI)",
    "source": {
      "url": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
      "title": "Copenhagen Burnout Inventory (CBI): Personal Burnout",
      "citation": "Borritz M et al. Burnout among employees in human service work: design and baseline findings of the PUMA study. Scand J Public Health. 2006;34:49–58.",
      "permission": "free-commercial-and-noncommercial-with-clear-attribution-nfa",
      "reviewedAt": "2026-10-08",
      "interpretation": "Self-reported symptoms; not a diagnosis. Interpretation requires context.",
      "translationSourceDefinitionId": "1dc07474-20bf-55ac-a3f4-5259a798e915",
      "translationSourceContentHash": "sha256:5df7220051a06a926e17cd9544522e91fb7f10ba945afaad18d68bc8e6abd427",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "translation-rights-and-source-review",
        "source": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
        "detail": "Free commercial/noncommercial use with attribution; confirm translated form and adaptation permission before activation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.cbi_personal.total",
          "max": 100,
          "min": 0,
          "items": [
            "cbip.01",
            "cbip.02",
            "cbip.03",
            "cbip.04",
            "cbip.05",
            "cbip.06"
          ],
          "method": "mean",
          "direction": "lower-reported-difficulty",
          "multiplier": 25,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Copenhagen Burnout Inventory (CBI): Personal Burnout"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "cbip.01",
        "text": "Как часто вы чувствуете усталость?",
        "required": true
      },
      {
        "id": "cbip.02",
        "text": "Как часто вы испытываете физическое истощение?",
        "required": true
      },
      {
        "id": "cbip.03",
        "text": "Как часто вы испытываете эмоциональное истощение?",
        "required": true
      },
      {
        "id": "cbip.04",
        "text": "Как часто вы думаете: «Я больше не могу это выносить»?",
        "required": true
      },
      {
        "id": "cbip.05",
        "text": "Как часто вы чувствуете себя измотанным(-ой)?",
        "required": true
      },
      {
        "id": "cbip.06",
        "text": "Как часто вы чувствуете слабость и подверженность болезням?",
        "required": true
      }
    ],
    "timeframe": "general",
    "scoringKey": "configured",
    "answerScale": {
      "max": 4,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Никогда или почти никогда",
      "Редко",
      "Иногда",
      "Часто",
      "Всегда"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:1b3ffdbd8ea69abb99b783b77fd9280c268b7ad26fea79c9626f06e7ae76e626"
  },
  {
    "id": "73cfcc3d-3c94-8ef6-a2b3-63c99ae470f8",
    "key": "cdc-healthy-days-symptoms",
    "title": "Дни с симптомами (CDC Healthy Days)",
    "source": {
      "url": "https://archive.cdc.gov/www_cdc_gov/hrqol/hrqol14_measure.htm",
      "notes": "Five individual counts of days in past 30 days. No validated total score, diagnostic threshold, or synthetic symptom severity score.",
      "title": "CDC Healthy Days Symptoms Module (part of HRQOL-14)",
      "citation": "Centers for Disease Control and Prevention. Measuring Healthy Days: Population Assessment of Health-Related Quality of Life. 2000.",
      "permission": "us-federal-public-domain",
      "reviewedAt": "2026-10-08",
      "nonDiagnostic": true,
      "translationSourceDefinitionId": "96b0c77e-6431-5bac-a999-0e5ec4fa2250",
      "translationSourceContentHash": "sha256:75a7f10c0322d8092b4ed88d68d71c7c5da711b6cd53dcd4ef724eca2c003e70",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://archive.cdc.gov/www_cdc_gov/hrqol/hrqol14_measure.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.cdc_healthy_days.pain_days",
          "max": 30,
          "min": 0,
          "items": [
            "hrqols.01"
          ],
          "method": "value",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Days pain limited activities"
        },
        {
          "key": "symptoms.cdc_healthy_days.sad_days",
          "max": 30,
          "min": 0,
          "items": [
            "hrqols.02"
          ],
          "method": "value",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Days feeling sad or depressed"
        },
        {
          "key": "symptoms.cdc_healthy_days.anxiety_days",
          "max": 30,
          "min": 0,
          "items": [
            "hrqols.03"
          ],
          "method": "value",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Days worried/tense/anxious"
        },
        {
          "key": "symptoms.cdc_healthy_days.sleep_days",
          "max": 30,
          "min": 0,
          "items": [
            "hrqols.04"
          ],
          "method": "value",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Days with insufficient rest/sleep"
        },
        {
          "key": "resources.cdc_healthy_days.vitality_days",
          "max": 30,
          "min": 0,
          "items": [
            "hrqols.05"
          ],
          "method": "value",
          "direction": "higher-reported-resource",
          "dimensionClass": "resources",
          "sourceConstruct": "Days with high energy and vitality"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "hrqols.01",
        "max": 30,
        "min": 0,
        "text": "Примерно в течение скольких дней за последние 30 дней боль мешала вам заниматься обычными делами, например уходом за собой, работой или отдыхом?",
        "required": true,
        "inputType": "day-count"
      },
      {
        "id": "hrqols.02",
        "max": 30,
        "min": 0,
        "text": "В течение скольких дней за последние 30 дней вы чувствовали грусть, уныние или подавленность?",
        "required": true,
        "inputType": "day-count"
      },
      {
        "id": "hrqols.03",
        "max": 30,
        "min": 0,
        "text": "В течение скольких дней за последние 30 дней вы чувствовали беспокойство, напряжение или тревогу?",
        "required": true,
        "inputType": "day-count"
      },
      {
        "id": "hrqols.04",
        "max": 30,
        "min": 0,
        "text": "В течение скольких дней за последние 30 дней вы чувствовали, что не получили достаточно отдыха или сна?",
        "required": true,
        "inputType": "day-count"
      },
      {
        "id": "hrqols.05",
        "max": 30,
        "min": 0,
        "text": "В течение скольких дней за последние 30 дней вы чувствовали себя очень здоровым(-ой) и полным(-ой) энергии?",
        "required": true,
        "inputType": "day-count"
      }
    ],
    "timeframe": "past-30-days",
    "scoringKey": "configured",
    "answerScale": {
      "max": 30,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:f4539c7b3e16867b082363c2bf04e701c61c21298cd33a6d78865848495d0cfa"
  },
  {
    "id": "d1ca04ed-56f1-8ad1-aa0a-9bf23d481c47",
    "key": "brcs",
    "title": "Устойчивое совладание (BRCS)",
    "source": {
      "url": "https://doi.org/10.1177/1073191103258144",
      "title": "Brief Resilient Coping Scale (BRCS)",
      "citation": "Sinclair VG, Wallston KA. Assessment. 2004;11(1):94-101.",
      "permission": "public-domain",
      "retrievedAt": "2026-10-06",
      "translationSourceDefinitionId": "f6a8cc1b-7f05-5034-985c-139e4b91fb64",
      "translationSourceContentHash": "sha256:36909454f6d0151efeb26e7e253194548dc1683e2db579f68ba1b186a7739a44",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://doi.org/10.1177/1073191103258144",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "resources.brcs.total",
          "max": 20,
          "min": 4,
          "items": [
            "brcs.01",
            "brcs.02",
            "brcs.03",
            "brcs.04"
          ],
          "method": "sum",
          "direction": "higher-reported-resource",
          "dimensionClass": "resources",
          "sourceConstruct": "Resilient coping"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "brcs.01",
        "text": "Я ищу творческие способы изменить сложные ситуации.",
        "required": true
      },
      {
        "id": "brcs.02",
        "text": "Независимо от того, что со мной происходит, я верю, что могу контролировать свою реакцию на это.",
        "required": true
      },
      {
        "id": "brcs.03",
        "text": "Я верю, что, справляясь со сложными ситуациями, могу изменяться к лучшему.",
        "required": true
      },
      {
        "id": "brcs.04",
        "text": "Я активно ищу способы восполнить потери, с которыми сталкиваюсь в жизни.",
        "required": true
      }
    ],
    "timeframe": "general",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не описывает меня",
      "Не описывает меня",
      "Нейтрально",
      "Описывает меня",
      "Очень хорошо описывает меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:cc700bd27a4eba370e5ac9925bd3469b87fe929577be84849d20f48658c7b462"
  },
  {
    "id": "450ebf39-9657-87fd-90a7-e4391317f3c7",
    "key": "scs-sf",
    "title": "Самосострадание (SCS-SF)",
    "source": {
      "url": "https://self-compassion.org/wp-content/uploads/2021/03/SCS-SF-information.pdf",
      "notes": "Original English 12-item short form, sheet page 2. Total only; author warns that short-form subscales are unreliable. No clinical norms; the ad hoc rubric is not used.",
      "title": "Self-Compassion Scale Short Form (SCS-SF)",
      "citation": "Raes, F., Pommier, E., Neff, K. D., & Van Gucht, D. (2011). Construction and factorial validation of a short form of the Self-Compassion Scale. Clinical Psychology & Psychotherapy, 18, 250–255.",
      "permission": "Author grant for use for any purpose, including research, clinical work and teaching (sheet page 1).",
      "reviewedAt": "2026-10-12",
      "scoringUrl": "https://self-compassion.org/wp-content/uploads/2021/03/SCS-SF-information.pdf#page=3",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "nonDiagnostic": true,
      "permissionUrl": "https://self-compassion.org/wp-content/uploads/2021/03/SCS-SF-information.pdf#page=1",
      "missingResponsePolicy": "All items required; incomplete forms have no score. This is a conservative product rule, not author-specified imputation.",
      "translationSourceDefinitionId": "c2506513-5f3c-599f-a790-506411bc2c05",
      "translationSourceContentHash": "sha256:3275b6aaaa19c8f52a2f892ac94384626984d50f561f404fda9cbee3d912503f",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "compare-existing-author-translation",
        "source": "https://self-compassion.org/faqs-for-researchers/",
        "detail": "Author grants permission to translate; compare existing short-form editions and retain total-only scoring."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "resources.scs_sf.total",
          "max": 5,
          "min": 1,
          "items": [
            "scs_sf.01",
            "scs_sf.02",
            "scs_sf.03",
            "scs_sf.04",
            "scs_sf.05",
            "scs_sf.06",
            "scs_sf.07",
            "scs_sf.08",
            "scs_sf.09",
            "scs_sf.10",
            "scs_sf.11",
            "scs_sf.12"
          ],
          "method": "mean",
          "direction": "higher-reported-resource",
          "reverseItems": [
            "scs_sf.01",
            "scs_sf.04",
            "scs_sf.08",
            "scs_sf.09",
            "scs_sf.11",
            "scs_sf.12"
          ],
          "dimensionClass": "resources",
          "sourceConstruct": "Self-compassion — total mean"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "scs_sf.01",
        "text": "Когда мне не удаётся что-то важное для меня, меня поглощает чувство собственной несостоятельности.",
        "required": true
      },
      {
        "id": "scs_sf.02",
        "text": "Я стараюсь с пониманием и терпением относиться к тем сторонам своей личности, которые мне не нравятся.",
        "required": true
      },
      {
        "id": "scs_sf.03",
        "text": "Когда происходит что-то болезненное, я стараюсь смотреть на ситуацию взвешенно.",
        "required": true
      },
      {
        "id": "scs_sf.04",
        "text": "Когда мне грустно, мне обычно кажется, что большинство других людей, вероятно, счастливее меня.",
        "required": true
      },
      {
        "id": "scs_sf.05",
        "text": "Я стараюсь воспринимать свои неудачи как часть человеческого опыта.",
        "required": true
      },
      {
        "id": "scs_sf.06",
        "text": "Когда я переживаю очень трудный период, я проявляю к себе необходимую заботу и нежность.",
        "required": true
      },
      {
        "id": "scs_sf.07",
        "text": "Когда что-то меня расстраивает, я стараюсь сохранять равновесие эмоций.",
        "required": true
      },
      {
        "id": "scs_sf.08",
        "text": "Когда мне не удаётся что-то важное для меня, я обычно чувствую себя одиноким(-ой) в своей неудаче.",
        "required": true
      },
      {
        "id": "scs_sf.09",
        "text": "Когда мне грустно, я склонен(-на) навязчиво думать и зацикливаться на всём, что не так.",
        "required": true
      },
      {
        "id": "scs_sf.10",
        "text": "Когда я чувствую себя в чём-то несостоятельным(-ой), я стараюсь напоминать себе, что подобные чувства знакомы большинству людей.",
        "required": true
      },
      {
        "id": "scs_sf.11",
        "text": "Я отношусь к собственным недостаткам и слабостям с неодобрением и осуждением.",
        "required": true
      },
      {
        "id": "scs_sf.12",
        "text": "Я нетерпим(-а) и нетерпелив(-а) к тем сторонам своей личности, которые мне не нравятся.",
        "required": true
      }
    ],
    "timeframe": "general",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "instructions": "КАК Я ОБЫЧНО ОТНОШУСЬ К СЕБЕ В ТРУДНЫЕ ВРЕМЕНА. Пожалуйста, внимательно прочитайте каждое утверждение перед ответом. Укажите, как часто вы поступаете описанным образом, используя следующую шкалу:",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Почти никогда",
      "2",
      "3",
      "4",
      "Почти всегда"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:d4c6ca582681fdf86f5fad689b670b5333c1dc19770fb10b4e80f7e7d698b2ab"
  },
  {
    "id": "7ce5512e-89bb-823a-a2f6-358e34594c2b",
    "key": "phq-15",
    "title": "Физические симптомы (PHQ-15)",
    "source": {
      "url": "https://nda.nih.gov/data-structure/phq01",
      "title": "Patient Health Questionnaire-15 (PHQ-15)",
      "permission": "phq-family-no-permission-required",
      "retrievedAt": "2026-10-06",
      "translationSourceDefinitionId": "20f3b56b-262e-5712-a0e3-62c365aab031",
      "translationSourceContentHash": "sha256:6f1a2bbd823baffceebc8016985fa13f823686440b1b6433a16a58de38a4b4bf",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "clinical-source-and-language-review",
        "source": "https://nda.nih.gov/data-structure/phq01",
        "detail": "Compare existing authorized language forms and preserve the full original scoring and symptom-context handling; no diagnosis."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.phq15.total",
          "max": 30,
          "min": 0,
          "items": [
            "phq15.01",
            "phq15.02",
            "phq15.03",
            "phq15.04",
            "phq15.05",
            "phq15.06",
            "phq15.07",
            "phq15.08",
            "phq15.09",
            "phq15.10",
            "phq15.11",
            "phq15.12",
            "phq15.13",
            "phq15.14",
            "phq15.15"
          ],
          "method": "sum",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Physical symptom burden"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "phq15.01",
        "text": "Боль в животе",
        "required": true
      },
      {
        "id": "phq15.02",
        "text": "Боль в спине",
        "required": true
      },
      {
        "id": "phq15.03",
        "text": "Боль в руках, ногах или суставах (коленях, тазобедренных суставах и т. д.)",
        "required": true
      },
      {
        "id": "phq15.04",
        "text": "Менструальные спазмы или другие проблемы, связанные с менструацией (если применимо)",
        "required": true
      },
      {
        "id": "phq15.05",
        "text": "Головные боли",
        "required": true
      },
      {
        "id": "phq15.06",
        "text": "Боль в груди",
        "required": true
      },
      {
        "id": "phq15.07",
        "text": "Головокружение",
        "required": true
      },
      {
        "id": "phq15.08",
        "text": "Обмороки",
        "required": true
      },
      {
        "id": "phq15.09",
        "text": "Ощущение сильного или учащённого сердцебиения",
        "required": true
      },
      {
        "id": "phq15.10",
        "text": "Одышка",
        "required": true
      },
      {
        "id": "phq15.11",
        "text": "Боль или проблемы во время полового акта",
        "required": true
      },
      {
        "id": "phq15.12",
        "text": "Запор, жидкий стул или диарея",
        "required": true
      },
      {
        "id": "phq15.13",
        "text": "Тошнота, газообразование или несварение желудка",
        "required": true
      },
      {
        "id": "phq15.14",
        "text": "Усталость или недостаток энергии",
        "required": true
      },
      {
        "id": "phq15.15",
        "text": "Проблемы со сном",
        "required": true
      }
    ],
    "timeframe": "past-4-weeks",
    "scoringKey": "configured",
    "answerScale": {
      "max": 2,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не беспокоило",
      "Немного беспокоило",
      "Сильно беспокоило"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:b90ea7fbdfdc61124b84dce93a213ffc0a9b4f4449bbfbfa9fe354c1661bd11a"
  },
  {
    "id": "c38a3cf2-4bb0-886c-8b1f-8faaa15a78c1",
    "key": "brief-maia-2",
    "title": "Краткая многомерная оценка интероцептивной осознанности, версия 2 (24 пункта)",
    "source": {
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10693589/",
      "title": "Rogowska, Tataruch & Klimowska (2023), Brief MAIA-2; original English items from UCSF MAIA-2 (2018)",
      "citation": "Mehling WE et al. (2018). PLoS ONE 13(12): e0208034. doi:10.1371/journal.pone.0208034. Rogowska AM, Tataruch R, Klimowska K (2023). Scientific Reports 13:21270. doi:10.1038/s41598-023-48536-0.",
      "permission": "MAIA ©2018 University of California San Francisco; official permission terms permit use without charge or written permission, require attribution and identify modifications. Published 2023 selection article CC BY 4.0. No new item modifications or translations. Reproduces the published selection from the original English MAIA-2; no claim of independently validated English short-form administration.",
      "reviewedAt": "2026-12-05",
      "scoringUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10693589/#Tab4",
      "permissionUrl": "https://osher.ucsf.edu/sites/osher.ucsf.edu/files/inline-files/MAIA2%202018.05.27.pdf",
      "interpretation": "Eight separate descriptive subscale sums (0–15), following the ranges in Table 4 of the 2023 study; original item IDs per Table 3, reverse items 6,9,10,11,12,15 as in UCSF key. A sum is three times the corresponding three-item mean. No overall score, percentile, clinical cutoff, or objective interoception accuracy. Short form studied in a Polish nonclinical sample; Noticing reliability was below .70. English selected items are not a newly validated adaptation.",
      "translationSourceDefinitionId": "a4b6a1c9-78de-4c57-a98b-52dd2e9f8190",
      "translationSourceContentHash": "sha256:d71fbd1aa17fb30ec4481dd81b51114255931f1618c9c4a5e7887b9cec0d0e22",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "author-notification-and-short-form-review",
        "source": "https://dev.osher.ucsf.edu/research/maia",
        "detail": "UCSF permits identified adaptations and asks for a copy of translations. Confirm exact 24-item selection and existing RU/ES forms; notify author before release. No validation claim."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.brief_maia2.noticing",
          "max": 15,
          "min": 0,
          "items": [
            "brief-maia2.02",
            "brief-maia2.03",
            "brief-maia2.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Noticing"
        },
        {
          "key": "trait.brief_maia2.not_distracting",
          "max": 15,
          "min": 0,
          "items": [
            "brief-maia2.06",
            "brief-maia2.09",
            "brief-maia2.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "brief-maia2.06",
            "brief-maia2.09",
            "brief-maia2.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Not-Distracting"
        },
        {
          "key": "trait.brief_maia2.not_worrying",
          "max": 15,
          "min": 0,
          "items": [
            "brief-maia2.11",
            "brief-maia2.12",
            "brief-maia2.15"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "brief-maia2.11",
            "brief-maia2.12",
            "brief-maia2.15"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Not-Worrying"
        },
        {
          "key": "trait.brief_maia2.attention_regulation",
          "max": 15,
          "min": 0,
          "items": [
            "brief-maia2.17",
            "brief-maia2.19",
            "brief-maia2.20"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Attention Regulation"
        },
        {
          "key": "trait.brief_maia2.emotional_awareness",
          "max": 15,
          "min": 0,
          "items": [
            "brief-maia2.25",
            "brief-maia2.26",
            "brief-maia2.27"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Emotional Awareness"
        },
        {
          "key": "trait.brief_maia2.self_regulation",
          "max": 15,
          "min": 0,
          "items": [
            "brief-maia2.29",
            "brief-maia2.30",
            "brief-maia2.31"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Self-Regulation"
        },
        {
          "key": "trait.brief_maia2.body_listening",
          "max": 15,
          "min": 0,
          "items": [
            "brief-maia2.32",
            "brief-maia2.33",
            "brief-maia2.34"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Body Listening"
        },
        {
          "key": "trait.brief_maia2.trusting",
          "max": 15,
          "min": 0,
          "items": [
            "brief-maia2.35",
            "brief-maia2.36",
            "brief-maia2.37"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Trusting"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "brief-maia2.02",
        "text": "Я замечаю, когда мне некомфортно в теле.",
        "required": true
      },
      {
        "id": "brief-maia2.03",
        "text": "Я замечаю, в каких частях тела мне комфортно.",
        "required": true
      },
      {
        "id": "brief-maia2.04",
        "text": "Я замечаю изменения своего дыхания, например когда оно замедляется или ускоряется.",
        "required": true
      },
      {
        "id": "brief-maia2.06",
        "text": "Я отвлекаюсь от ощущений дискомфорта.",
        "required": true
      },
      {
        "id": "brief-maia2.09",
        "text": "Я отгоняю ощущения дискомфорта, сосредоточиваясь на чём-то другом.",
        "required": true
      },
      {
        "id": "brief-maia2.10",
        "text": "Когда я испытываю неприятные телесные ощущения, я занимаю себя чем-то другим, чтобы не чувствовать их.",
        "required": true
      },
      {
        "id": "brief-maia2.11",
        "text": "Когда я чувствую физическую боль, я расстраиваюсь.",
        "required": true
      },
      {
        "id": "brief-maia2.12",
        "text": "Если я испытываю какой-либо дискомфорт, я начинаю беспокоиться, что что-то не так.",
        "required": true
      },
      {
        "id": "brief-maia2.15",
        "text": "Когда я испытываю дискомфорт или боль, я не могу перестать об этом думать.",
        "required": true
      },
      {
        "id": "brief-maia2.17",
        "text": "Я могу сохранять внимание к внутренним телесным ощущениям даже тогда, когда вокруг меня многое происходит.",
        "required": true
      },
      {
        "id": "brief-maia2.19",
        "text": "Я могу вернуть внимание к своему телу, если отвлекаюсь.",
        "required": true
      },
      {
        "id": "brief-maia2.20",
        "text": "Я могу переключить внимание с мыслей на ощущения своего тела.",
        "required": true
      },
      {
        "id": "brief-maia2.25",
        "text": "Я замечаю, что после спокойного переживания моё тело ощущается иначе.",
        "required": true
      },
      {
        "id": "brief-maia2.26",
        "text": "Я замечаю, что моё дыхание становится свободным и лёгким, когда мне комфортно.",
        "required": true
      },
      {
        "id": "brief-maia2.27",
        "text": "Я замечаю, как меняется моё тело, когда я испытываю счастье или радость.",
        "required": true
      },
      {
        "id": "brief-maia2.29",
        "text": "Когда я направляю внимание на своё тело, я ощущаю спокойствие.",
        "required": true
      },
      {
        "id": "brief-maia2.30",
        "text": "Я могу использовать своё дыхание для уменьшения напряжения.",
        "required": true
      },
      {
        "id": "brief-maia2.31",
        "text": "Когда я погружён(-а) в мысли, я могу успокоить ум, сосредоточившись на теле или дыхании.",
        "required": true
      },
      {
        "id": "brief-maia2.32",
        "text": "Я прислушиваюсь к информации, которую моё тело даёт о моём эмоциональном состоянии.",
        "required": true
      },
      {
        "id": "brief-maia2.33",
        "text": "Когда я расстроен(-а), я уделяю время исследованию своих телесных ощущений.",
        "required": true
      },
      {
        "id": "brief-maia2.34",
        "text": "Я прислушиваюсь к своему телу, чтобы понять, что делать.",
        "required": true
      },
      {
        "id": "brief-maia2.35",
        "text": "Я чувствую себя в своём теле как дома.",
        "required": true
      },
      {
        "id": "brief-maia2.36",
        "text": "Я чувствую, что моё тело — безопасное место.",
        "required": true
      },
      {
        "id": "brief-maia2.37",
        "text": "Я доверяю своим телесным ощущениям.",
        "required": true
      }
    ],
    "timeframe": "general-daily-life",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Никогда",
      "1",
      "2",
      "3",
      "4",
      "Всегда"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:ed1d11c9f90fcf4179fb6a6b642ee6bb497dbc8247022f5bbe755c6fe609ff42"
  },
  {
    "id": "ff10d904-3861-8034-b981-4e9472fffdb0",
    "key": "cdc-hrqol-4",
    "title": "Дни здоровья (CDC HRQOL-4)",
    "source": {
      "url": "https://archive.cdc.gov/www_cdc_gov/hrqol/hrqol14_measure.htm",
      "notes": "The general health rating and physically/mentally unhealthy days are distinct variables; unhealthy-days index is capped at 30. CDC optional skip rule: if both unhealthy-day values are zero, activity limitation days should be zero.",
      "title": "CDC Healthy Days Core Module (HRQOL-4)",
      "citation": "Centers for Disease Control and Prevention. Measuring Healthy Days: Population Assessment of Health-Related Quality of Life. 2000.",
      "methodUrl": "https://archive.cdc.gov/www_cdc_gov/hrqol/methods_measures.htm",
      "permission": "us-federal-public-domain",
      "reviewedAt": "2026-10-08",
      "nonDiagnostic": true,
      "translationSourceDefinitionId": "806b0b4d-3bf2-56bd-ad80-d3f6e4fb7341",
      "translationSourceContentHash": "sha256:b628fbdf99ec2869b353c7098bd600f90ad31c3cd8d23a079936bb23d804b875",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://archive.cdc.gov/www_cdc_gov/hrqol/hrqol14_measure.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "function.hrqol4.general_health",
          "max": 5,
          "min": 1,
          "items": [
            "hrqol4.01"
          ],
          "method": "value",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "function",
          "sourceConstruct": "Self-rated general health (1 excellent; 5 poor)"
        },
        {
          "key": "symptoms.hrqol4.physically_unhealthy_days",
          "max": 30,
          "min": 0,
          "items": [
            "hrqol4.02"
          ],
          "method": "value",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Physically unhealthy days in past 30 days"
        },
        {
          "key": "symptoms.hrqol4.mentally_unhealthy_days",
          "max": 30,
          "min": 0,
          "items": [
            "hrqol4.03"
          ],
          "method": "value",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Mentally unhealthy days in past 30 days"
        },
        {
          "key": "function.hrqol4.activity_limitation_days",
          "max": 30,
          "min": 0,
          "items": [
            "hrqol4.04"
          ],
          "method": "value",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "function",
          "sourceConstruct": "Days health limited usual activities"
        },
        {
          "cap": 30,
          "key": "symptoms.hrqol4.unhealthy_days_index",
          "max": 30,
          "min": 0,
          "items": [
            "hrqol4.02",
            "hrqol4.03"
          ],
          "method": "capped_sum",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "symptoms",
          "sourceConstruct": "CDC unhealthy days summary (capped at 30)"
        },
        {
          "cap": 30,
          "key": "resources.hrqol4.healthy_days_index",
          "max": 30,
          "min": 0,
          "items": [
            "hrqol4.02",
            "hrqol4.03"
          ],
          "method": "healthy_days",
          "direction": "higher-reported-resource",
          "dimensionClass": "resources",
          "sourceConstruct": "CDC healthy days summary (30 minus unhealthy days)"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "hrqol4.01",
        "max": 5,
        "min": 1,
        "text": "Как бы вы оценили своё здоровье в целом?",
        "required": true,
        "responseAnchors": [
          "Отличное",
          "Очень хорошее",
          "Хорошее",
          "Удовлетворительное",
          "Плохое"
        ]
      },
      {
        "id": "hrqol4.02",
        "max": 30,
        "min": 0,
        "text": "Теперь подумайте о своём физическом здоровье, включая физические заболевания и травмы: в течение скольких дней за последние 30 дней ваше физическое здоровье было неблагополучным?",
        "required": true,
        "inputType": "day-count"
      },
      {
        "id": "hrqol4.03",
        "max": 30,
        "min": 0,
        "text": "Теперь подумайте о своём психическом здоровье, включая стресс, подавленность и эмоциональные проблемы: в течение скольких дней за последние 30 дней ваше психическое здоровье было неблагополучным?",
        "required": true,
        "inputType": "day-count"
      },
      {
        "id": "hrqol4.04",
        "max": 30,
        "min": 0,
        "text": "Примерно в течение скольких дней за последние 30 дней плохое физическое или психическое здоровье мешало вам заниматься обычными делами, например уходом за собой, работой или отдыхом?",
        "required": true,
        "inputType": "day-count"
      }
    ],
    "timeframe": "past-30-days",
    "scoringKey": "configured",
    "answerScale": {
      "max": 30,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:b00d8616d965aeb5e3641a35613d8fcf11894afa43a9344bd4fa13aac72f03e8"
  },
  {
    "id": "318f60e7-e25f-83e9-89d3-27ec93f92128",
    "key": "ipip-via-r-capacity-for-love-4",
    "title": "Способность любить (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "ac69dd83-0fa4-5ffd-ae46-f86e48edd369",
      "translationSourceContentHash": "sha256:666d2327041564f4036e9f47475f4c15b904894de3db7ad7a5b20f21e965ace7",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.capacity_for_love",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_capacity_for_love_4.01",
            "viar.ipip_via_r_capacity_for_love_4.02",
            "viar.ipip_via_r_capacity_for_love_4.03",
            "viar.ipip_via_r_capacity_for_love_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_capacity_for_love_4.03",
            "viar.ipip_via_r_capacity_for_love_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Capacity for love"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_capacity_for_love_4.01",
        "text": "Я знаю, что в моей жизни есть люди, которые заботятся обо мне так же, как о себе.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_capacity_for_love_4.02",
        "text": "Я могу выражать любовь к другому человеку.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_capacity_for_love_4.03",
        "text": "Мне нелегко делиться своими чувствами с другими.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_capacity_for_love_4.04",
        "text": "Мне трудно принимать любовь от кого бы то ни было.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:72f865c502c69c68da8ab2b30bbf87635dd5d61a23ab2d1cdb2cd196b115043d"
  },
  {
    "id": "725f094d-a842-8f3d-b13d-8f069f12207d",
    "key": "ipip-positive-expressivity-9",
    "title": "Выражение положительных эмоций (IPIP)",
    "source": {
      "url": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
      "title": "International Personality Item Pool — Positive Expressivity",
      "citation": "Barchard (2001), IPIP scales measuring seven components potentially related to emotional intelligence; implemented form: individual expressivity scale only.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newEmotionalIntelligenceTable.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate more self-reported expression of positive feelings. Expressiveness is not necessarily better, and preferences about touch, culture, accessibility and consent matter. This is not a total emotional intelligence or relationship-quality score.",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationSourceDefinitionId": "894265db-986a-5181-aaf5-ec3b8a9d08b3",
      "translationSourceContentHash": "sha256:0bc1fa7a3633aac901eebbd7546cfd719b4198545a51dac433ba1a63e458999d",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.positive_expressivity",
          "max": 45,
          "min": 9,
          "items": [
            "ipip-positive-expressivity-9.01",
            "ipip-positive-expressivity-9.02",
            "ipip-positive-expressivity-9.03",
            "ipip-positive-expressivity-9.04",
            "ipip-positive-expressivity-9.05",
            "ipip-positive-expressivity-9.06",
            "ipip-positive-expressivity-9.07",
            "ipip-positive-expressivity-9.08",
            "ipip-positive-expressivity-9.09"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-positive-expressivity-9.07",
            "ipip-positive-expressivity-9.08",
            "ipip-positive-expressivity-9.09"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Positive Expressivity"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-positive-expressivity-9.01",
        "text": "Я выражаю свою нежность физически.",
        "required": true
      },
      {
        "id": "ipip-positive-expressivity-9.02",
        "text": "Я смеюсь вслух, если что-то смешное.",
        "required": true
      },
      {
        "id": "ipip-positive-expressivity-9.03",
        "text": "Я выражаю свою радость по-детски.",
        "required": true
      },
      {
        "id": "ipip-positive-expressivity-9.04",
        "text": "Иногда я смеюсь вслух, когда читаю или смотрю телевизор.",
        "required": true
      },
      {
        "id": "ipip-positive-expressivity-9.05",
        "text": "Я обнимаю близких друзей.",
        "required": true
      },
      {
        "id": "ipip-positive-expressivity-9.06",
        "text": "Я показываю свои чувства, когда счастлив(-а).",
        "required": true
      },
      {
        "id": "ipip-positive-expressivity-9.07",
        "text": "Мне трудно показать людям, что они мне небезразличны.",
        "required": true
      },
      {
        "id": "ipip-positive-expressivity-9.08",
        "text": "Мне трудно проявлять нежность.",
        "required": true
      },
      {
        "id": "ipip-positive-expressivity-9.09",
        "text": "Я держу свои радостные чувства при себе.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:4fb0e69d6ccd13375ee21916ae1300ebc811b67a9bdf2f5b09a6410dcaf00711"
  },
  {
    "id": "5af21ebb-58ec-8e5a-b339-68dd046eadf2",
    "key": "mspss",
    "title": "Воспринимаемая социальная поддержка (MSPSS)",
    "source": {
      "url": "https://gzimet.wixsite.com/mspss",
      "title": "Multidimensional Scale of Perceived Social Support (MSPSS)",
      "citation": "Zimet GD, Dahlem NW, Zimet SG, Farley GK. Journal of Personality Assessment. 1988;52:30-41.",
      "permission": "free-to-use-with-citation",
      "retrievedAt": "2026-10-06",
      "translationSourceDefinitionId": "dad93d2a-d4b3-570c-baa1-f509e854a542",
      "translationSourceContentHash": "sha256:8be799e2ccc49824968be3f56cd9200cd881a2c19276754b4bc7c85c025a8fbc",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "compare-existing-author-translation",
        "source": "https://gzimet.wixsite.com/mspss",
        "detail": "Free use with attribution; author lists existing translations. Compare approved forms and do not claim linguistic validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "resources.mspss.significant_other",
          "max": 7,
          "min": 1,
          "items": [
            "mspss.01",
            "mspss.02",
            "mspss.05",
            "mspss.10"
          ],
          "method": "mean",
          "direction": "higher-reported-resource",
          "dimensionClass": "resources",
          "sourceConstruct": "Significant-other support"
        },
        {
          "key": "resources.mspss.family",
          "max": 7,
          "min": 1,
          "items": [
            "mspss.03",
            "mspss.04",
            "mspss.08",
            "mspss.11"
          ],
          "method": "mean",
          "direction": "higher-reported-resource",
          "dimensionClass": "resources",
          "sourceConstruct": "Family support"
        },
        {
          "key": "resources.mspss.friends",
          "max": 7,
          "min": 1,
          "items": [
            "mspss.06",
            "mspss.07",
            "mspss.09",
            "mspss.12"
          ],
          "method": "mean",
          "direction": "higher-reported-resource",
          "dimensionClass": "resources",
          "sourceConstruct": "Friends support"
        },
        {
          "key": "resources.mspss.overall",
          "max": 7,
          "min": 1,
          "items": [
            "mspss.01",
            "mspss.02",
            "mspss.03",
            "mspss.04",
            "mspss.05",
            "mspss.06",
            "mspss.07",
            "mspss.08",
            "mspss.09",
            "mspss.10",
            "mspss.11",
            "mspss.12"
          ],
          "method": "mean",
          "direction": "higher-reported-resource",
          "dimensionClass": "resources",
          "sourceConstruct": "Overall perceived social support"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "mspss.01",
        "text": "Есть особенный человек, который рядом, когда мне нужна помощь.",
        "required": true
      },
      {
        "id": "mspss.02",
        "text": "Есть особенный человек, с которым я могу делиться радостями и печалями.",
        "required": true
      },
      {
        "id": "mspss.03",
        "text": "Моя семья действительно старается помочь мне.",
        "required": true
      },
      {
        "id": "mspss.04",
        "text": "Я получаю необходимую эмоциональную помощь и поддержку от своей семьи.",
        "required": true
      },
      {
        "id": "mspss.05",
        "text": "В моей жизни есть особенный человек, который служит для меня настоящим источником утешения.",
        "required": true
      },
      {
        "id": "mspss.06",
        "text": "Мои друзья действительно стараются помочь мне.",
        "required": true
      },
      {
        "id": "mspss.07",
        "text": "Я могу рассчитывать на друзей, когда дела идут плохо.",
        "required": true
      },
      {
        "id": "mspss.08",
        "text": "Я могу говорить о своих проблемах с семьёй.",
        "required": true
      },
      {
        "id": "mspss.09",
        "text": "У меня есть друзья, с которыми я могу делиться радостями и печалями.",
        "required": true
      },
      {
        "id": "mspss.10",
        "text": "В моей жизни есть особенный человек, которому небезразличны мои чувства.",
        "required": true
      },
      {
        "id": "mspss.11",
        "text": "Моя семья готова помогать мне принимать решения.",
        "required": true
      },
      {
        "id": "mspss.12",
        "text": "Я могу говорить о своих проблемах с друзьями.",
        "required": true
      }
    ],
    "timeframe": "general",
    "scoringKey": "configured",
    "answerScale": {
      "max": 7,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Категорически не согласен(-на)",
      "Решительно не согласен(-на)",
      "Скорее не согласен(-на)",
      "Нейтрально",
      "Скорее согласен(-на)",
      "Решительно согласен(-на)",
      "Полностью согласен(-на)"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:f9ce2caff4949ff4c2734937b24cf0ab40ff39b035946be892983d91d71c1bfa"
  },
  {
    "id": "2ea9404a-7749-809e-a831-aaf056f5c699",
    "key": "ipip-via-r-social-intelligence-4",
    "title": "Социальная и эмоциональная осознанность (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "c1d1b8f4-7e06-53e2-a5f8-539874959f6d",
      "translationSourceContentHash": "sha256:c8287dd0a258e65d78008fe4a8750e2a9bb15f106b7e1fb97a486c3004dc2afc",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.social_intelligence",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_social_intelligence_4.01",
            "viar.ipip_via_r_social_intelligence_4.02",
            "viar.ipip_via_r_social_intelligence_4.03",
            "viar.ipip_via_r_social_intelligence_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_social_intelligence_4.03",
            "viar.ipip_via_r_social_intelligence_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Social / emotional awareness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_social_intelligence_4.01",
        "text": "Я хорошо чувствую, что испытывают другие.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_social_intelligence_4.02",
        "text": "Я знаю, что сказать, чтобы людям стало хорошо.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_social_intelligence_4.03",
        "text": "Я не знаю, как вести себя в новой социальной ситуации.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_social_intelligence_4.04",
        "text": "Мне трудно предугадать, как отреагируют другие.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:5d5bf97cd40a6879f15a26ffdb0a1193843cf328796186c477f3f198b1172db6"
  },
  {
    "id": "c5c66f4b-c397-87e7-80ba-b158386a5fa2",
    "key": "ipip-via-r-fairness-4",
    "title": "Справедливость (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "25d4624c-2830-5180-adfc-a35c3215c638",
      "translationSourceContentHash": "sha256:22a111567e40a9aad6f40562fc4a9c993d262274d845933f72e960ddfe8d1b41",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.fairness",
          "max": 5,
          "min": 1,
          "items": [
            "via.fairness.01",
            "via.fairness.02",
            "via.fairness.03",
            "via.fairness.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.fairness.03",
            "via.fairness.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Fairness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.fairness.01",
        "text": "Я отношусь ко всем людям одинаково.",
        "required": true
      },
      {
        "id": "via.fairness.02",
        "text": "Я считаю, что права каждого одинаково важны.",
        "required": true
      },
      {
        "id": "via.fairness.03",
        "text": "Я пользуюсь другими людьми в своих интересах.",
        "required": true
      },
      {
        "id": "via.fairness.04",
        "text": "Я отношусь к людям иначе, если они мне не нравятся.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:963465e01da8994bc8b95029f091fec328f1a37aba5682a1ca8d0693cb78cda8"
  },
  {
    "id": "a273eded-a503-896a-be5b-1c2db5d1ee2a",
    "key": "ipip-aspect-assertiveness-10",
    "title": "Ассертивность (BFAS)",
    "source": {
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "title": "DeYoung, Quilty and Peterson (2007), BFAS Assertiveness grouped scoring key",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93(5), 880–896. doi:10.1037/0022-3514.93.5.880.",
      "permission": "Author laboratory explicitly places the BFAS in the public domain. Source footnote d: item 7 is a reverse-worded BFI item in the published BFAS, not an IPIP-origin item. Preserve as the BFAS author item; do not claim rights to the full BFI.",
      "reviewedAt": "2026-12-06",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "permissionUrl": "https://deyoung.psych.umn.edu/research",
      "interpretation": "Ten original grouped BFAS items, six positive and four negative; mean 1–5 of keyed responses (sum 10–50 divided by 10). Descriptive standalone aspect, not independently validated as a separate test, not the four-item IPIP-NEO facet or full BFAS-100.",
      "translationSourceDefinitionId": "8be9c7c3-f82b-440c-b3fb-073075fc5d08",
      "translationSourceContentHash": "sha256:0670dba0d23a348ff0b7d66dd5312c3a41ffcc2ed6ffeae42bab182432808b9b",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://deyoung.psych.umn.edu/research",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.assertiveness",
          "max": 5,
          "min": 1,
          "items": [
            "bfas.assertiveness.01",
            "bfas.assertiveness.02",
            "bfas.assertiveness.03",
            "bfas.assertiveness.04",
            "bfas.assertiveness.05",
            "bfas.assertiveness.06",
            "bfas.assertiveness.07",
            "bfas.assertiveness.08",
            "bfas.assertiveness.09",
            "bfas.assertiveness.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.assertiveness.07",
            "bfas.assertiveness.08",
            "bfas.assertiveness.09",
            "bfas.assertiveness.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Assertiveness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "bfas.assertiveness.01",
        "text": "Я беру руководство на себя.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.02",
        "text": "У меня сильный характер.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.03",
        "text": "Я знаю, как увлечь людей.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.04",
        "text": "Я считаю себя хорошим лидером.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.05",
        "text": "Я могу убедить других сделать что-либо.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.06",
        "text": "Я действую первым(-ой).",
        "required": true
      },
      {
        "id": "bfas.assertiveness.07",
        "text": "У меня нет ассертивного характера.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.08",
        "text": "Мне не хватает способности влиять на людей.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.09",
        "text": "Я жду, пока другие возьмут на себя руководство.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.10",
        "text": "Я сдерживаю высказывание своих мнений.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:b4c44ca72a5c8c2cda7ffaad3112fe7a6591814685d583a879c8ca28f6ed4dac"
  },
  {
    "id": "a8b0f673-7efe-8c1a-b3de-f3bc0bbb272b",
    "key": "ipip-negative-expressivity-10",
    "title": "Выражение отрицательных эмоций (IPIP)",
    "source": {
      "url": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
      "title": "International Personality Item Pool — Negative Expressivity",
      "citation": "Barchard (2001), IPIP scales measuring seven components potentially related to emotional intelligence; implemented form: individual expressivity scale only.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newEmotionalIntelligenceTable.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate more self-reported expression of negative feelings according to this exact IPIP key. Expression is not automatically healthier or harmful, and this is not an aggression, emotional intelligence or emotion-regulation ability score.",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationSourceDefinitionId": "15a996b5-1b78-5b97-afb2-b1c9ef2078b1",
      "translationSourceContentHash": "sha256:67982ec12cbd3608b12a25f900cda30916824da0f06b40e547ed4d7a22377021",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.negative_expressivity",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-negative-expressivity-10.01",
            "ipip-negative-expressivity-10.02",
            "ipip-negative-expressivity-10.03",
            "ipip-negative-expressivity-10.04",
            "ipip-negative-expressivity-10.05",
            "ipip-negative-expressivity-10.06",
            "ipip-negative-expressivity-10.07",
            "ipip-negative-expressivity-10.08",
            "ipip-negative-expressivity-10.09",
            "ipip-negative-expressivity-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-negative-expressivity-10.06",
            "ipip-negative-expressivity-10.07",
            "ipip-negative-expressivity-10.08",
            "ipip-negative-expressivity-10.09",
            "ipip-negative-expressivity-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Negative Expressivity"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-negative-expressivity-10.01",
        "text": "Я кричу или воплю, когда злюсь.",
        "required": true
      },
      {
        "id": "ipip-negative-expressivity-10.02",
        "text": "Когда случается что-то плохое, я не могу скрыть, что расстроен(-а).",
        "required": true
      },
      {
        "id": "ipip-negative-expressivity-10.03",
        "text": "Я показываю свой страх.",
        "required": true
      },
      {
        "id": "ipip-negative-expressivity-10.04",
        "text": "Я подозреваю, что выражение моего лица выдаёт меня, когда мне грустно.",
        "required": true
      },
      {
        "id": "ipip-negative-expressivity-10.05",
        "text": "Я показываю свою печаль.",
        "required": true
      },
      {
        "id": "ipip-negative-expressivity-10.06",
        "text": "Я держу свои чувства при себе, независимо от того, насколько несчастным(-ой) себя чувствую.",
        "required": true
      },
      {
        "id": "ipip-negative-expressivity-10.07",
        "text": "Мне трудно показать людям, что я на них злюсь.",
        "required": true
      },
      {
        "id": "ipip-negative-expressivity-10.08",
        "text": "Я держу свои чувства при себе, независимо от того, насколько мне страшно.",
        "required": true
      },
      {
        "id": "ipip-negative-expressivity-10.09",
        "text": "Я редко показываю свой гнев.",
        "required": true
      },
      {
        "id": "ipip-negative-expressivity-10.10",
        "text": "Мне хотелось бы легче проявлять свои отрицательные чувства.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:eb82540b68df61e8375c3f082b5f894eda8405059c096f4581c3d120d495e784"
  },
  {
    "id": "826443fc-9e18-8894-b7b5-4b934c09e486",
    "key": "ipip-via-r-forgiveness-4",
    "title": "Прощение (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "4599d220-c3c1-5a32-acbb-3fce95d4bb4c",
      "translationSourceContentHash": "sha256:8e7c130cd2eebf63ed2f63a1a618649c62023b61295be76928ae6d5fbf329828",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.forgiveness",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_forgiveness_4.01",
            "viar.ipip_via_r_forgiveness_4.02",
            "viar.ipip_via_r_forgiveness_4.03",
            "viar.ipip_via_r_forgiveness_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_forgiveness_4.03",
            "viar.ipip_via_r_forgiveness_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Forgiveness / mercy"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_forgiveness_4.01",
        "text": "Я стараюсь отвечать с пониманием, когда кто-то плохо ко мне относится.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_forgiveness_4.02",
        "text": "Я позволяю другим начать с чистого листа.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_forgiveness_4.03",
        "text": "Я таю обиды.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_forgiveness_4.04",
        "text": "Мне трудно прощать других.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:385669b6a4de09610dd425b1cb8423645c6b4f35b14adbe0ca735c47c75fde82"
  },
  {
    "id": "b6d07db1-5eb0-8008-b0f8-9996aa3e1e15",
    "key": "gse-10",
    "title": "Общая самоэффективность (GSE)",
    "source": {
      "url": "https://userpage.fu-berlin.de/~health/engscal.htm",
      "title": "Schwarzer and Jerusalem (1995), official English GSE appendix",
      "citation": "Schwarzer, R., & Jerusalem, M. (1995). Generalized Self-Efficacy scale. In J. Weinman, S. Wright, & M. Johnston (Eds.), Measures in health psychology: A user's portfolio. Causal and control beliefs (pp. 35–37). Windsor, UK: NFER-NELSON.",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "permission": "CC BY 4.0, author grant to OpenScales dated 17 June 2026; attribution required. Licensed OpenScales encoding reconciled to the official 1995 English appendix (items 2,3,5,8,9,10 and response anchor 2 restored to author wording). No claim of cross-language equivalence.",
      "reviewedAt": "2026-12-06",
      "scoringUrl": "https://userpage.fu-berlin.de/~health/engscal.htm",
      "permissionUrl": "https://github.com/stmueller/OpenScales/blob/main/permissions/schwarzer_june172026.pdf",
      "interpretation": "Ten source-English items, sum 10–40, no reversals. Perceived coping confidence, not actual competence, diagnosis or a population norm.",
      "encodingAttribution": "OpenScales Project, Shane T. Mueller, https://github.com/stmueller/OpenScales/blob/main/scales/openscales/GSE/GSE.osd; source blob 47f797c577cafbbc2ebc98c4ef4d4b465394bce0. HH restored the official English wording and converted the encoding.",
      "translationSourceDefinitionId": "6b3e1ac6-397d-48a9-bfcd-29afec6f0410",
      "translationSourceContentHash": "sha256:77ecb7aa044ba29f753c1feb59a1792d9286007cccbcc0baede46413b0842406",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "compare-existing-author-translation",
        "source": "https://userpage.fu-berlin.de/~health/engscal.htm",
        "detail": "CC BY 4.0 source provenance retained; compare existing author language forms; no cross-language equivalence claim."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "resources.gse.self_efficacy",
          "max": 40,
          "min": 10,
          "items": [
            "gse1",
            "gse2",
            "gse3",
            "gse4",
            "gse5",
            "gse6",
            "gse7",
            "gse8",
            "gse9",
            "gse10"
          ],
          "method": "sum",
          "direction": "higher-reported-resource",
          "reverseItems": [],
          "dimensionClass": "resources",
          "sourceConstruct": "General self-efficacy"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "gse1",
        "text": "Я всегда могу справиться с трудными проблемами, если приложу достаточно усилий.",
        "required": true
      },
      {
        "id": "gse2",
        "text": "Если кто-то мне противодействует, я могу найти средства и способы получить то, чего хочу.",
        "required": true
      },
      {
        "id": "gse3",
        "text": "Мне легко придерживаться своих намерений и достигать своих целей.",
        "required": true
      },
      {
        "id": "gse4",
        "text": "Я уверен(-а), что могу эффективно справляться с неожиданными событиями.",
        "required": true
      },
      {
        "id": "gse5",
        "text": "Благодаря своей находчивости я знаю, как действовать в непредвиденных ситуациях.",
        "required": true
      },
      {
        "id": "gse6",
        "text": "Я могу решить большинство проблем, если приложу необходимые усилия.",
        "required": true
      },
      {
        "id": "gse7",
        "text": "Сталкиваясь с трудностями, я могу сохранять спокойствие, потому что могу полагаться на свои способности справляться с ними.",
        "required": true
      },
      {
        "id": "gse8",
        "text": "Когда я сталкиваюсь с проблемой, я обычно могу найти несколько решений.",
        "required": true
      },
      {
        "id": "gse9",
        "text": "Если я оказываюсь в затруднении, обычно я могу придумать решение.",
        "required": true
      },
      {
        "id": "gse10",
        "text": "Обычно я могу справиться со всем, что встречается на моём пути.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 4,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем неверно",
      "Едва ли верно",
      "Умеренно верно",
      "Полностью верно"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:25369cddd0c52d8f07e4e3ab94e21d5695fa6983d7935b0cda56994e50725528"
  },
  {
    "id": "30357976-8afe-8699-b617-7a8dec2271fc",
    "key": "ipip-aspect-withdrawal-10",
    "title": "Склонность к отстранению (BFAS)",
    "source": {
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "title": "IPIP item sets of the Big Five Aspects Scales (BFAS)",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93, 880–896.",
      "permission": "Public-domain IPIP items; only aspect sets containing no items explicitly flagged as outside-IPIP-origin on the BFAS source page.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "One original-English 10-item aspect scored descriptively (mean 1–5). No clinical cutoff or diagnosis.",
      "translationSourceDefinitionId": "47f0cced-c738-560f-a260-f5c93c17042c",
      "translationSourceContentHash": "sha256:fd781447ecae0ac836db3c84281ce92fa880f1a9bf9954769de0a8876def884d",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.withdrawal",
          "max": 5,
          "min": 1,
          "items": [
            "bfas.ipip_aspect_withdrawal_10.01",
            "bfas.ipip_aspect_withdrawal_10.02",
            "bfas.ipip_aspect_withdrawal_10.03",
            "bfas.ipip_aspect_withdrawal_10.04",
            "bfas.ipip_aspect_withdrawal_10.05",
            "bfas.ipip_aspect_withdrawal_10.06",
            "bfas.ipip_aspect_withdrawal_10.07",
            "bfas.ipip_aspect_withdrawal_10.08",
            "bfas.ipip_aspect_withdrawal_10.09",
            "bfas.ipip_aspect_withdrawal_10.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.ipip_aspect_withdrawal_10.07",
            "bfas.ipip_aspect_withdrawal_10.08",
            "bfas.ipip_aspect_withdrawal_10.09",
            "bfas.ipip_aspect_withdrawal_10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Tendency toward withdrawal"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "bfas.ipip_aspect_withdrawal_10.01",
        "text": "Меня одолевают сомнения по разным поводам.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_withdrawal_10.02",
        "text": "Я легко ощущаю угрозу.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_withdrawal_10.03",
        "text": "Я беспокоюсь по разным поводам.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_withdrawal_10.04",
        "text": "Я легко теряю присутствие духа.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_withdrawal_10.05",
        "text": "События легко захлёстывают меня.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_withdrawal_10.06",
        "text": "Я боюсь многого.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_withdrawal_10.07",
        "text": "Я редко чувствую уныние.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_withdrawal_10.08",
        "text": "Мне комфортно с самим(-ой) собой.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_withdrawal_10.09",
        "text": "Я редко чувствую подавленность.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_withdrawal_10.10",
        "text": "Меня нелегко смутить.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:3117471343ec62cc5b1e2a589be2962d592a2a8f95bc8c925195f41da61bcf9f"
  },
  {
    "id": "50adcf87-68a4-800a-8bff-42750cf74ede",
    "key": "ipip-emotion-decision-making-9",
    "title": "Решения на основе эмоций (IPIP)",
    "source": {
      "url": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
      "title": "IPIP: Barchard (2001), components related to Emotional Intelligence",
      "citation": "Barchard, K. A. (2001). Seven components potentially related to emotional intelligence, as published in the IPIP scale keys.",
      "permission": "Public-domain original IPIP scales; commercial and non-commercial use explicitly permitted.",
      "reviewedAt": "2026-10-19",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "nonDiagnostic": true,
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "A self-description trait sum; higher is not inherently healthier. Do not label clinical ability, percentile or diagnosis.",
      "translationSourceDefinitionId": "13deba1e-e350-5593-85c7-30f2c9815cbd",
      "translationSourceContentHash": "sha256:85ba815ae4a2a57da10a5fbf0136fc0bbfbe0e5a32fc3011fe8ef0a34003d35b",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.emotion_based_decision_making",
          "max": 45,
          "min": 9,
          "items": [
            "ipip-emotion-decision-making-9.01",
            "ipip-emotion-decision-making-9.02",
            "ipip-emotion-decision-making-9.03",
            "ipip-emotion-decision-making-9.04",
            "ipip-emotion-decision-making-9.05",
            "ipip-emotion-decision-making-9.06",
            "ipip-emotion-decision-making-9.07",
            "ipip-emotion-decision-making-9.08",
            "ipip-emotion-decision-making-9.09"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-emotion-decision-making-9.06",
            "ipip-emotion-decision-making-9.07",
            "ipip-emotion-decision-making-9.08",
            "ipip-emotion-decision-making-9.09"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Emotion-based decision-making"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-emotion-decision-making-9.01",
        "text": "При принятии важных решений я прислушиваюсь к своим чувствам.",
        "required": true
      },
      {
        "id": "ipip-emotion-decision-making-9.02",
        "text": "Я основываю свои жизненные цели на вдохновении, а не на логике.",
        "required": true
      },
      {
        "id": "ipip-emotion-decision-making-9.03",
        "text": "Я планирую свою жизнь, исходя из того, что чувствую.",
        "required": true
      },
      {
        "id": "ipip-emotion-decision-making-9.04",
        "text": "Я считаю, что эмоции задают направление жизни.",
        "required": true
      },
      {
        "id": "ipip-emotion-decision-making-9.05",
        "text": "Я прислушиваюсь к сердцу, а не к разуму.",
        "required": true
      },
      {
        "id": "ipip-emotion-decision-making-9.06",
        "text": "Я планирую свою жизнь логически.",
        "required": true
      },
      {
        "id": "ipip-emotion-decision-making-9.07",
        "text": "Я считаю, что важные решения должны основываться на логических рассуждениях.",
        "required": true
      },
      {
        "id": "ipip-emotion-decision-making-9.08",
        "text": "Я прислушиваюсь к разуму, а не к сердцу.",
        "required": true
      },
      {
        "id": "ipip-emotion-decision-making-9.09",
        "text": "Я принимаю решения на основе фактов, а не чувств.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": 90,
    "contentHash": "sha256:ec2a5de5d0f0985ee5ca8d5278fe82fafd6c370ba6972260f220ade696c6d445"
  },
  {
    "id": "5786b2f6-2421-84c7-b7f2-bd3c12213587",
    "key": "ipip-via-r-bravery-4",
    "title": "Смелость (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "c239828d-da4c-5de2-9e50-aa38fad4ad32",
      "translationSourceContentHash": "sha256:bc7261e9a3b92dcb97e1d89384f5246f1b692cf426dacaf6250bee772da4620b",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.bravery",
          "max": 5,
          "min": 1,
          "items": [
            "via.bravery.01",
            "via.bravery.02",
            "via.bravery.03",
            "via.bravery.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.bravery.03",
            "via.bravery.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Bravery and courage"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.bravery.01",
        "text": "Я неоднократно отстаивал(-а) свою позицию, сталкиваясь с сильным противодействием.",
        "required": true
      },
      {
        "id": "via.bravery.02",
        "text": "Я не колеблюсь высказывать непопулярное мнение.",
        "required": true
      },
      {
        "id": "via.bravery.03",
        "text": "Я не отстаиваю свои убеждения.",
        "required": true
      },
      {
        "id": "via.bravery.04",
        "text": "Я не высказываю свободно своё мнение, если это может привести к отрицательным последствиям.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:59d9be79d5708466e199649889c329049bd426308634ce5bb3d79a4e6af0d84e"
  },
  {
    "id": "f9fdddca-f742-80ec-92e7-67ecce6b55c8",
    "key": "ipip-locus-of-control-powerful-others-10",
    "title": "Локус контроля: влияние других (IPIP)",
    "source": {
      "url": "https://ipip.ori.org/newSingleConstructsKey.htm",
      "title": "International Personality Item Pool — Locus of Control: Powerful Others",
      "citation": "Levenson (1981), comparator cited by the IPIP single-construct table; implemented form: individual 10-item IPIP control-beliefs scale, not the original Levenson scale.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newSingleConstructs.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate stronger self-reported beliefs about control by powerful others in this IPIP item set. Scores do not establish whether a specific person or institution actually has power over your situation.",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationSourceDefinitionId": "60840db2-d128-5f62-82e5-3639499a218d",
      "translationSourceContentHash": "sha256:135162d59843a20ff512275d38966b8eac8f1bd3ded4e8ceb2a72103933bd2c8",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.locus_of_control_powerful_others",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-locus-of-control-powerful-others-10.01",
            "ipip-locus-of-control-powerful-others-10.02",
            "ipip-locus-of-control-powerful-others-10.03",
            "ipip-locus-of-control-powerful-others-10.04",
            "ipip-locus-of-control-powerful-others-10.05",
            "ipip-locus-of-control-powerful-others-10.06",
            "ipip-locus-of-control-powerful-others-10.07",
            "ipip-locus-of-control-powerful-others-10.08",
            "ipip-locus-of-control-powerful-others-10.09",
            "ipip-locus-of-control-powerful-others-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-locus-of-control-powerful-others-10.07",
            "ipip-locus-of-control-powerful-others-10.08",
            "ipip-locus-of-control-powerful-others-10.09",
            "ipip-locus-of-control-powerful-others-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Locus of Control: Powerful Others"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-locus-of-control-powerful-others-10.01",
        "text": "Я считаю, что миром управляет несколько влиятельных людей.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-powerful-others-10.02",
        "text": "Я легче вспоминаю свои неудачи, чем успехи.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-powerful-others-10.03",
        "text": "Я чувствую, что жизнь обделила меня.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-powerful-others-10.04",
        "text": "Я повсюду вижу трудности.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-powerful-others-10.05",
        "text": "Я не нравлюсь самому(-ой) себе.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-powerful-others-10.06",
        "text": "Мне кажется, что моей жизни не хватает направления.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-powerful-others-10.07",
        "text": "Мне комфортно с самим(-ой) собой.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-powerful-others-10.08",
        "text": "Я просто знаю, что добьюсь успеха.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-powerful-others-10.09",
        "text": "Мне комфортно среди людей.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-powerful-others-10.10",
        "text": "Я умею получать удовольствие от жизни.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:c8e183cb9511c27fa708e39ae1ec2399320ebdfdf8debc4773b6b74d02dbe56f"
  },
  {
    "id": "31d89a46-c880-8d89-853b-b88b149e9ceb",
    "key": "ipip-via-r-honesty-4",
    "title": "Честность и порядочность (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "706d25e1-bab7-564c-8807-f11bd01d0dca",
      "translationSourceContentHash": "sha256:556d8c7ab1afd8fe270f86ba3e0cf07c45478775ee81ad6d123e11318d28463f",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.honesty",
          "max": 5,
          "min": 1,
          "items": [
            "via.honesty.01",
            "via.honesty.02",
            "via.honesty.03",
            "via.honesty.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.honesty.03",
            "via.honesty.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Honesty and integrity"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.honesty.01",
        "text": "Мне доверяют хранить секреты.",
        "required": true
      },
      {
        "id": "via.honesty.02",
        "text": "Я выполняю свои обещания.",
        "required": true
      },
      {
        "id": "via.honesty.03",
        "text": "Я лгу, чтобы избежать неприятностей.",
        "required": true
      },
      {
        "id": "via.honesty.04",
        "text": "Я обманываю людей, которые мне доверились.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:36e6f7bb082e3b2da60012090662b69525d9f0c6f6c745cc8fe0e1acd2b3cecd"
  },
  {
    "id": "83c59812-f20f-859e-8936-9526a115ac4f",
    "key": "ipip-via-r-perspective-4",
    "title": "Мудрость и широкий взгляд (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "11ebb81e-c150-5168-a235-c8d6ac948a0f",
      "translationSourceContentHash": "sha256:ad4652676d0ce2e1890ff30917656e529fcfef800cf1269702c9e6e92dfdad3e",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.perspective",
          "max": 5,
          "min": 1,
          "items": [
            "via.perspective.01",
            "via.perspective.02",
            "via.perspective.03",
            "via.perspective.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.perspective.03",
            "via.perspective.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Perspective and wisdom"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.perspective.01",
        "text": "У меня зрелый взгляд на жизнь.",
        "required": true
      },
      {
        "id": "via.perspective.02",
        "text": "Меня считают мудрым человеком.",
        "required": true
      },
      {
        "id": "via.perspective.03",
        "text": "Мне трудно разобраться в том, что действительно важно.",
        "required": true
      },
      {
        "id": "via.perspective.04",
        "text": "Другие редко обращаются ко мне за советом.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:b11c6419fe1686eb33a2d8f5a6eab3005c6bac63f0052cbdda4280e433e35441"
  },
  {
    "id": "542fef80-b3d6-8076-82e5-8013fa2e7c4c",
    "key": "ipip-via-r-self-regulation-4",
    "title": "Саморегуляция (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "01939380-b360-5430-956d-bb2a198621cd",
      "translationSourceContentHash": "sha256:d0d166e71c1e2cf196e680b9d97a6e113bb59541d1ddedd214e993c6a1ebddf4",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.self_regulation",
          "max": 5,
          "min": 1,
          "items": [
            "via.self_regulation.01",
            "via.self_regulation.02",
            "via.self_regulation.03",
            "via.self_regulation.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.self_regulation.03",
            "via.self_regulation.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Self-regulation"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.self_regulation.01",
        "text": "Я очень дисциплинированный человек.",
        "required": true
      },
      {
        "id": "via.self_regulation.02",
        "text": "Я отказываюсь от того, что вредит мне в долгосрочной перспективе, даже если это доставляет удовольствие в данный момент.",
        "required": true
      },
      {
        "id": "via.self_regulation.03",
        "text": "Я позволяю импульсам чрезмерно тратить деньги или есть слишком много овладевать мной.",
        "required": true
      },
      {
        "id": "via.self_regulation.04",
        "text": "Я поддаюсь своим импульсам.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:1974123ab8193e6d16bbf4510a27753100e721e52f3039f1b87d53e0abbfcb81"
  },
  {
    "id": "4f5d817a-2425-803d-a880-87cbd68ae533",
    "key": "ipip-aspect-openness-10",
    "title": "Открытость опыту (BFAS)",
    "source": {
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "title": "IPIP item sets of the Big Five Aspects Scales (BFAS)",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93, 880–896.",
      "permission": "Public-domain IPIP items; only aspect sets containing no items explicitly flagged as outside-IPIP-origin on the BFAS source page.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "One original-English 10-item aspect scored descriptively (mean 1–5). No clinical cutoff or diagnosis.",
      "translationSourceDefinitionId": "0934a6ef-65e8-58ff-a897-ff021e4a863d",
      "translationSourceContentHash": "sha256:d5564f06da9690f2dbeb676a4b8aa2c19e4c2300a3930716d314f29975430838",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "bilingual-editorial-review",
        "source": "https://ipip.ori.org/newPermission.htm",
        "detail": "Forward translation only; preserve source attribution, item order and numeric scoring. No independent psychometric validation."
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.openness",
          "max": 5,
          "min": 1,
          "items": [
            "bfas.ipip_aspect_openness_10.01",
            "bfas.ipip_aspect_openness_10.02",
            "bfas.ipip_aspect_openness_10.03",
            "bfas.ipip_aspect_openness_10.04",
            "bfas.ipip_aspect_openness_10.05",
            "bfas.ipip_aspect_openness_10.06",
            "bfas.ipip_aspect_openness_10.07",
            "bfas.ipip_aspect_openness_10.08",
            "bfas.ipip_aspect_openness_10.09",
            "bfas.ipip_aspect_openness_10.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.ipip_aspect_openness_10.07",
            "bfas.ipip_aspect_openness_10.08",
            "bfas.ipip_aspect_openness_10.09",
            "bfas.ipip_aspect_openness_10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Openness to experience"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "bfas.ipip_aspect_openness_10.01",
        "text": "Я наслаждаюсь красотой природы.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_openness_10.02",
        "text": "Я верю в важность искусства.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_openness_10.03",
        "text": "Я люблю размышлять о вещах.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_openness_10.04",
        "text": "Я глубоко погружаюсь в музыку.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_openness_10.05",
        "text": "Я вижу красоту в вещах, которых другие могут не замечать.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_openness_10.06",
        "text": "Мне необходимо творческое самовыражение.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_openness_10.07",
        "text": "Я не люблю поэзию.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_openness_10.08",
        "text": "Я редко погружаюсь в размышления.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_openness_10.09",
        "text": "Я редко мечтаю наяву.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_openness_10.10",
        "text": "Я редко замечаю эмоциональные аспекты картин и изображений.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не соответствует",
      "Скорее не соответствует",
      "Нейтрально: ни соответствует, ни не соответствует",
      "Скорее соответствует",
      "Полностью соответствует"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:1e6de8d0e72c7186826274bf8a37a506329553c546f772cf285a02b701223836"
  },
  {
    "id": "c3edb4ca-21e2-870f-8901-de406a691db0",
    "key": "mhc-sf",
    "title": "Психологическое благополучие (MHC-SF)",
    "source": {
      "url": "https://peplab.web.unc.edu/wp-content/uploads/sites/18901/2018/11/MHC-SFoverview.pdf",
      "notes": "Continuous sums only. The printed adult item 6 is revised; the earlier 2009 wording is not substituted. Author categorical rules and optional 10-point categories are not used. Individual item facets are not reported as separate tests or subscales.",
      "title": "Corey L. M. Keyes — Adult MHC-SF, December 2011",
      "citation": "Keyes, C. L. M. (2009). Brief description of the mental health continuum short form (MHC-SF). Atlanta. December 2011 document, adult form page 4; retrieved 2026-10-12.",
      "minimumAge": 18,
      "permission": "Copyrighted measure; author grants use without individual permission when proper credit is given (page 1). Original English only; no questionnaire translation is supplied.",
      "population": "Adults aged 18 or older",
      "reviewedAt": "2026-10-12",
      "scoringUrl": "https://peplab.web.unc.edu/wp-content/uploads/sites/18901/2018/11/MHC-SFoverview.pdf#page=6",
      "formVersion": "Adult form printed in December 2011 overview, revised item 6",
      "languageNote": "Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.",
      "nonDiagnostic": true,
      "permissionUrl": "https://peplab.web.unc.edu/wp-content/uploads/sites/18901/2018/11/MHC-SFoverview.pdf#page=1",
      "validationSources": [
        "https://research.utwente.nl/en/publications/evaluating-the-psychometric-properties-of-the-mental-health-conti/",
        "https://www.canada.ca/en/public-health/services/reports-publications/health-promotion-chronic-disease-prevention-canada-research-policy-practice/vol-37-no-4-2017/measuring-positive-mental-health-canada-construct-validation-mental-health-continuum-short-form.html"
      ],
      "missingResponsePolicy": "All 14 integer responses required; zero is valid, missing is not zero. No imputation or prorating. This is a conservative product rule.",
      "validationLimitations": "Evidence for the MHC-SF family is population/form specific; this site has not validated the printed December 2011 English form or a Russian adaptation. PHAC 2017 cautions about the social wellbeing subscale in Canadian population surveys. Wellbeing and mental illness are related but distinct; high scores do not rule out illness.",
      "translationSourceDefinitionId": "fe2feb75-6428-52a1-a9a6-ea45f0e43242",
      "translationSourceContentHash": "sha256:c70b5b61ad92d2daad15dbaf4e145d27262abe94cc9f2a64eda275c257b6a853",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationBasis": "V16 exact source-pinned forward translation; review required before admission",
      "translationReleaseReview": {
        "review": "author-contact-and-publication-rights-required",
        "source": "https://peplab.web.unc.edu/wp-content/uploads/sites/18901/2018/11/MHC-SFoverview.pdf",
        "detail": "Independent HH draft from the pinned adult Dec 2011 EN form, not a transcription of the Osin–Leontiev 2020 Russian adaptation. Their publication p.129 confirms revised item 6 and 0–5 scale. Journal terms CC BY-NC-SA; Keyes requests contact for other languages. Document permission and compare authorized form before registration. No independent validation claim.",
        "publicationHold": true,
        "reference": "https://doi.org/10.14515/monitoring.2020.1.06",
        "rightsReference": "https://www.monitoringjournal.ru/index.php/monitoring/en/agreements"
      }
    },
    "scoring": {
      "dimensions": [
        {
          "key": "resources.mhc_sf.total",
          "max": 70,
          "min": 0,
          "items": [
            "mhc_sf.01",
            "mhc_sf.02",
            "mhc_sf.03",
            "mhc_sf.04",
            "mhc_sf.05",
            "mhc_sf.06",
            "mhc_sf.07",
            "mhc_sf.08",
            "mhc_sf.09",
            "mhc_sf.10",
            "mhc_sf.11",
            "mhc_sf.12",
            "mhc_sf.13",
            "mhc_sf.14"
          ],
          "method": "sum",
          "direction": "higher-reported-resource",
          "reverseItems": [],
          "dimensionClass": "resources",
          "sourceConstruct": "Positive mental wellbeing — total sum"
        },
        {
          "key": "resources.mhc_sf.emotional",
          "max": 15,
          "min": 0,
          "items": [
            "mhc_sf.01",
            "mhc_sf.02",
            "mhc_sf.03"
          ],
          "method": "sum",
          "direction": "higher-reported-resource",
          "reverseItems": [],
          "dimensionClass": "resources",
          "sourceConstruct": "Emotional wellbeing"
        },
        {
          "key": "resources.mhc_sf.social",
          "max": 25,
          "min": 0,
          "items": [
            "mhc_sf.04",
            "mhc_sf.05",
            "mhc_sf.06",
            "mhc_sf.07",
            "mhc_sf.08"
          ],
          "method": "sum",
          "direction": "higher-reported-resource",
          "reverseItems": [],
          "dimensionClass": "resources",
          "sourceConstruct": "Social wellbeing"
        },
        {
          "key": "resources.mhc_sf.psychological",
          "max": 30,
          "min": 0,
          "items": [
            "mhc_sf.09",
            "mhc_sf.10",
            "mhc_sf.11",
            "mhc_sf.12",
            "mhc_sf.13",
            "mhc_sf.14"
          ],
          "method": "sum",
          "direction": "higher-reported-resource",
          "reverseItems": [],
          "dimensionClass": "resources",
          "sourceConstruct": "Psychological wellbeing"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "mhc_sf.01",
        "text": "что вы испытываете счастье",
        "required": true
      },
      {
        "id": "mhc_sf.02",
        "text": "что жизнь вызывает у вас интерес",
        "required": true
      },
      {
        "id": "mhc_sf.03",
        "text": "что вы удовлетворены своей жизнью",
        "required": true
      },
      {
        "id": "mhc_sf.04",
        "text": "что вам есть что важное предложить обществу",
        "required": true
      },
      {
        "id": "mhc_sf.05",
        "text": "что вы принадлежите к сообществу, например к социальной группе или к своему местному сообществу",
        "required": true
      },
      {
        "id": "mhc_sf.06",
        "text": "что наше общество — хорошее место для жизни всех людей или становится таким",
        "required": true
      },
      {
        "id": "mhc_sf.07",
        "text": "что люди в своей основе добры",
        "required": true
      },
      {
        "id": "mhc_sf.08",
        "text": "что вам понятен уклад нашего общества",
        "required": true
      },
      {
        "id": "mhc_sf.09",
        "text": "что вам нравится большинство сторон вашей личности",
        "required": true
      },
      {
        "id": "mhc_sf.10",
        "text": "что вы хорошо справляетесь с обязанностями в повседневной жизни",
        "required": true
      },
      {
        "id": "mhc_sf.11",
        "text": "что у вас тёплые и доверительные отношения с другими людьми",
        "required": true
      },
      {
        "id": "mhc_sf.12",
        "text": "что у вас был опыт, который побуждал вас развиваться и становиться лучше",
        "required": true
      },
      {
        "id": "mhc_sf.13",
        "text": "что вы уверенно формируете или выражаете собственные идеи и мнения",
        "required": true
      },
      {
        "id": "mhc_sf.14",
        "text": "что у вашей жизни есть направление или смысл",
        "required": true
      }
    ],
    "timeframe": "past-month",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 0
    },
    "instructions": "Опросник MHC-SF для взрослых от 18 лет. Ответьте, пожалуйста, на вопросы о своих переживаниях за прошедший месяц. Для каждого пункта выберите вариант, отражающий частоту соответствующего переживания. Как часто в течение прошедшего месяца вы чувствовали…",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Ни разу",
      "Один-два раза",
      "Около одного раза в неделю",
      "Около двух-трёх раз в неделю",
      "Почти ежедневно",
      "Ежедневно"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v16-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:71e8773744b7d34b27bd1bd2c3f18849bfd58b49f3292b56e1373445ccdd9c88"
  }
])
