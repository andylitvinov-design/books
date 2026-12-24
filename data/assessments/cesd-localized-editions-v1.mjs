import { deepFreeze } from '../../lib/assessments/contracts.js'

// Full-scale Russian edition and the exact AI-READI short form in English and Russian.
export const CESD_FULL_RU_V1 = deepFreeze({
  "id": "47b456d8-1db3-45e7-8a6c-318ee2b205ed",
  "key": "ces-d-20",
  "version": "v1",
  "instrumentLocale": "ru",
  "translationVersion": "hh-ru-20261212-v1-unvalidated",
  "timeframe": "past-7-days",
  "scoringKey": "configured",
  "scoringVersion": "v1",
  "resultVersion": "v1",
  "title": "Симптомы сниженного настроения за неделю (CES-D-20)",
  "source": {
    "title": "Center for Epidemiologic Studies Depression Scale (CES-D, 20 items)",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK572958/table/ap2.t1/",
    "permission": "U.S. SAMHSA public-domain reproduction: freely copy/modify/distribute including commercially, with citation.",
    "citation": "Radloff LS. The CES-D scale: a self-report depression scale for research in the general population. Appl Psychol Meas. 1977;1(3):385–401.",
    "reviewedAt": "2026-10-10",
    "interpretation": "Self-report questionnaire for discussion; not a diagnosis or personalized medical guidance.",
    "permissionUrl": "https://www.apa.org/depression-guideline/assessment",
    "permissionEvidenceUrl": "https://github.com/ben-domingue/irw/blob/9c7b6bc7e84a6c273db796bb8779cd7921771179/itemtext/instrument_rights_register.csv",
    "languageNote": "Редакционный русский перевод Holistic House. Независимая психометрическая валидация этой редакции не подтверждена. Результат описывает ответы за последние семь дней.",
    "translationStatus": "hh-forward-translation-unvalidated",
    "translationBasis": "Russian editorial rendering of the exact registered English item order, response geometry and scoring.",
    "translationSourceDefinitionId": "cd9f2026-0006-5bc1-8e42-7a912a620006",
    "translationSourceContentHash": "sha256:b81ffa4771939ad5edcca7eb3a52f2b43b11d0aea9376403e862073f4143046d"
  },
  "answerScale": {
    "min": 0,
    "max": 3
  },
  "responseAnchors": [
    "Редко или никогда (менее одного дня)",
    "Иногда (1–2 дня)",
    "Время от времени (3–4 дня)",
    "Большую часть времени или постоянно (5–7 дней)"
  ],
  "scoring": {
    "dimensions": [
      {
        "key": "symptoms.ces_d_20.total",
        "method": "sum",
        "items": [
          "cesd20.01",
          "cesd20.02",
          "cesd20.03",
          "cesd20.04",
          "cesd20.05",
          "cesd20.06",
          "cesd20.07",
          "cesd20.08",
          "cesd20.09",
          "cesd20.10",
          "cesd20.11",
          "cesd20.12",
          "cesd20.13",
          "cesd20.14",
          "cesd20.15",
          "cesd20.16",
          "cesd20.17",
          "cesd20.18",
          "cesd20.19",
          "cesd20.20"
        ],
        "min": 0,
        "max": 60,
        "dimensionClass": "symptoms",
        "sourceConstruct": "Center for Epidemiologic Studies Depression Scale (CES-D, 20 items)",
        "direction": "lower-reported-difficulty",
        "reverseItems": [
          "cesd20.04",
          "cesd20.08",
          "cesd20.12",
          "cesd20.16"
        ]
      }
    ]
  },
  "questions": [
    {
      "id": "cesd20.01",
      "text": "Меня беспокоило то, что обычно меня не беспокоит.",
      "required": true
    },
    {
      "id": "cesd20.02",
      "text": "Мне не хотелось есть; аппетит был плохим.",
      "required": true
    },
    {
      "id": "cesd20.03",
      "text": "Мне казалось, что я не могу избавиться от тоски даже с помощью семьи или друзей.",
      "required": true
    },
    {
      "id": "cesd20.04",
      "text": "Мне казалось, что я не хуже других людей.",
      "required": true
    },
    {
      "id": "cesd20.05",
      "text": "Мне было трудно сосредоточиться на том, что я делаю.",
      "required": true
    },
    {
      "id": "cesd20.06",
      "text": "Я чувствовал(а) себя подавленно.",
      "required": true
    },
    {
      "id": "cesd20.07",
      "text": "Мне казалось, что всё, что я делаю, требует усилий.",
      "required": true
    },
    {
      "id": "cesd20.08",
      "text": "Я с надеждой смотрел(а) в будущее.",
      "required": true
    },
    {
      "id": "cesd20.09",
      "text": "Мне казалось, что моя жизнь не удалась.",
      "required": true
    },
    {
      "id": "cesd20.10",
      "text": "Я испытывал(а) страх.",
      "required": true
    },
    {
      "id": "cesd20.11",
      "text": "Мой сон был беспокойным.",
      "required": true
    },
    {
      "id": "cesd20.12",
      "text": "Я чувствовал(а) себя счастливым (счастливой).",
      "required": true
    },
    {
      "id": "cesd20.13",
      "text": "Я говорил(а) меньше обычного.",
      "required": true
    },
    {
      "id": "cesd20.14",
      "text": "Я чувствовал(а) себя одиноко.",
      "required": true
    },
    {
      "id": "cesd20.15",
      "text": "Люди были недружелюбны.",
      "required": true
    },
    {
      "id": "cesd20.16",
      "text": "Я наслаждался (наслаждалась) жизнью.",
      "required": true
    },
    {
      "id": "cesd20.17",
      "text": "У меня бывали приступы плача.",
      "required": true
    },
    {
      "id": "cesd20.18",
      "text": "Мне было грустно.",
      "required": true
    },
    {
      "id": "cesd20.19",
      "text": "Мне казалось, что я не нравлюсь людям.",
      "required": true
    },
    {
      "id": "cesd20.20",
      "text": "Мне было трудно взяться за дело.",
      "required": true
    }
  ],
  "optionalContext": [],
  "suggestedRepeatDays": 30,
  "contentHash": "sha256:a67c082bc1ce2ce5c1425335f7961e09f2364d2a09021d2e94adfe91c29a954c"
})

