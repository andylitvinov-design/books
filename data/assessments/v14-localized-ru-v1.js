// Immutable, separately versioned RU forms. Independent psychometric validation not established.
import {deepFreeze} from '../../lib/assessments/contracts.js'
export const V14_LOCALIZED_RU_DEFINITIONS=deepFreeze([
  {
    "id": "6b7d9034-3af3-5422-aae0-cfc7a8b47944",
    "key": "ipip-attending-to-emotions-10",
    "title": "Внимание к эмоциям",
    "source": {
      "url": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
      "title": "International Personality Item Pool — Attending to Emotions",
      "citation": "Barchard (2001), IPIP scales measuring seven components potentially related to emotional intelligence; implemented form: Attending to Emotions only.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newEmotionalIntelligenceTable.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate more self-reported attention to emotions. More attention is not necessarily healthier or better; this is not an emotional intelligence total, emotion-regulation ability score or treatment target.",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationSourceDefinitionId": "16f2f3e7-2462-5e62-b94b-ff452b51819a",
      "translationSourceContentHash": "sha256:5a5a80f4a3f0ad4ec20e52a4ca9e8745f5e646dd08e181d44aff9caef260334a",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.attending_to_emotions",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-attending-to-emotions-10.01",
            "ipip-attending-to-emotions-10.02",
            "ipip-attending-to-emotions-10.03",
            "ipip-attending-to-emotions-10.04",
            "ipip-attending-to-emotions-10.05",
            "ipip-attending-to-emotions-10.06",
            "ipip-attending-to-emotions-10.07",
            "ipip-attending-to-emotions-10.08",
            "ipip-attending-to-emotions-10.09",
            "ipip-attending-to-emotions-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-attending-to-emotions-10.06",
            "ipip-attending-to-emotions-10.07",
            "ipip-attending-to-emotions-10.08",
            "ipip-attending-to-emotions-10.09",
            "ipip-attending-to-emotions-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Attending to Emotions"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-attending-to-emotions-10.01",
        "text": "Размышляю о причинах своих эмоций.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.02",
        "text": "Уделяю много внимания своим чувствам.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.03",
        "text": "Обычно осознаю, что чувствую.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.04",
        "text": "Замечаю свои эмоции.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.05",
        "text": "Часто останавливаюсь, чтобы проанализировать свои чувства.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.06",
        "text": "Редко задумываюсь о том, что чувствую.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.07",
        "text": "Редко анализирую свои эмоции.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.08",
        "text": "Не нахожусь в контакте со своими чувствами.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.09",
        "text": "Часто игнорирую свои чувства.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.10",
        "text": "Редко замечаю свои эмоциональные реакции.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:12b6d2b60e762233571018678693a61b644ca9328f488f932a224e9928559e51"
  },
  {
    "id": "263a9420-6125-58bd-ad30-6d06c9ab23e4",
    "key": "ipip-empathic-concern-10",
    "title": "Эмпатическая забота",
    "source": {
      "url": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
      "title": "IPIP: Barchard (2001), components related to Emotional Intelligence",
      "citation": "Barchard, K. A. (2001). Seven components potentially related to emotional intelligence, as published in the IPIP scale keys.",
      "permission": "Public-domain original IPIP scales; commercial and non-commercial use explicitly permitted.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "nonDiagnostic": true,
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "A self-description trait sum; higher is not inherently healthier. Do not label clinical ability, percentile or diagnosis.",
      "translationSourceDefinitionId": "608dce45-8984-51bc-9f1d-5dc8aa9eac8e",
      "translationSourceContentHash": "sha256:e8661dad68762e77e466943ab40231675c2447a6872176063c3a74165067558f",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.empathic_concern",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-empathic-concern-10.01",
            "ipip-empathic-concern-10.02",
            "ipip-empathic-concern-10.03",
            "ipip-empathic-concern-10.04",
            "ipip-empathic-concern-10.05",
            "ipip-empathic-concern-10.06",
            "ipip-empathic-concern-10.07",
            "ipip-empathic-concern-10.08",
            "ipip-empathic-concern-10.09",
            "ipip-empathic-concern-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-empathic-concern-10.06",
            "ipip-empathic-concern-10.07",
            "ipip-empathic-concern-10.08",
            "ipip-empathic-concern-10.09",
            "ipip-empathic-concern-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Empathic concern"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-empathic-concern-10.01",
        "text": "Забочусь о других людях.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.02",
        "text": "Сочувствую тем, чьё положение хуже моего.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.03",
        "text": "Сочувствую бездомным людям.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.04",
        "text": "Считаю, что преступникам следует помогать, а не наказывать их.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.05",
        "text": "Считаю, что бедные люди заслуживают нашего сочувствия.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.06",
        "text": "Мало беспокоюсь о других людях.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.07",
        "text": "Не испытываю сочувствия к преступникам.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.08",
        "text": "Смотрю свысока на любые проявления слабости.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.09",
        "text": "Не люблю вмешиваться в чужие проблемы.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.10",
        "text": "Мало сочувствую безработным.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": 90,
    "contentHash": "sha256:9b7bc3c7dcba0ad975c3ba0c050b04cd653593e628a00f8071000ed12acbb2ff"
  },
  {
    "id": "74f6931b-3902-5d9d-a993-4be2c3d6be87",
    "key": "ipip-responsive-distress-10",
    "title": "Эмоциональный отклик на дистресс",
    "source": {
      "url": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
      "title": "IPIP: Barchard (2001), components related to Emotional Intelligence",
      "citation": "Barchard, K. A. (2001). Seven components potentially related to emotional intelligence, as published in the IPIP scale keys.",
      "permission": "Public-domain original IPIP scales; commercial and non-commercial use explicitly permitted.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "nonDiagnostic": true,
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "A self-description trait sum; higher is not inherently healthier. Do not label clinical ability, percentile or diagnosis.",
      "translationSourceDefinitionId": "eea5bd21-9620-5fd6-bc2a-9809e590fbd2",
      "translationSourceContentHash": "sha256:3f6e099c8027c79bc1fe1d8d46910d0f56c63ed08989714e984d04addde8b282",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.responsive_distress",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-responsive-distress-10.01",
            "ipip-responsive-distress-10.02",
            "ipip-responsive-distress-10.03",
            "ipip-responsive-distress-10.04",
            "ipip-responsive-distress-10.05",
            "ipip-responsive-distress-10.06",
            "ipip-responsive-distress-10.07",
            "ipip-responsive-distress-10.08",
            "ipip-responsive-distress-10.09",
            "ipip-responsive-distress-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-responsive-distress-10.06",
            "ipip-responsive-distress-10.07",
            "ipip-responsive-distress-10.08",
            "ipip-responsive-distress-10.09",
            "ipip-responsive-distress-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Responsive distress"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-responsive-distress-10.01",
        "text": "Меня глубоко трогают несчастья других.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.02",
        "text": "Меня легко растрогать до слёз.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.03",
        "text": "Переживаю из-за горя других людей.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.04",
        "text": "Меня расстраивают несчастья незнакомых людей.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.05",
        "text": "Я бы расстроился, увидев раненое животное.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.06",
        "text": "Сохраняю спокойствие даже в напряжённых ситуациях.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.07",
        "text": "Меня нелегко вывести из равновесия происходящими событиями.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.08",
        "text": "Страдания других людей меня не затрагивают.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.09",
        "text": "Редко плачу во время грустных фильмов.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.10",
        "text": "Сохраняю спокойствие в чрезвычайных ситуациях.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": 90,
    "contentHash": "sha256:785595f17c54e0aba3dc7d7d70f5428e88934bc99861d1078d2aae83dc14065a"
  },
  {
    "id": "ca341a6d-21b7-583e-afcc-d40c9ed954ba",
    "key": "ipip-ipc-32",
    "title": "Межличностный циркумплекс",
    "source": {
      "url": "https://ipip.ori.org/newIPIP-IPCScoringKey.htm",
      "title": "Markey and Markey (2009) IPIP-IPC original survey and octant keys",
      "citation": "Markey, P. M., & Markey, C. N. (2009). A brief assessment of the interpersonal circumplex: The IPIP-IPC. Assessment, 16, 352–361.",
      "permission": "Original IPIP source items and scoring keys are public domain and permit commercial website administration; third-party proprietary NEO-PI-R or copyrighted IIP instruments are NOT reproduced.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newIPIP-IPCScoringKey.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Published IPIP-IPC original English interpersonal-behavior items; eight non-normative octant means. Not a clinical Inventory of Interpersonal Problems, therapy diagnosis or ranking.",
      "translationSourceDefinitionId": "7b4be9f3-7473-59e1-9d82-39aff2d669ac",
      "translationSourceContentHash": "sha256:a26750f12dabfba9f5b74ea815c56b75982e8cfac3c11d49d288b670935cb68a",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipipc.pa",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.06",
            "ipc.14",
            "ipc.22",
            "ipc.30"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Assured-Dominant (PA)"
        },
        {
          "key": "trait.ipipipc.bc",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.07",
            "ipc.15",
            "ipc.23",
            "ipc.31"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Arrogant-Calculating (BC)"
        },
        {
          "key": "trait.ipipipc.de",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.08",
            "ipc.16",
            "ipc.24",
            "ipc.32"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Cold-Hearted (DE)"
        },
        {
          "key": "trait.ipipipc.fg",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.01",
            "ipc.09",
            "ipc.17",
            "ipc.25"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Aloof-Introverted (FG)"
        },
        {
          "key": "trait.ipipipc.hi",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.02",
            "ipc.10",
            "ipc.18",
            "ipc.26"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Unassured-Submissive (HI)"
        },
        {
          "key": "trait.ipipipc.jk",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.03",
            "ipc.11",
            "ipc.19",
            "ipc.27"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Unassuming-Ingenuous (JK)"
        },
        {
          "key": "trait.ipipipc.lm",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.04",
            "ipc.12",
            "ipc.20",
            "ipc.28"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Warm-Agreeable (LM)"
        },
        {
          "key": "trait.ipipipc.no",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.05",
            "ipc.13",
            "ipc.21",
            "ipc.29"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Gregarious-Extraverted (NO)"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipc.01",
        "text": "Мало говорю в присутствии незнакомых людей.",
        "required": true
      },
      {
        "id": "ipc.02",
        "text": "Говорю тихо.",
        "required": true
      },
      {
        "id": "ipc.03",
        "text": "Многое терплю от других.",
        "required": true
      },
      {
        "id": "ipc.04",
        "text": "Интересуюсь людьми.",
        "required": true
      },
      {
        "id": "ipc.05",
        "text": "Чувствую себя комфортно среди людей.",
        "required": true
      },
      {
        "id": "ipc.06",
        "text": "Требую быть в центре внимания.",
        "required": true
      },
      {
        "id": "ipc.07",
        "text": "Безжалостно критикую других.",
        "required": true
      },
      {
        "id": "ipc.08",
        "text": "Считаю, что люди должны сами о себе заботиться.",
        "required": true
      },
      {
        "id": "ipc.09",
        "text": "Я очень закрытый человек.",
        "required": true
      },
      {
        "id": "ipc.10",
        "text": "Даю другим закончить то, что они говорят.",
        "required": true
      },
      {
        "id": "ipc.11",
        "text": "Принимаю происходящее таким, какое оно есть.",
        "required": true
      },
      {
        "id": "ipc.12",
        "text": "Успокаиваю и ободряю других.",
        "required": true
      },
      {
        "id": "ipc.13",
        "text": "Начинаю разговоры.",
        "required": true
      },
      {
        "id": "ipc.14",
        "text": "Говорю больше остальных.",
        "required": true
      },
      {
        "id": "ipc.15",
        "text": "Возражаю другим.",
        "required": true
      },
      {
        "id": "ipc.16",
        "text": "Не поддаюсь на жалостливые истории.",
        "required": true
      },
      {
        "id": "ipc.17",
        "text": "Мало разговариваю.",
        "required": true
      },
      {
        "id": "ipc.18",
        "text": "Редко хвалюсь собственными достижениями.",
        "required": true
      },
      {
        "id": "ipc.19",
        "text": "В первую очередь думаю о других.",
        "required": true
      },
      {
        "id": "ipc.20",
        "text": "Интересуюсь самочувствием других.",
        "required": true
      },
      {
        "id": "ipc.21",
        "text": "Общаюсь со многими разными людьми на вечеринках.",
        "required": true
      },
      {
        "id": "ipc.22",
        "text": "Говорю громко.",
        "required": true
      },
      {
        "id": "ipc.23",
        "text": "Резко отвечаю людям.",
        "required": true
      },
      {
        "id": "ipc.24",
        "text": "Не особенно обдумываю происходящее.",
        "required": true
      },
      {
        "id": "ipc.25",
        "text": "Мне мало что есть сказать.",
        "required": true
      },
      {
        "id": "ipc.26",
        "text": "Не люблю быть в центре внимания.",
        "required": true
      },
      {
        "id": "ipc.27",
        "text": "Редко искажаю правду.",
        "required": true
      },
      {
        "id": "ipc.28",
        "text": "Хорошо лажу с другими.",
        "required": true
      },
      {
        "id": "ipc.29",
        "text": "Люблю большие вечеринки.",
        "required": true
      },
      {
        "id": "ipc.30",
        "text": "Требую внимания.",
        "required": true
      },
      {
        "id": "ipc.31",
        "text": "У меня острый язык.",
        "required": true
      },
      {
        "id": "ipc.32",
        "text": "Не интересуюсь чужими проблемами.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:e8ba2480a0d2dd84b331d171022122f173fe3bd282000fe9fbb9065390b2411e"
  },
  {
    "id": "38f0768b-075f-5c80-a0a3-a55d46fd6200",
    "key": "mini-ipip-20",
    "title": "Личностные черты Mini-IPIP",
    "source": {
      "url": "https://www.ipip.ori.org/MiniIPIPKey.htm",
      "title": "Mini-IPIP Scoring Key",
      "permission": "public-domain",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "retrievedAt": "2026-10-02",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "sourceContentHash": "sha256:a9451a4356aaf8a7b83cb8d7e23807dfc7c7915dd91b49221c9ced6ba551eea9",
      "translationSourceDefinitionId": "921c3ba9-2c20-5763-867f-29553cd491cd",
      "translationSourceContentHash": "sha256:90b6a606ad9ff09a80379e983caf58be69d8a70072fde24c7172bb43aa0240eb",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering",
      "reviewedAt": "2026-12-08"
    },
    "factors": [
      {
        "key": "extraversion",
        "max": 20,
        "min": 4,
        "label": "Extraversion"
      },
      {
        "key": "agreeableness",
        "max": 20,
        "min": 4,
        "label": "Agreeableness"
      },
      {
        "key": "conscientiousness",
        "max": 20,
        "min": 4,
        "label": "Conscientiousness"
      },
      {
        "key": "neuroticism",
        "max": 20,
        "min": 4,
        "label": "Neuroticism"
      },
      {
        "key": "intellect_imagination",
        "max": 20,
        "min": 4,
        "label": "Intellect / Imagination"
      }
    ],
    "version": "v1",
    "questions": [
      {
        "id": "mini-ipip-20.en.01",
        "text": "Я душа компании.",
        "keyed": "+",
        "factor": "extraversion",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.02",
        "text": "Сочувствую чувствам других.",
        "keyed": "+",
        "factor": "agreeableness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.03",
        "text": "Сразу выполняю домашние дела.",
        "keyed": "+",
        "factor": "conscientiousness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.04",
        "text": "У меня часто меняется настроение.",
        "keyed": "+",
        "factor": "neuroticism",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.05",
        "text": "У меня яркое воображение.",
        "keyed": "+",
        "factor": "intellect_imagination",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.06",
        "text": "Мало разговариваю.",
        "keyed": "-",
        "factor": "extraversion",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.07",
        "text": "Не интересуюсь чужими проблемами.",
        "keyed": "-",
        "factor": "agreeableness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.08",
        "text": "Часто забываю класть вещи на свои места.",
        "keyed": "-",
        "factor": "conscientiousness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.09",
        "text": "Большую часть времени чувствую себя расслабленно.",
        "keyed": "-",
        "factor": "neuroticism",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.10",
        "text": "Не интересуюсь абстрактными идеями.",
        "keyed": "-",
        "factor": "intellect_imagination",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.11",
        "text": "Общаюсь со многими разными людьми на вечеринках.",
        "keyed": "+",
        "factor": "extraversion",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.12",
        "text": "Чувствую эмоции других.",
        "keyed": "+",
        "factor": "agreeableness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.13",
        "text": "Люблю порядок.",
        "keyed": "+",
        "factor": "conscientiousness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.14",
        "text": "Легко расстраиваюсь.",
        "keyed": "+",
        "factor": "neuroticism",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.15",
        "text": "Мне трудно понимать абстрактные идеи.",
        "keyed": "-",
        "factor": "intellect_imagination",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.16",
        "text": "Держусь в тени.",
        "keyed": "-",
        "factor": "extraversion",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.17",
        "text": "Не особенно интересуюсь другими людьми.",
        "keyed": "-",
        "factor": "agreeableness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.18",
        "text": "Устраиваю беспорядок.",
        "keyed": "-",
        "factor": "conscientiousness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.19",
        "text": "Редко унываю.",
        "keyed": "-",
        "factor": "neuroticism",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.20",
        "text": "У меня не очень хорошее воображение.",
        "keyed": "-",
        "factor": "intellect_imagination",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "mini-ipip-20",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "contentHash": "sha256:74a4ece80f7d209a9510e8b2a0ae70ceb09f9763c7f1f00b38c8aa51e9a80e5c"
  },
  {
    "id": "386cf491-f3a9-5a6d-aaa3-46b2becc5cca",
    "key": "ipip-locus-of-control-internality-10",
    "title": "Внутренний локус контроля",
    "source": {
      "url": "https://ipip.ori.org/newSingleConstructsKey.htm",
      "title": "International Personality Item Pool — Locus of Control: Internality",
      "citation": "Levenson (1981), comparator cited by the IPIP single-construct table; implemented form: individual 10-item IPIP control-beliefs scale, not the original Levenson scale.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newSingleConstructs.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate stronger self-reported internal control beliefs. This is not evidence that a person controls every outcome, and it must not be used to blame someone for adverse circumstances.",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationSourceDefinitionId": "3cd0d016-d40e-5837-a90c-36fb9c794ace",
      "translationSourceContentHash": "sha256:4bab4e91124abd7a1034e4221dadbd2794f4ecf39a1192924c6a72e1e9b2f65c",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.locus_of_control_internality",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-locus-of-control-internality-10.01",
            "ipip-locus-of-control-internality-10.02",
            "ipip-locus-of-control-internality-10.03",
            "ipip-locus-of-control-internality-10.04",
            "ipip-locus-of-control-internality-10.05",
            "ipip-locus-of-control-internality-10.06",
            "ipip-locus-of-control-internality-10.07",
            "ipip-locus-of-control-internality-10.08",
            "ipip-locus-of-control-internality-10.09",
            "ipip-locus-of-control-internality-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-locus-of-control-internality-10.07",
            "ipip-locus-of-control-internality-10.08",
            "ipip-locus-of-control-internality-10.09",
            "ipip-locus-of-control-internality-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Locus of Control: Internality"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-locus-of-control-internality-10.01",
        "text": "Считаю, что мой успех зависит от способностей, а не от удачи.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.02",
        "text": "Считаю, что события в моей жизни определяются только мной.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.03",
        "text": "Просто знаю, что добьюсь успеха.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.04",
        "text": "Считаю, что упорным трудом человек может добиться чего угодно.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.05",
        "text": "Мне комфортно с самим собой.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.06",
        "text": "Всегда знаю, почему поступаю так или иначе.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.07",
        "text": "Везде вижу трудности.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.08",
        "text": "Считаю, что несчастья происходят из-за невезения.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.09",
        "text": "Не могу справляться самостоятельно.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.10",
        "text": "Чувствую, что в моей жизни нет направления.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:cf134b9efc14f96cd8f2cf9d48ff4efd3c09eedbc6ad83293167b5f69979cc70"
  },
  {
    "id": "ff188d3b-8998-5788-a1d0-32856f5b1a25",
    "key": "ipip-aspect-industriousness-10",
    "title": "Трудолюбие",
    "source": {
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "title": "IPIP item sets of the Big Five Aspects Scales (BFAS)",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93, 880–896.",
      "permission": "Public-domain IPIP items; only aspect sets containing no items explicitly flagged as outside-IPIP-origin on the BFAS source page.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "One original-English 10-item aspect scored descriptively (mean 1–5). No clinical cutoff or diagnosis.",
      "translationSourceDefinitionId": "674407f4-04f2-5cfc-a9a1-2ba8702fe8a4",
      "translationSourceContentHash": "sha256:04e6c71c699c983908c11b88dcb752c7482c30774b8a9978936b12a4b398071d",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.industriousness",
          "max": 5,
          "min": 1,
          "items": [
            "bfas.ipip_aspect_industriousness_10.01",
            "bfas.ipip_aspect_industriousness_10.02",
            "bfas.ipip_aspect_industriousness_10.03",
            "bfas.ipip_aspect_industriousness_10.04",
            "bfas.ipip_aspect_industriousness_10.05",
            "bfas.ipip_aspect_industriousness_10.06",
            "bfas.ipip_aspect_industriousness_10.07",
            "bfas.ipip_aspect_industriousness_10.08",
            "bfas.ipip_aspect_industriousness_10.09",
            "bfas.ipip_aspect_industriousness_10.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.ipip_aspect_industriousness_10.05",
            "bfas.ipip_aspect_industriousness_10.06",
            "bfas.ipip_aspect_industriousness_10.07",
            "bfas.ipip_aspect_industriousness_10.08",
            "bfas.ipip_aspect_industriousness_10.09",
            "bfas.ipip_aspect_industriousness_10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Industriousness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "bfas.ipip_aspect_industriousness_10.01",
        "text": "Выполняю свои планы.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.02",
        "text": "Заканчиваю то, что начинаю.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.03",
        "text": "Быстро справляюсь с делами.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.04",
        "text": "Всегда знаю, что делаю.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.05",
        "text": "Трачу время впустую.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.06",
        "text": "Мне трудно приступить к работе.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.07",
        "text": "Порчу дело.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.08",
        "text": "Не сосредотачиваюсь на текущей задаче.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.09",
        "text": "Откладываю принятие решений.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.10",
        "text": "Легко отвлекаюсь.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:f8fa824e783e1c2a47bc5d24f32d53255f44575bed13ac3655fba7fa38fb23a2"
  },
  {
    "id": "d2fb5cb9-3ea6-5a17-aa62-1f053f6f0768",
    "key": "ipip-optimism-10",
    "title": "Оптимизм",
    "source": {
      "url": "https://ipip.ori.org/newSingleConstructsKey.htm",
      "title": "International Personality Item Pool — Optimism",
      "citation": "Scheier, Carver & Bridges (1994), comparator cited by the IPIP single-construct table; implemented form: 10-item IPIP representation.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newSingleConstructs.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate more self-reported optimism in this IPIP item set. This is not the original Life Orientation Test or LOT-R and does not measure mental health or guarantee future success.",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationSourceDefinitionId": "3bcd58c5-07d2-522a-ade3-ee97081c7915",
      "translationSourceContentHash": "sha256:9aad38d04d3e172962eb97080d8257bc94f23d1648e7e6d7eb1963e4fa3aaa32",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.optimism",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-optimism-10.01",
            "ipip-optimism-10.02",
            "ipip-optimism-10.03",
            "ipip-optimism-10.04",
            "ipip-optimism-10.05",
            "ipip-optimism-10.06",
            "ipip-optimism-10.07",
            "ipip-optimism-10.08",
            "ipip-optimism-10.09",
            "ipip-optimism-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-optimism-10.05",
            "ipip-optimism-10.06",
            "ipip-optimism-10.07",
            "ipip-optimism-10.08",
            "ipip-optimism-10.09",
            "ipip-optimism-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Optimism"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-optimism-10.01",
        "text": "Просто знаю, что добьюсь успеха.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.02",
        "text": "Мне комфортно с самим собой.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.03",
        "text": "Редко унываю.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.04",
        "text": "Смотрю на светлую сторону жизни.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.05",
        "text": "Мрачно смотрю на будущее.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.06",
        "text": "Чувствую, что в моей жизни нет направления.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.07",
        "text": "Не люблю себя.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.08",
        "text": "Часто унываю.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.09",
        "text": "Везде вижу трудности.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.10",
        "text": "Часто бываю в плохом настроении.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:bb2cef909e5ca78a5cb40b8c63831f6d51c47ba4ac958947b35bb16973b2cd01"
  },
  {
    "id": "0e0dcb60-c959-5e7b-a970-f2258503fd9c",
    "key": "rses-10",
    "title": "Самооценка",
    "source": {
      "url": "https://socy.umd.edu/about-us/using-rosenberg-self-esteem-scale",
      "title": "Rosenberg Self-Esteem Scale (RSES)",
      "citation": "Rosenberg M. Society and the Adolescent Self-Image. Princeton University Press; 1965.",
      "permission": "University of Maryland Sociology Department: public domain; free reuse and adaptations with attribution.",
      "reviewedAt": "2026-12-08",
      "interpretation": "Self-report questionnaire for discussion; not a diagnosis or personalized medical guidance.",
      "translationSourceDefinitionId": "cd9f2026-0005-5bc1-8e42-7a912a620005",
      "translationSourceContentHash": "sha256:12b7cf0a24a21f2b89eec5456fa46fc277ba800ffb3e14a0d51aa9d82212be7a",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "UMD public domain and adaptation with attribution; compare published local forms before release"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "resources.rses_10.total",
          "max": 30,
          "min": 0,
          "items": [
            "rses10.01",
            "rses10.02",
            "rses10.03",
            "rses10.04",
            "rses10.05",
            "rses10.06",
            "rses10.07",
            "rses10.08",
            "rses10.09",
            "rses10.10"
          ],
          "method": "sum",
          "direction": "higher-reported-resource",
          "reverseItems": [
            "rses10.03",
            "rses10.05",
            "rses10.08",
            "rses10.09",
            "rses10.10"
          ],
          "dimensionClass": "resources",
          "sourceConstruct": "Rosenberg Self-Esteem Scale (RSES)"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "rses10.01",
        "text": "Я чувствую себя достойным человеком, по крайней мере не хуже других.",
        "required": true
      },
      {
        "id": "rses10.02",
        "text": "Я считаю, что у меня есть ряд хороших качеств.",
        "required": true
      },
      {
        "id": "rses10.03",
        "text": "В целом я склонен считать себя неудачником.",
        "required": true
      },
      {
        "id": "rses10.04",
        "text": "Я способен справляться с делами не хуже большинства других людей.",
        "required": true
      },
      {
        "id": "rses10.05",
        "text": "Мне кажется, что мне мало чем можно гордиться.",
        "required": true
      },
      {
        "id": "rses10.06",
        "text": "Я отношусь к себе положительно.",
        "required": true
      },
      {
        "id": "rses10.07",
        "text": "В целом я доволен собой.",
        "required": true
      },
      {
        "id": "rses10.08",
        "text": "Я хотел бы больше уважать себя.",
        "required": true
      },
      {
        "id": "rses10.09",
        "text": "Временами я определённо чувствую себя бесполезным.",
        "required": true
      },
      {
        "id": "rses10.10",
        "text": "Временами думаю, что я ни на что не гожусь.",
        "required": true
      }
    ],
    "timeframe": "general",
    "scoringKey": "configured",
    "answerScale": {
      "max": 3,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совершенно не согласен",
      "Не согласен",
      "Согласен",
      "Полностью согласен"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:d41ab7050c5df999fa90a205aeca4da275912b8993dcc0b757de557b9674f816"
  },
  {
    "id": "2a75a125-7102-58db-ade1-cd3b3c20ccdc",
    "key": "ipip-via-r-teamwork-4",
    "title": "Командная работа",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "2aab919b-5283-586d-a2e5-380c8267812c",
      "translationSourceContentHash": "sha256:b850792cb8635c46151e3dd808f74412c60fb7446425a22c459ba47a52c3d44e",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.teamwork",
          "max": 5,
          "min": 1,
          "items": [
            "via.teamwork.01",
            "via.teamwork.02",
            "via.teamwork.03",
            "via.teamwork.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.teamwork.03",
            "via.teamwork.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Teamwork and loyalty"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.teamwork.01",
        "text": "Я очень преданный человек.",
        "required": true
      },
      {
        "id": "via.teamwork.02",
        "text": "Поддерживаю товарищей по команде или членов своей группы.",
        "required": true
      },
      {
        "id": "via.teamwork.03",
        "text": "У меня плохо получается работать в группе.",
        "required": true
      },
      {
        "id": "via.teamwork.04",
        "text": "Предпочитаю делать всё в одиночку.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:2b4691f1028b64ff98ecc2a62e1f151e808e82ece55ec9995f3abf1fe10c5d16"
  },
  {
    "id": "edf55e35-ea6d-5d46-a63e-72d1eddb8c14",
    "key": "ipip-via-r-judgment-4",
    "title": "Взвешенность суждений",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "ac939bcb-bfb1-51ba-bd84-ba22f6e45aa1",
      "translationSourceContentHash": "sha256:b17a253ce9f86ea60d57eaf24c3aafa71278536ab171ee3a4a2410291cecd638",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.judgment",
          "max": 5,
          "min": 1,
          "items": [
            "via.judgment.01",
            "via.judgment.02",
            "via.judgment.03",
            "via.judgment.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.judgment.03",
            "via.judgment.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Judgment and open-mindedness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.judgment.01",
        "text": "Взвешиваю все за и против.",
        "required": true
      },
      {
        "id": "via.judgment.02",
        "text": "Друзья ценят меня за здравые суждения.",
        "required": true
      },
      {
        "id": "via.judgment.03",
        "text": "Не склонен критически обдумывать вещи.",
        "required": true
      },
      {
        "id": "via.judgment.04",
        "text": "При принятии решений не рассматриваю разные возможности.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:34ee8522b09e302fdd387bbd2e92bcc3cb3ce316a9bb937841a8d8f756b615b5"
  },
  {
    "id": "9493d11c-9514-50a8-a7f9-f5f065c788ba",
    "key": "ipip-via-r-love-of-learning-4",
    "title": "Любовь к обучению",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "e374c379-af17-5668-a535-2b0c5b0800a7",
      "translationSourceContentHash": "sha256:8bebcb8c5cfc649029a153f8818eb70f1bab039bb7daf51ce79d673eec4f3bb9",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.love_of_learning",
          "max": 5,
          "min": 1,
          "items": [
            "via.love_of_learning.01",
            "via.love_of_learning.02",
            "via.love_of_learning.03",
            "via.love_of_learning.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.love_of_learning.03",
            "via.love_of_learning.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Love of learning"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.love_of_learning.01",
        "text": "Я по-настоящему учусь всю жизнь.",
        "required": true
      },
      {
        "id": "via.love_of_learning.02",
        "text": "Прихожу в восторг, когда узнаю что-то новое.",
        "required": true
      },
      {
        "id": "via.love_of_learning.03",
        "text": "Не люблю узнавать новое.",
        "required": true
      },
      {
        "id": "via.love_of_learning.04",
        "text": "Не читаю научно-популярные и другие нехудожественные книги ради удовольствия.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:410e76ea6df22e97c34ecb3bb1ea03ec8bc568d94b15f3aea8d7c220e650a993"
  },
  {
    "id": "2c438806-46cc-5ea3-abab-1c6ba6346338",
    "key": "ipip-neo120-a1-trust-4",
    "title": "Доверие",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "dafc0315-5356-4f91-b3a7-10242929e588",
      "translationSourceContentHash": "sha256:015d95f0fd7e1a7657913c6b29db98823ae954d47c61dbd5002d37e259f0c5be",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.trust",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-a1-trust-4.01",
            "ipip-neo120-a1-trust-4.02",
            "ipip-neo120-a1-trust-4.03",
            "ipip-neo120-a1-trust-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-a1-trust-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Trust"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-a1-trust-4.01",
        "text": "Доверяю другим.",
        "required": true
      },
      {
        "id": "ipip-neo120-a1-trust-4.02",
        "text": "Считаю, что у других людей добрые намерения.",
        "required": true
      },
      {
        "id": "ipip-neo120-a1-trust-4.03",
        "text": "Верю тому, что говорят люди.",
        "required": true
      },
      {
        "id": "ipip-neo120-a1-trust-4.04",
        "text": "Не доверяю людям.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:a0281265e6dce063d1e6d602433f78c450f6f694ed9d156b9d3d6b8574dd9637"
  },
  {
    "id": "99cbed8e-bafe-5dcc-a4b3-1e96265c2592",
    "key": "ipip-neo120-c3-dutifulness-4",
    "title": "Ответственность",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "3c9c7617-f08c-4d9b-ba77-f7620826834f",
      "translationSourceContentHash": "sha256:1b0e49db6307ec09da7972fadafe079296a46e012949ea70d3ba2a64baf683ce",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.dutifulness",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-c3-dutifulness-4.01",
            "ipip-neo120-c3-dutifulness-4.02",
            "ipip-neo120-c3-dutifulness-4.03",
            "ipip-neo120-c3-dutifulness-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c3-dutifulness-4.03",
            "ipip-neo120-c3-dutifulness-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Dutifulness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-c3-dutifulness-4.01",
        "text": "Сдерживаю обещания.",
        "required": true
      },
      {
        "id": "ipip-neo120-c3-dutifulness-4.02",
        "text": "Говорю правду.",
        "required": true
      },
      {
        "id": "ipip-neo120-c3-dutifulness-4.03",
        "text": "Нарушаю правила.",
        "required": true
      },
      {
        "id": "ipip-neo120-c3-dutifulness-4.04",
        "text": "Нарушаю свои обещания.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:fed0adb06db6d5e2546038a4b4479f36e0610d09d414f919b08559375b322bf3"
  },
  {
    "id": "59b971e3-a7ba-5e93-a7a8-bdc7b6a226af",
    "key": "ipip-neo120-c4-achievement-striving-4",
    "title": "Стремление к достижениям",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "d9cc6c57-7d74-4bd2-a6b0-fdf60bcb8854",
      "translationSourceContentHash": "sha256:ab068520ca055925759af636cd40039cafed6004b2891cf67a18cb9f3ae92a08",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.achievement_striving",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-c4-achievement-striving-4.01",
            "ipip-neo120-c4-achievement-striving-4.02",
            "ipip-neo120-c4-achievement-striving-4.03",
            "ipip-neo120-c4-achievement-striving-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c4-achievement-striving-4.03",
            "ipip-neo120-c4-achievement-striving-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Achievement striving"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-c4-achievement-striving-4.01",
        "text": "Делаю больше, чем от меня ожидают.",
        "required": true
      },
      {
        "id": "ipip-neo120-c4-achievement-striving-4.02",
        "text": "Усердно работаю.",
        "required": true
      },
      {
        "id": "ipip-neo120-c4-achievement-striving-4.03",
        "text": "Вкладываю мало времени и усилий в свою работу.",
        "required": true
      },
      {
        "id": "ipip-neo120-c4-achievement-striving-4.04",
        "text": "Работаю ровно столько, сколько нужно, чтобы справиться с минимумом.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:3722cbbe141b951f18be975bbaf54a95818ea1ddde001dc12fefd78d4422ba8a"
  },
  {
    "id": "b843ed57-f053-50f8-a345-9be9486a502e",
    "key": "ipip-neo120-c5-self-discipline-4",
    "title": "Самодисциплина",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "fb005b63-652d-4ac2-bf42-a83315431eb2",
      "translationSourceContentHash": "sha256:66dc3e501b6ef9a8024a3e8c36418b3bcb62b7223221e2c0d0140643b937f8bc",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.self_discipline",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-c5-self-discipline-4.01",
            "ipip-neo120-c5-self-discipline-4.02",
            "ipip-neo120-c5-self-discipline-4.03",
            "ipip-neo120-c5-self-discipline-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c5-self-discipline-4.03",
            "ipip-neo120-c5-self-discipline-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Self-discipline"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-c5-self-discipline-4.01",
        "text": "Всегда готов к делам.",
        "required": true
      },
      {
        "id": "ipip-neo120-c5-self-discipline-4.02",
        "text": "Осуществляю свои планы.",
        "required": true
      },
      {
        "id": "ipip-neo120-c5-self-discipline-4.03",
        "text": "Трачу время впустую.",
        "required": true
      },
      {
        "id": "ipip-neo120-c5-self-discipline-4.04",
        "text": "Мне трудно приступить к задачам.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:83162bcd9a3d27b393005720a426169a83d76bd7cafbf8536629d92b49f9c014"
  },
  {
    "id": "c4be6b82-a3be-5c3a-aedf-52a55fde50ce",
    "key": "ipip-neo120-c6-cautiousness-4",
    "title": "Осмотрительность",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "529b9a96-f759-4e7c-8b2f-8a3b9c9323d0",
      "translationSourceContentHash": "sha256:b92897c2cde20a06bc0d2866ff957c8d1b0d2f5570094a7d6c6eb32c2c611f06",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.cautiousness",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-c6-cautiousness-4.01",
            "ipip-neo120-c6-cautiousness-4.02",
            "ipip-neo120-c6-cautiousness-4.03",
            "ipip-neo120-c6-cautiousness-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c6-cautiousness-4.01",
            "ipip-neo120-c6-cautiousness-4.02",
            "ipip-neo120-c6-cautiousness-4.03",
            "ipip-neo120-c6-cautiousness-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Cautiousness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-c6-cautiousness-4.01",
        "text": "Бросаюсь в дела, не подумав.",
        "required": true
      },
      {
        "id": "ipip-neo120-c6-cautiousness-4.02",
        "text": "Принимаю поспешные решения.",
        "required": true
      },
      {
        "id": "ipip-neo120-c6-cautiousness-4.03",
        "text": "Тороплюсь браться за дела.",
        "required": true
      },
      {
        "id": "ipip-neo120-c6-cautiousness-4.04",
        "text": "Действую не задумываясь.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:feded673eda8a074e11f69ec117d6520a1abe09cb762626fd2928d9625f6bb4c"
  },
  {
    "id": "188950f7-370c-5013-a693-587033c0a4b4",
    "key": "ipip-neo120-e3-assertiveness-4",
    "title": "Ассертивность",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "8c947960-add8-48c8-bc52-6fb11bd65875",
      "translationSourceContentHash": "sha256:777caa38c85752e262ca368b11a1991a312658dad938b28ba8b64b61e8ba6b74",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.assertiveness",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-e3-assertiveness-4.01",
            "ipip-neo120-e3-assertiveness-4.02",
            "ipip-neo120-e3-assertiveness-4.03",
            "ipip-neo120-e3-assertiveness-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-e3-assertiveness-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Assertiveness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-e3-assertiveness-4.01",
        "text": "Беру руководство на себя.",
        "required": true
      },
      {
        "id": "ipip-neo120-e3-assertiveness-4.02",
        "text": "Стараюсь вести за собой других.",
        "required": true
      },
      {
        "id": "ipip-neo120-e3-assertiveness-4.03",
        "text": "Беру ситуацию под свой контроль.",
        "required": true
      },
      {
        "id": "ipip-neo120-e3-assertiveness-4.04",
        "text": "Жду, пока другие возьмут инициативу.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:17032896446f059d3120f98a4c1ed68253feba1be3c9c15c91b99dc98f2b9f34"
  },
  {
    "id": "3578e5b0-bb86-5932-aaa8-7a8dc5c8b0db",
    "key": "ipip-aspect-orderliness-10",
    "title": "Организованность",
    "source": {
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "title": "IPIP item sets of the Big Five Aspects Scales (BFAS)",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93, 880–896.",
      "permission": "Public-domain IPIP items; only aspect sets containing no items explicitly flagged as outside-IPIP-origin on the BFAS source page.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "One original-English 10-item aspect scored descriptively (mean 1–5). No clinical cutoff or diagnosis.",
      "translationSourceDefinitionId": "918240af-eb81-514b-ad1f-a7d9d6f60bff",
      "translationSourceContentHash": "sha256:93f411874648fb1734db5bf18b0721a8341067635284f22c34f9c160a7b18e55",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.orderliness",
          "max": 5,
          "min": 1,
          "items": [
            "bfas.ipip_aspect_orderliness_10.01",
            "bfas.ipip_aspect_orderliness_10.02",
            "bfas.ipip_aspect_orderliness_10.03",
            "bfas.ipip_aspect_orderliness_10.04",
            "bfas.ipip_aspect_orderliness_10.05",
            "bfas.ipip_aspect_orderliness_10.06",
            "bfas.ipip_aspect_orderliness_10.07",
            "bfas.ipip_aspect_orderliness_10.08",
            "bfas.ipip_aspect_orderliness_10.09",
            "bfas.ipip_aspect_orderliness_10.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.ipip_aspect_orderliness_10.07",
            "bfas.ipip_aspect_orderliness_10.08",
            "bfas.ipip_aspect_orderliness_10.09",
            "bfas.ipip_aspect_orderliness_10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Orderliness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "bfas.ipip_aspect_orderliness_10.01",
        "text": "Люблю порядок.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.02",
        "text": "Содержу вещи в порядке.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.03",
        "text": "Следую расписанию.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.04",
        "text": "Хочу, чтобы всё было именно как надо.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.05",
        "text": "Слежу за соблюдением правил.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.06",
        "text": "Хочу, чтобы была учтена каждая деталь.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.07",
        "text": "Оставляю свои вещи где попало.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.08",
        "text": "Меня не беспокоят неаккуратные люди.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.09",
        "text": "Меня не беспокоит беспорядок.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.10",
        "text": "Не люблю рутину.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:a2e6037e3b2a5efb0c4b4ee877628b6949081abf7da264c21744a6fdfca6ce6c"
  },
  {
    "id": "62047ab8-2621-5e40-aa07-58a94263213a",
    "key": "ipip-via-r-curiosity-4",
    "title": "Любознательность",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "a73591ea-aa21-5dbd-a524-ed04ecbe688f",
      "translationSourceContentHash": "sha256:164ea9630780cbf614116351683339437b5c28cd7076117b0c7478eca37a1b13",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.curiosity",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_curiosity_4.01",
            "viar.ipip_via_r_curiosity_4.02",
            "viar.ipip_via_r_curiosity_4.03",
            "viar.ipip_via_r_curiosity_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_curiosity_4.03",
            "viar.ipip_via_r_curiosity_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Curiosity"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_curiosity_4.01",
        "text": "Меня увлекают самые разные занятия.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_curiosity_4.02",
        "text": "Могу найти что-то интересное в любой ситуации.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_curiosity_4.03",
        "text": "Мне не так уж интересно узнавать о мире.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_curiosity_4.04",
        "text": "У меня мало интересов.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:243c5450ea27c9e05e9d4c8a121f10a6a291fcc2774ebb3b2b058aa57a038aac"
  },
  {
    "id": "e93732ba-dbeb-50cb-a1f6-f02cd0979ff9",
    "key": "ipip-via-r-perseverance-4",
    "title": "Настойчивость",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "39bc7056-3b0e-5377-aac8-34f30bb26676",
      "translationSourceContentHash": "sha256:7fdef804146664b189154653d856946b7d275b192b4b5832442418c2a41fda9d",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.perseverance",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_perseverance_4.01",
            "viar.ipip_via_r_perseverance_4.02",
            "viar.ipip_via_r_perseverance_4.03",
            "viar.ipip_via_r_perseverance_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_perseverance_4.03",
            "viar.ipip_via_r_perseverance_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Perseverance"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_perseverance_4.01",
        "text": "Не бросаю задачу, пока она не завершена.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_perseverance_4.02",
        "text": "Довожу дела до конца, несмотря на препятствия.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_perseverance_4.03",
        "text": "Не заканчиваю начатое.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_perseverance_4.04",
        "text": "Легко сдаюсь.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:b260f8ab4fc3d974e81b063b58e28258d7039fc0f6d110598387bb57c0a1db93"
  },
  {
    "id": "8f4e8a19-0491-50d8-acf0-0b192083c087",
    "key": "ipip-via-r-creativity-4",
    "title": "Креативность",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "1833e942-2887-54cf-a1db-270e6c566b05",
      "translationSourceContentHash": "sha256:0abdbd7e8b1432dea5ad37eea960d71251284dcd59a0f25a702de0ec80687fef",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.creativity",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_creativity_4.01",
            "viar.ipip_via_r_creativity_4.02",
            "viar.ipip_via_r_creativity_4.03",
            "viar.ipip_via_r_creativity_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_creativity_4.03",
            "viar.ipip_via_r_creativity_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Originality / creativity"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_creativity_4.01",
        "text": "Придумываю новые способы делать вещи.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_creativity_4.02",
        "text": "Мыслю оригинально.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_creativity_4.03",
        "text": "Окружающие не считают, что у меня новые и необычные идеи.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_creativity_4.04",
        "text": "Не испытываю особого стремления сделать что-то оригинальное.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:cced5e3edd2087ed6e878e937855cccc0f006bdb92a3dde50023a6d5839f580f"
  },
  {
    "id": "2c39cd4a-9259-5f40-ad8f-64557f15ffbf",
    "key": "ipip-via-r-zest-4",
    "title": "Жизненный энтузиазм",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "c7da129b-23b9-5b9d-a92b-b8b13e6cf482",
      "translationSourceContentHash": "sha256:1e54753d89c37efd782cc28eb2b70862c83417daf08d1af419a07a1f007f32ee",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.zest",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_zest_4.01",
            "viar.ipip_via_r_zest_4.02",
            "viar.ipip_via_r_zest_4.03",
            "viar.ipip_via_r_zest_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_zest_4.03",
            "viar.ipip_via_r_zest_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Vitality / zest"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_zest_4.01",
        "text": "Просыпаюсь с воодушевлением от возможностей нового дня.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_zest_4.02",
        "text": "С нетерпением жду каждого нового дня.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_zest_4.03",
        "text": "Меня описывают как ворчливого человека.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_zest_4.04",
        "text": "У меня мало энергии.",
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
      "Совсем не похоже на меня",
      "Скорее не похоже на меня",
      "Ни похоже, ни не похоже",
      "Скорее похоже на меня",
      "Очень похоже на меня"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:a392073e57832a285463c1274d1b121f64caeaf95d56956efb53d04fe9c5d5cb"
  },
  {
    "id": "1fc59a4c-e6b2-5e19-a5e5-9768b696c97c",
    "key": "phq-9",
    "title": "PHQ-9 · Депрессивные симптомы",
    "source": {
      "url": "https://cde.nlm.nih.gov/formView?tinyId=mJsGoMU1m",
      "title": "Patient Health Questionnaire 9 (PHQ-9)",
      "permission": "no-permission-required-to-reproduce-translate-display-distribute",
      "retrievedAt": "2026-10-05",
      "translationSourceDefinitionId": "a251ab33-c65a-4eaf-a74c-43e4cb219c4c",
      "translationSourceContentHash": "sha256:04e213b6b64ccc7534d493d3c567d3adc7ca7a5e606c8ef2990449c4ee812b58",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Перевод Holistic House; независимая психометрическая валидация данной языковой версии не подтверждена.",
      "translationBasis": "Existing repo Russian transcription in wellbeing-golden.mjs; PHQ reproduction and translation permission; retain canonical safety item.",
      "reviewedAt": "2026-12-08"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.phq9.total",
          "max": 27,
          "min": 0,
          "items": [
            "phq9.01",
            "phq9.02",
            "phq9.03",
            "phq9.04",
            "phq9.05",
            "phq9.06",
            "phq9.07",
            "phq9.08",
            "phq9.09"
          ],
          "method": "sum",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Depressive symptom burden"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "phq9.01",
        "text": "Вам не хотелось ничего делать",
        "required": true
      },
      {
        "id": "phq9.02",
        "text": "У Вас было плохое настроение, Вы были подавлены или испытывали чувство безысходности",
        "required": true
      },
      {
        "id": "phq9.03",
        "text": "Вам было трудно заснуть, у Вас был прерывистый сон, или Вы слишком много спали",
        "required": true
      },
      {
        "id": "phq9.04",
        "text": "Вы были утомлены, или у Вас было мало сил",
        "required": true
      },
      {
        "id": "phq9.05",
        "text": "У Вас был плохой аппетит, или Вы переедали",
        "required": true
      },
      {
        "id": "phq9.06",
        "text": "Вы плохо о себе думали: считали себя неудачником (неудачницей), или были в себе разочарованы, или считали, что подвели свою семью",
        "required": true
      },
      {
        "id": "phq9.07",
        "text": "Вам было трудно сосредоточиться (например, на чтении газеты или на просмотре телепередач)",
        "required": true
      },
      {
        "id": "phq9.08",
        "text": "Вы двигались или говорили настолько медленно, что окружающие это замечали? Или, наоборот, Вы были настолько суетливы или взбудоражены, что двигались гораздо больше обычного",
        "required": true
      },
      {
        "id": "phq9.09",
        "text": "Вас посещали мысли о том, что Вам лучше было бы умереть, или о том, чтобы причинить себе какой-нибудь вред",
        "safety": {
          "type": "self_harm",
          "triggerMin": 1
        },
        "required": true
      }
    ],
    "timeframe": "past-2-weeks",
    "scoringKey": "configured",
    "answerScale": {
      "max": 3,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Ни разу",
      "Несколько дней",
      "Более недели",
      "Почти каждый день"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "suggestedRepeatDays": 14,
    "contentHash": "sha256:ac0ac1d4f8ff64898828002e84a77fe13788902783bb0ed0a07f84b0e784e227"
  }
])
