import { deepFreeze } from '../../lib/assessments/contracts.js'

// Source-pinned Russian short forms. Scoring and item identities match the existing English editions.
export const GAD_PHQ_SHORT_RU_DEFINITIONS = deepFreeze([
  {
    "id": "f149fcfb-6d06-499a-b0ea-09f5029db596",
    "key": "gad-2",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-20261212-v1-unvalidated",
    "timeframe": "past-2-weeks",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Тревожные симптомы (GAD-2)",
    "source": {
      "title": "Generalized Anxiety Disorder Scale — 2 item (GAD-2)",
      "url": "https://www.ncbi.nlm.nih.gov/books/NBK92248/",
      "permission": "no-permission-required-to-reproduce-translate-display-distribute",
      "retrievedAt": "2026-10-06",
      "permissionUrl": "https://www.phqscreeners.com/select-screener",
      "permissionEvidenceUrl": "https://www.pfizer.com/news/press-release/press-release-detail/pfizer_to_offer_free_public_access_to_mental_health_assessment_tools_to_improve_diagnosis_and_patient_care",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Редакционный русский перевод Holistic House. Для этой краткой формы независимая психометрическая валидация не подтверждена. Балл описывает частоту ответов за последние две недели.",
      "translationBasis": "Exact English short form geometry with the first two items of the registered Russian GAD-7.",
      "translationSourceDefinitionId": "6f9c0e14-46f0-5ac9-9b36-a8ad2a7c6675",
      "translationSourceContentHash": "sha256:ee059226263689325c949adefcda6e3b7c6f4779218a246c9154e8173e7be878",
      "russianWordingSources": [
        {
          "id": "0ebde4b1-0309-5470-be00-3c79a9fb85e1",
          "contentHash": "sha256:428caeaa35b9fd1f3a6c4495ee1e8596fe1fce6ce30cb7b65bc33a03f5680233"
        }
      ]
    },
    "answerScale": {
      "min": 0,
      "max": 3
    },
    "responseAnchors": [
      "Ни разу",
      "Несколько дней",
      "Более половины дней",
      "Почти каждый день"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.gad2.total",
          "method": "sum",
          "items": [
            "gad2.01",
            "gad2.02"
          ],
          "min": 0,
          "max": 6,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Anxiety screening signal"
        }
      ]
    },
    "questions": [
      {
        "id": "gad2.01",
        "text": "Чувство нервозности, тревоги или напряжения",
        "required": true
      },
      {
        "id": "gad2.02",
        "text": "Невозможность остановить или контролировать беспокойство",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": 14,
    "contentHash": "sha256:4ac8621699e4e3808e1f12a265981341cd11dc6c1f836d87cbf93c9d4c4c67b3"
  },
  {
    "id": "e94c14a4-a139-401f-8de0-e2b21f5285ac",
    "key": "phq-2",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-20261212-v1-unvalidated",
    "timeframe": "past-2-weeks",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Симптомы сниженного настроения (PHQ-2)",
    "source": {
      "title": "Patient Health Questionnaire-2 (PHQ-2)",
      "url": "https://www.nih.gov/node/19936",
      "permission": "no-permission-required-to-reproduce-translate-display-distribute",
      "retrievedAt": "2026-10-06",
      "permissionUrl": "https://www.phqscreeners.com/select-screener",
      "permissionEvidenceUrl": "https://www.pfizer.com/news/press-release/press-release-detail/pfizer_to_offer_free_public_access_to_mental_health_assessment_tools_to_improve_diagnosis_and_patient_care",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Редакционный русский перевод Holistic House. Для этой краткой формы независимая психометрическая валидация не подтверждена. Балл описывает частоту ответов за последние две недели.",
      "translationBasis": "Exact English short form geometry and registered Russian PHQ-9 or GAD-7 wording, with both interest and pleasure stated explicitly in PHQ item 1.",
      "translationSourceDefinitionId": "3718f80f-470c-5924-88ca-9a973d1d2cbb",
      "translationSourceContentHash": "sha256:2cd80bebd2ac1ca94bd435453ce8e21013961e49e9d8998261c37c57030c32a4",
      "russianWordingSources": [
        {
          "id": "1fc59a4c-e6b2-5e19-a5e5-9768b696c97c",
          "contentHash": "sha256:ac0ac1d4f8ff64898828002e84a77fe13788902783bb0ed0a07f84b0e784e227"
        }
      ]
    },
    "answerScale": {
      "min": 0,
      "max": 3
    },
    "responseAnchors": [
      "Ни разу",
      "Несколько дней",
      "Более половины дней",
      "Почти каждый день"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.phq2.total",
          "method": "sum",
          "items": [
            "phq2.01",
            "phq2.02"
          ],
          "min": 0,
          "max": 6,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Depression screening signal"
        }
      ]
    },
    "questions": [
      {
        "id": "phq2.01",
        "text": "Мало интереса или удовольствия от того, чем вы занимаетесь",
        "required": true
      },
      {
        "id": "phq2.02",
        "text": "У Вас было плохое настроение, Вы были подавлены или испытывали чувство безысходности",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": 14,
    "contentHash": "sha256:6c743a2245054844e774724ceb43456932ba54a36b17e0e47b07d3e574c50718"
  },
  {
    "id": "44ca91a5-67e8-468c-822a-a06cda62ecd5",
    "key": "phq-4",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-20261212-v1-unvalidated",
    "timeframe": "past-2-weeks",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Симптомы сниженного настроения и тревоги (PHQ-4)",
    "source": {
      "title": "Patient Health Questionnaire 4 (PHQ-4)",
      "url": "https://www.nih.gov/node/21506",
      "permission": "no-permission-required-to-reproduce-translate-display-distribute",
      "retrievedAt": "2026-10-05",
      "permissionUrl": "https://www.phqscreeners.com/select-screener",
      "permissionEvidenceUrl": "https://www.pfizer.com/news/press-release/press-release-detail/pfizer_to_offer_free_public_access_to_mental_health_assessment_tools_to_improve_diagnosis_and_patient_care",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Редакционный русский перевод Holistic House. Для этой краткой формы независимая психометрическая валидация не подтверждена. Балл описывает частоту ответов за последние две недели.",
      "translationBasis": "Exact English short form geometry and registered Russian PHQ-9 or GAD-7 wording, with both interest and pleasure stated explicitly in PHQ item 1.",
      "translationSourceDefinitionId": "2c1c78ad-b4f1-4d15-8b18-37e3f2f55a41",
      "translationSourceContentHash": "sha256:a18df8048a4b70fd34ab27e8344efea51e538deab3f1f37219171e34d31d4bcf",
      "russianWordingSources": [
        {
          "id": "1fc59a4c-e6b2-5e19-a5e5-9768b696c97c",
          "contentHash": "sha256:ac0ac1d4f8ff64898828002e84a77fe13788902783bb0ed0a07f84b0e784e227"
        },
        {
          "id": "0ebde4b1-0309-5470-be00-3c79a9fb85e1",
          "contentHash": "sha256:428caeaa35b9fd1f3a6c4495ee1e8596fe1fce6ce30cb7b65bc33a03f5680233"
        }
      ]
    },
    "answerScale": {
      "min": 0,
      "max": 3
    },
    "responseAnchors": [
      "Ни разу",
      "Несколько дней",
      "Более половины дней",
      "Почти каждый день"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.phq4.total",
          "method": "sum",
          "items": [
            "phq4.01",
            "phq4.02",
            "phq4.03",
            "phq4.04"
          ],
          "min": 0,
          "max": 12,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Mood and anxiety symptoms"
        },
        {
          "key": "symptoms.phq4.depression",
          "method": "sum",
          "items": [
            "phq4.01",
            "phq4.02"
          ],
          "min": 0,
          "max": 6,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Depression screening signal"
        },
        {
          "key": "symptoms.phq4.anxiety",
          "method": "sum",
          "items": [
            "phq4.03",
            "phq4.04"
          ],
          "min": 0,
          "max": 6,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Anxiety screening signal"
        }
      ]
    },
    "questions": [
      {
        "id": "phq4.01",
        "text": "Мало интереса или удовольствия от того, чем вы занимаетесь",
        "required": true
      },
      {
        "id": "phq4.02",
        "text": "У Вас было плохое настроение, Вы были подавлены или испытывали чувство безысходности",
        "required": true
      },
      {
        "id": "phq4.03",
        "text": "Чувство нервозности, тревоги или напряжения",
        "required": true
      },
      {
        "id": "phq4.04",
        "text": "Невозможность остановить или контролировать беспокойство",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": 14,
    "contentHash": "sha256:04533aee3106bf9de8d83d8d185493ea0cd25f5d9250523b7bcc97b387d43957"
  },
  {
    "id": "03a0badb-90d5-448a-9c64-096e54421111",
    "key": "phq-8",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-20261212-v1-unvalidated",
    "timeframe": "past-2-weeks",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Депрессивные симптомы (PHQ-8)",
    "source": {
      "title": "Patient Health Questionnaire-8 (PHQ-8)",
      "url": "https://pubmed.ncbi.nlm.nih.gov/18752852/",
      "permission": "no-permission-required-to-reproduce-translate-display-distribute",
      "citation": "Kroenke K et al. The PHQ-8 as a measure of current depression in the general population. J Affect Disord. 2009;114:163–173.",
      "reviewedAt": "2026-10-08",
      "interpretation": "Self-reported symptoms; not a diagnosis. Interpretation requires context.",
      "permissionUrl": "https://www.phqscreeners.com/select-screener",
      "permissionEvidenceUrl": "https://www.pfizer.com/news/press-release/press-release-detail/pfizer_to_offer_free_public_access_to_mental_health_assessment_tools_to_improve_diagnosis_and_patient_care",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Редакционный русский перевод Holistic House. Для этой краткой формы независимая психометрическая валидация не подтверждена. Балл описывает частоту ответов за последние две недели.",
      "translationBasis": "Exact English short form geometry and registered Russian PHQ-9 or GAD-7 wording, with both interest and pleasure stated explicitly in PHQ item 1.",
      "translationSourceDefinitionId": "d0e6183c-0dbd-50ba-a2a6-81fe3887a677",
      "translationSourceContentHash": "sha256:0abed0977cfc5fa7ef2a2ae2064a0147c4ccf66b9b8ae5ba7f5d590f8a553f8f",
      "russianWordingSources": [
        {
          "id": "1fc59a4c-e6b2-5e19-a5e5-9768b696c97c",
          "contentHash": "sha256:ac0ac1d4f8ff64898828002e84a77fe13788902783bb0ed0a07f84b0e784e227"
        }
      ]
    },
    "answerScale": {
      "min": 0,
      "max": 3
    },
    "responseAnchors": [
      "Ни разу",
      "Несколько дней",
      "Более половины дней",
      "Почти каждый день"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.phq_8.total",
          "method": "sum",
          "items": [
            "phq8.01",
            "phq8.02",
            "phq8.03",
            "phq8.04",
            "phq8.05",
            "phq8.06",
            "phq8.07",
            "phq8.08"
          ],
          "min": 0,
          "max": 24,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Patient Health Questionnaire-8 (PHQ-8)",
          "direction": "lower-reported-difficulty"
        }
      ]
    },
    "questions": [
      {
        "id": "phq8.01",
        "text": "Мало интереса или удовольствия от того, чем вы занимаетесь",
        "required": true
      },
      {
        "id": "phq8.02",
        "text": "У Вас было плохое настроение, Вы были подавлены или испытывали чувство безысходности",
        "required": true
      },
      {
        "id": "phq8.03",
        "text": "Вам было трудно заснуть, у Вас был прерывистый сон, или Вы слишком много спали",
        "required": true
      },
      {
        "id": "phq8.04",
        "text": "Вы были утомлены, или у Вас было мало сил",
        "required": true
      },
      {
        "id": "phq8.05",
        "text": "У Вас был плохой аппетит, или Вы переедали",
        "required": true
      },
      {
        "id": "phq8.06",
        "text": "Вы плохо о себе думали: считали себя неудачником (неудачницей), или были в себе разочарованы, или считали, что подвели свою семью",
        "required": true
      },
      {
        "id": "phq8.07",
        "text": "Вам было трудно сосредоточиться (например, на чтении газеты или на просмотре телепередач)",
        "required": true
      },
      {
        "id": "phq8.08",
        "text": "Вы двигались или говорили настолько медленно, что окружающие это замечали? Или, наоборот, Вы были настолько суетливы или взбудоражены, что двигались гораздо больше обычного",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": 14,
    "contentHash": "sha256:253461888b23ee7bd1c0a7cebcbb605b5bbd082b06e9707b5e07932f25d5a9d7"
  }
])