export const CESD_SHORT_EN_V1 = deepFreeze({
  "id": "91a48786-dd32-4317-9dfe-f041e72a72b5",
  "key": "ces-d-10",
  "version": "v1",
  "instrumentLocale": "en",
  "translationVersion": "aireadi-en-v1",
  "timeframe": "past-7-days",
  "scoringKey": "configured",
  "scoringVersion": "v1",
  "resultVersion": "v1",
  "title": "CES-D-10 — Mood and Symptoms",
  "source": {
    "title": "Center for Epidemiologic Studies Depression Scale — 10-item form (CES-D-10)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/8037938/",
    "scoringUrl": "https://github.com/AI-READI/DataElementMaps/blob/a21b9d340379c84c9a2a8eda9dbf6b28bcbbfc5c/deprecated/data-dictionary/0102_2024-04-26_AIREADiPilot_OpenSource_PilotDataDictionary.csv",
    "permissionUrl": "https://www.ncbi.nlm.nih.gov/books/NBK572958/table/ap2.t1/",
    "permission": "U.S. SAMHSA public-domain reproduction: freely copy/modify/distribute including commercially, with citation.",
    "permissionEvidenceUrl": "https://github.com/ben-domingue/irw/blob/9c7b6bc7e84a6c273db796bb8779cd7921771179/itemtext/instrument_rights_register.csv",
    "citation": "Andresen EM, Malmgren JA, Carter WB, Patrick DL. Screening for depression in well older adults: evaluation of a short form of the CES-D. Am J Prev Med. 1994;10(2):77–84.",
    "reviewedAt": "2026-12-12",
    "interpretation": "Ten original Radloff items in the Andresen short form with the AI-READI frequency anchors. A descriptive sum of symptoms in the past week.",
    "parentDefinitionId": "cd9f2026-0006-5bc1-8e42-7a912a620006",
    "parentContentHash": "sha256:b81ffa4771939ad5edcca7eb3a52f2b43b11d0aea9376403e862073f4143046d"
  },
  "scoring": {
    "dimensions": [
      {
        "key": "symptoms.ces_d_10.total",
        "method": "sum",
        "items": [
          "cesd10.01",
          "cesd10.02",
          "cesd10.03",
          "cesd10.04",
          "cesd10.05",
          "cesd10.06",
          "cesd10.07",
          "cesd10.08",
          "cesd10.09",
          "cesd10.10"
        ],
        "min": 0,
        "max": 30,
        "dimensionClass": "symptoms",
        "sourceConstruct": "Self-reported depressive symptoms over the past week",
        "direction": "lower-reported-difficulty",
        "reverseItems": [
          "cesd10.05",
          "cesd10.08"
        ]
      }
    ]
  },
  "answerScale": {
    "min": 0,
    "max": 3
  },
  "optionalContext": [],
  "suggestedRepeatDays": 30,
  "questions": [
    {
      "id": "cesd10.01",
      "text": "I was bothered by things that usually don't bother me",
      "required": true
    },
    {
      "id": "cesd10.02",
      "text": "I had trouble keeping my mind on what I was doing",
      "required": true
    },
    {
      "id": "cesd10.03",
      "text": "I felt depressed",
      "required": true
    },
    {
      "id": "cesd10.04",
      "text": "I felt that everything I did was an effort",
      "required": true
    },
    {
      "id": "cesd10.05",
      "text": "I felt hopeful about the future",
      "required": true
    },
    {
      "id": "cesd10.06",
      "text": "I felt fearful",
      "required": true
    },
    {
      "id": "cesd10.07",
      "text": "My sleep was restless",
      "required": true
    },
    {
      "id": "cesd10.08",
      "text": "I was happy",
      "required": true
    },
    {
      "id": "cesd10.09",
      "text": "I felt lonely",
      "required": true
    },
    {
      "id": "cesd10.10",
      "text": "I could not \"get going\"",
      "required": true
    }
  ],
  "responseAnchors": [
    "Rarely or none of the time (< 1 day)",
    "Some or a little of the time (1-2 days)",
    "Occasionally or a moderate amount of time (3-4 days)",
    "All of the time (5-7 days)"
  ],
  "contentHash": "sha256:b8590a99b418169b416d7c2ffbc22efda578ecbbd3a0c9b782e8443624122fd1"
})

export const CESD_SHORT_RU_V1 = deepFreeze({
  "id": "d8d7a71f-776e-4c98-978a-7b140563bc5b",
  "key": "ces-d-10",
  "version": "v1",
  "instrumentLocale": "ru",
  "translationVersion": "hh-ru-20261212-v1-unvalidated",
  "timeframe": "past-7-days",
  "scoringKey": "configured",
  "scoringVersion": "v1",
  "resultVersion": "v1",
  "title": "Симптомы сниженного настроения за неделю (CES-D-10)",
  "source": {
    "title": "Center for Epidemiologic Studies Depression Scale — 10-item form (CES-D-10)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/8037938/",
    "scoringUrl": "https://github.com/AI-READI/DataElementMaps/blob/a21b9d340379c84c9a2a8eda9dbf6b28bcbbfc5c/deprecated/data-dictionary/0102_2024-04-26_AIREADiPilot_OpenSource_PilotDataDictionary.csv",
    "permissionUrl": "https://www.ncbi.nlm.nih.gov/books/NBK572958/table/ap2.t1/",
    "permission": "U.S. SAMHSA public-domain reproduction: freely copy/modify/distribute including commercially, with citation.",
    "permissionEvidenceUrl": "https://github.com/ben-domingue/irw/blob/9c7b6bc7e84a6c273db796bb8779cd7921771179/itemtext/instrument_rights_register.csv",
    "citation": "Andresen EM, Malmgren JA, Carter WB, Patrick DL. Screening for depression in well older adults: evaluation of a short form of the CES-D. Am J Prev Med. 1994;10(2):77–84.",
    "reviewedAt": "2026-12-12",
    "interpretation": "Ten original Radloff items in the Andresen short form with the AI-READI frequency anchors. A descriptive sum of symptoms in the past week.",
    "parentDefinitionId": "cd9f2026-0006-5bc1-8e42-7a912a620006",
    "parentContentHash": "sha256:b81ffa4771939ad5edcca7eb3a52f2b43b11d0aea9376403e862073f4143046d",
    "languageNote": "Редакционный русский перевод Holistic House. Независимая психометрическая валидация этой редакции не подтверждена. Результат описывает ответы за последние семь дней.",
    "translationStatus": "hh-forward-translation-unvalidated",
    "translationBasis": "Russian editorial rendering of the exact short form with the AI-READI response ranges and reversed positive items.",
    "translationSourceDefinitionId": "91a48786-dd32-4317-9dfe-f041e72a72b5",
    "translationSourceContentHash": "sha256:b8590a99b418169b416d7c2ffbc22efda578ecbbd3a0c9b782e8443624122fd1"
  },
  "scoring": {
    "dimensions": [
      {
        "key": "symptoms.ces_d_10.total",
        "method": "sum",
        "items": [
          "cesd10.01",
          "cesd10.02",
          "cesd10.03",
          "cesd10.04",
          "cesd10.05",
          "cesd10.06",
          "cesd10.07",
          "cesd10.08",
          "cesd10.09",
          "cesd10.10"
        ],
        "min": 0,
        "max": 30,
        "dimensionClass": "symptoms",
        "sourceConstruct": "Self-reported depressive symptoms over the past week",
        "direction": "lower-reported-difficulty",
        "reverseItems": [
          "cesd10.05",
          "cesd10.08"
        ]
      }
    ]
  },
  "answerScale": {
    "min": 0,
    "max": 3
  },
  "optionalContext": [],
  "suggestedRepeatDays": 30,
  "questions": [
    {
      "id": "cesd10.01",
      "text": "Меня беспокоило то, что обычно меня не беспокоит.",
      "required": true
    },
    {
      "id": "cesd10.02",
      "text": "Мне было трудно сосредоточиться на том, что я делаю.",
      "required": true
    },
    {
      "id": "cesd10.03",
      "text": "Я чувствовал(а) себя подавленно.",
      "required": true
    },
    {
      "id": "cesd10.04",
      "text": "Мне казалось, что всё, что я делаю, требует усилий.",
      "required": true
    },
    {
      "id": "cesd10.05",
      "text": "Я с надеждой смотрел(а) в будущее.",
      "required": true
    },
    {
      "id": "cesd10.06",
      "text": "Я испытывал(а) страх.",
      "required": true
    },
    {
      "id": "cesd10.07",
      "text": "Мой сон был беспокойным.",
      "required": true
    },
    {
      "id": "cesd10.08",
      "text": "Я чувствовал(а) себя счастливым (счастливой).",
      "required": true
    },
    {
      "id": "cesd10.09",
      "text": "Я чувствовал(а) себя одиноко.",
      "required": true
    },
    {
      "id": "cesd10.10",
      "text": "Мне было трудно взяться за дело.",
      "required": true
    }
  ],
  "responseAnchors": [
    "Редко или совсем не было (меньше 1 дня)",
    "Иногда или небольшую часть времени (1–2 дня)",
    "Время от времени (3–4 дня)",
    "Всё время (5–7 дней)"
  ],
  "contentHash": "sha256:b52fc08a1fe32089d26e0fc5fec7275be2dd9cee34b553290cdb9d3059310ff6"
})

export const CESD_SHORT_CATALOG_ITEM = deepFreeze({
  "key": "ces-d-10",
  "version": "v1",
  "instrumentLocale": "en",
  "axis": "symptoms",
  "resultAxes": [
    "symptoms"
  ],
  "topics": [
    "mood",
    "stress",
    "sleep",
    "energy"
  ],
  "categoryAffinities": [
    "emotions",
    "body",
    "other"
  ],
  "moodAffinities": [
    "sad",
    "neutral"
  ],
  "questionCount": 10,
  "durationMinutes": 3,
  "testStyle": "professional",
  "testLength": "short",
  "suggestedRepeatDays": 30,
  "cooldownDays": 7,
  "startable": true,
  "access": "account",
  "rightsStatus": "cleared",
  "guestEligible": false,
  "starterEligible": false,
  "explicitOptIn": true,
  "free": true,
  "publishedDefinitionId": "91a48786-dd32-4317-9dfe-f041e72a72b5",
  "analysisAxes": [
    {
      "key": "mood",
      "weight": 1
    },
    {
      "key": "stress",
      "weight": 0.78
    },
    {
      "key": "sleep",
      "weight": 0.52
    },
    {
      "key": "energy",
      "weight": 0.65
    }
  ],
  "title": {
    "en": "CES-D-10 — Mood and Symptoms",
    "ru": "CES-D-10 — настроение и симптомы · EN"
  },
  "description": {
    "en": "Ten questions about how often different symptoms occurred in the past week.",
    "ru": "Десять вопросов о частоте симптомов за последнюю неделю. Опросник на английском языке."
  }
})
