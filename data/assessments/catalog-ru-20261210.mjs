// Source-pinned Russian editorial editions of public-domain IPIP questionnaires.
// No independent validation claim; launch requires exact published registration.
import {deepFreeze} from '../../lib/assessments/contracts.js'
import {GAD_PHQ_SHORT_RU_DEFINITIONS} from './gad-phq-short-ru-v1.mjs'
import {CESD_FULL_RU_V1,CESD_SHORT_RU_V1} from './cesd-localized-editions-v1.mjs'
export const CATALOG_RU_DEFINITIONS=deepFreeze([
  {
    "id": "5257ea77-80fd-88c6-83fe-1015f5d162cb",
    "key": "ipip-aspect-compassion-10",
    "title": "Сострадание и эмпатия (IPIP/BFAS)",
    "source": {
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "title": "IPIP item sets of the Big Five Aspects Scales (BFAS)",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93, 880–896.",
      "permission": "Public-domain IPIP items; only aspect sets containing no items explicitly flagged as outside-IPIP-origin on the BFAS source page.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "One original-English 10-item aspect scored descriptively (mean 1–5). No clinical cutoff or diagnosis.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:1860ef7842dfd9a5ee5000da7572c3b0b286b8cb226af908b2fb5dc9f8ada3fa",
      "translationSourceDefinitionId": "03b38216-fe2a-520a-a9c0-f74e8d204a28"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.compassion",
          "max": 5,
          "min": 1,
          "items": [
            "bfas.ipip_aspect_compassion_10.01",
            "bfas.ipip_aspect_compassion_10.02",
            "bfas.ipip_aspect_compassion_10.03",
            "bfas.ipip_aspect_compassion_10.04",
            "bfas.ipip_aspect_compassion_10.05",
            "bfas.ipip_aspect_compassion_10.06",
            "bfas.ipip_aspect_compassion_10.07",
            "bfas.ipip_aspect_compassion_10.08",
            "bfas.ipip_aspect_compassion_10.09",
            "bfas.ipip_aspect_compassion_10.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.ipip_aspect_compassion_10.06",
            "bfas.ipip_aspect_compassion_10.07",
            "bfas.ipip_aspect_compassion_10.08",
            "bfas.ipip_aspect_compassion_10.09",
            "bfas.ipip_aspect_compassion_10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Compassion / empathy"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "bfas.ipip_aspect_compassion_10.01",
        "text": "Чувствую эмоции других людей.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_compassion_10.02",
        "text": "Интересуюсь самочувствием других людей.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_compassion_10.03",
        "text": "Сочувствую другим людям в их переживаниях.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_compassion_10.04",
        "text": "Интересуюсь жизнью других людей.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_compassion_10.05",
        "text": "Люблю делать что-то для других.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_compassion_10.06",
        "text": "Не интересуюсь проблемами других людей.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_compassion_10.07",
        "text": "Не хочу утруждать себя заботой о потребностях других.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_compassion_10.08",
        "text": "Равнодушно отношусь к чувствам других людей.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_compassion_10.09",
        "text": "Не уделяю времени другим людям.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_compassion_10.10",
        "text": "Мне не свойственна душевная мягкость.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:e9ad647b96c9f02104e4b2bab6f247718a4e7f4ebdb5a9c6b6172b77cc30b1f3",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "d681cba7-356a-838a-837f-e5facdaf8dd2",
    "key": "ipip-aspect-intellect-10",
    "title": "Интеллектуальная вовлечённость (IPIP/BFAS)",
    "source": {
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "title": "IPIP item sets of the Big Five Aspects Scales (BFAS)",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93, 880–896.",
      "permission": "Public-domain IPIP items; only aspect sets containing no items explicitly flagged as outside-IPIP-origin on the BFAS source page.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "One original-English 10-item aspect scored descriptively (mean 1–5). No clinical cutoff or diagnosis.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:2780b06c9d987f20cb7f02f4d9e3b6a1e66a40ebad337590f16b3ff25364bfd5",
      "translationSourceDefinitionId": "fc6dc5c8-3642-53c8-a118-4435f2c9aa6a"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.intellect",
          "max": 5,
          "min": 1,
          "items": [
            "bfas.ipip_aspect_intellect_10.01",
            "bfas.ipip_aspect_intellect_10.02",
            "bfas.ipip_aspect_intellect_10.03",
            "bfas.ipip_aspect_intellect_10.04",
            "bfas.ipip_aspect_intellect_10.05",
            "bfas.ipip_aspect_intellect_10.06",
            "bfas.ipip_aspect_intellect_10.07",
            "bfas.ipip_aspect_intellect_10.08",
            "bfas.ipip_aspect_intellect_10.09",
            "bfas.ipip_aspect_intellect_10.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.ipip_aspect_intellect_10.07",
            "bfas.ipip_aspect_intellect_10.08",
            "bfas.ipip_aspect_intellect_10.09",
            "bfas.ipip_aspect_intellect_10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Intellectual engagement"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "bfas.ipip_aspect_intellect_10.01",
        "text": "Быстро схватываю суть.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_intellect_10.02",
        "text": "Могу обрабатывать большой объём информации.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_intellect_10.03",
        "text": "Люблю решать сложные задачи.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_intellect_10.04",
        "text": "У меня богатый словарный запас.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_intellect_10.05",
        "text": "Быстро соображаю.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_intellect_10.06",
        "text": "Ясно формулирую мысли.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_intellect_10.07",
        "text": "Мне трудно понимать абстрактные идеи.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_intellect_10.08",
        "text": "Избегаю философских обсуждений.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_intellect_10.09",
        "text": "Избегаю сложных для чтения текстов.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_intellect_10.10",
        "text": "Медленно усваиваю новое.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:2a1d440826fad5238cee2f6647404a52c261cb4858656b8fc1699bc8f32bf331",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "0e8b0409-f454-803d-8e4a-c790b356db44",
    "key": "ipip-aspect-volatility-10",
    "title": "Эмоциональная изменчивость (IPIP/BFAS)",
    "source": {
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "title": "IPIP item sets of the Big Five Aspects Scales (BFAS)",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93, 880–896.",
      "permission": "Public-domain IPIP items; only aspect sets containing no items explicitly flagged as outside-IPIP-origin on the BFAS source page.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "One original-English 10-item aspect scored descriptively (mean 1–5). No clinical cutoff or diagnosis.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:ae14c686ba6291bbe82550dfc4d2936ac7897d389439b9a5c654bb7f9d097154",
      "translationSourceDefinitionId": "d6277cc3-f343-5576-afc4-2a4717387448"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.volatility",
          "max": 5,
          "min": 1,
          "items": [
            "bfas.ipip_aspect_volatility_10.01",
            "bfas.ipip_aspect_volatility_10.02",
            "bfas.ipip_aspect_volatility_10.03",
            "bfas.ipip_aspect_volatility_10.04",
            "bfas.ipip_aspect_volatility_10.05",
            "bfas.ipip_aspect_volatility_10.06",
            "bfas.ipip_aspect_volatility_10.07",
            "bfas.ipip_aspect_volatility_10.08",
            "bfas.ipip_aspect_volatility_10.09",
            "bfas.ipip_aspect_volatility_10.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.ipip_aspect_volatility_10.07",
            "bfas.ipip_aspect_volatility_10.08",
            "bfas.ipip_aspect_volatility_10.09",
            "bfas.ipip_aspect_volatility_10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Emotional volatility"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "bfas.ipip_aspect_volatility_10.01",
        "text": "Легко злюсь.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_volatility_10.02",
        "text": "Легко расстраиваюсь.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_volatility_10.03",
        "text": "Моё настроение часто меняется.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_volatility_10.04",
        "text": "Моё настроение легко меняется от подъёма к спаду и обратно.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_volatility_10.05",
        "text": "Легко прихожу в возбуждённое состояние.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_volatility_10.06",
        "text": "Меня легко взбудоражить.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_volatility_10.07",
        "text": "Редко раздражаюсь.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_volatility_10.08",
        "text": "Держу свои эмоции под контролем.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_volatility_10.09",
        "text": "Редко теряю самообладание.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_volatility_10.10",
        "text": "Меня нелегко вывести из себя.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:8670c734004b71e47302e7d2b103e5c7045c44f7b239d5d11fc7daf9bf33737f",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "ef0a9f9a-377f-82d0-8206-fe8499c15af3",
    "key": "ipip-big-five-50",
    "title": "Большая пятёрка (IPIP-50)",
    "source": {
      "url": "https://ipip.ori.org/new_ipip-50-item-scale.htm",
      "title": "IPIP Big-Five Factor Markers (50-item sample questionnaire)",
      "citation": "Goldberg, L. R. (1992). The development of markers for the Big-Five factor structure. Psychological Assessment, 4, 26–42.",
      "permission": "public-domain",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/newBigFive5broadKey.htm",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Five separate continuous descriptive trait scores (10–50). Not a diagnosis, not impairment ratings, and not targets for a therapy outcome.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:345b4697313e391676818d22197335b8e02a7271eabf3de014bf468148d3c034",
      "translationSourceDefinitionId": "9b73e2a0-142c-5d14-a9f3-c47114310350"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip50.extraversion",
          "max": 50,
          "min": 10,
          "items": [
            "ipip50.01",
            "ipip50.06",
            "ipip50.11",
            "ipip50.16",
            "ipip50.21",
            "ipip50.26",
            "ipip50.31",
            "ipip50.36",
            "ipip50.41",
            "ipip50.46"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip50.06",
            "ipip50.16",
            "ipip50.26",
            "ipip50.36",
            "ipip50.46"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Extraversion"
        },
        {
          "key": "trait.ipip50.agreeableness",
          "max": 50,
          "min": 10,
          "items": [
            "ipip50.02",
            "ipip50.07",
            "ipip50.12",
            "ipip50.17",
            "ipip50.22",
            "ipip50.27",
            "ipip50.32",
            "ipip50.37",
            "ipip50.42",
            "ipip50.47"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip50.02",
            "ipip50.12",
            "ipip50.22",
            "ipip50.32"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Agreeableness"
        },
        {
          "key": "trait.ipip50.conscientiousness",
          "max": 50,
          "min": 10,
          "items": [
            "ipip50.03",
            "ipip50.08",
            "ipip50.13",
            "ipip50.18",
            "ipip50.23",
            "ipip50.28",
            "ipip50.33",
            "ipip50.38",
            "ipip50.43",
            "ipip50.48"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip50.08",
            "ipip50.18",
            "ipip50.28",
            "ipip50.38"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Conscientiousness"
        },
        {
          "key": "trait.ipip50.emotional_stability",
          "max": 50,
          "min": 10,
          "items": [
            "ipip50.04",
            "ipip50.09",
            "ipip50.14",
            "ipip50.19",
            "ipip50.24",
            "ipip50.29",
            "ipip50.34",
            "ipip50.39",
            "ipip50.44",
            "ipip50.49"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip50.04",
            "ipip50.14",
            "ipip50.24",
            "ipip50.29",
            "ipip50.34",
            "ipip50.39",
            "ipip50.44",
            "ipip50.49"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Emotional Stability"
        },
        {
          "key": "trait.ipip50.intellect_imagination",
          "max": 50,
          "min": 10,
          "items": [
            "ipip50.05",
            "ipip50.10",
            "ipip50.15",
            "ipip50.20",
            "ipip50.25",
            "ipip50.30",
            "ipip50.35",
            "ipip50.40",
            "ipip50.45",
            "ipip50.50"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip50.10",
            "ipip50.20",
            "ipip50.30"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Intellect / Imagination"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip50.01",
        "text": "Я душа компании.",
        "required": true
      },
      {
        "id": "ipip50.02",
        "text": "Мало беспокоюсь о других людях.",
        "required": true
      },
      {
        "id": "ipip50.03",
        "text": "Всегда всё заранее подготавливаю.",
        "required": true
      },
      {
        "id": "ipip50.04",
        "text": "Легко испытываю стресс.",
        "required": true
      },
      {
        "id": "ipip50.05",
        "text": "У меня богатый словарный запас.",
        "required": true
      },
      {
        "id": "ipip50.06",
        "text": "Говорю немного.",
        "required": true
      },
      {
        "id": "ipip50.07",
        "text": "Интересуюсь людьми.",
        "required": true
      },
      {
        "id": "ipip50.08",
        "text": "Оставляю свои вещи где попало.",
        "required": true
      },
      {
        "id": "ipip50.09",
        "text": "Большую часть времени нахожусь в расслабленном состоянии.",
        "required": true
      },
      {
        "id": "ipip50.10",
        "text": "Мне трудно понимать абстрактные идеи.",
        "required": true
      },
      {
        "id": "ipip50.11",
        "text": "Чувствую себя комфортно среди людей.",
        "required": true
      },
      {
        "id": "ipip50.12",
        "text": "Оскорбляю людей.",
        "required": true
      },
      {
        "id": "ipip50.13",
        "text": "Уделяю внимание деталям.",
        "required": true
      },
      {
        "id": "ipip50.14",
        "text": "Беспокоюсь о разных вещах.",
        "required": true
      },
      {
        "id": "ipip50.15",
        "text": "У меня живое воображение.",
        "required": true
      },
      {
        "id": "ipip50.16",
        "text": "Держусь в стороне.",
        "required": true
      },
      {
        "id": "ipip50.17",
        "text": "Сочувствую другим людям в их переживаниях.",
        "required": true
      },
      {
        "id": "ipip50.18",
        "text": "Устраиваю беспорядок.",
        "required": true
      },
      {
        "id": "ipip50.19",
        "text": "Редко грущу.",
        "required": true
      },
      {
        "id": "ipip50.20",
        "text": "Не интересуюсь абстрактными идеями.",
        "required": true
      },
      {
        "id": "ipip50.21",
        "text": "Начинаю разговоры.",
        "required": true
      },
      {
        "id": "ipip50.22",
        "text": "Не интересуюсь проблемами других людей.",
        "required": true
      },
      {
        "id": "ipip50.23",
        "text": "Сразу выполняю повседневные дела.",
        "required": true
      },
      {
        "id": "ipip50.24",
        "text": "Меня легко вывести из равновесия.",
        "required": true
      },
      {
        "id": "ipip50.25",
        "text": "У меня отличные идеи.",
        "required": true
      },
      {
        "id": "ipip50.26",
        "text": "Мне мало что есть сказать.",
        "required": true
      },
      {
        "id": "ipip50.27",
        "text": "У меня мягкое сердце.",
        "required": true
      },
      {
        "id": "ipip50.28",
        "text": "Часто забываю возвращать вещи на свои места.",
        "required": true
      },
      {
        "id": "ipip50.29",
        "text": "Легко расстраиваюсь.",
        "required": true
      },
      {
        "id": "ipip50.30",
        "text": "У меня не очень хорошее воображение.",
        "required": true
      },
      {
        "id": "ipip50.31",
        "text": "На вечеринках разговариваю со множеством разных людей.",
        "required": true
      },
      {
        "id": "ipip50.32",
        "text": "Не особенно интересуюсь другими людьми.",
        "required": true
      },
      {
        "id": "ipip50.33",
        "text": "Люблю порядок.",
        "required": true
      },
      {
        "id": "ipip50.34",
        "text": "Моё настроение часто меняется.",
        "required": true
      },
      {
        "id": "ipip50.35",
        "text": "Быстро схватываю суть.",
        "required": true
      },
      {
        "id": "ipip50.36",
        "text": "Не люблю привлекать к себе внимание.",
        "required": true
      },
      {
        "id": "ipip50.37",
        "text": "Нахожу время для других людей.",
        "required": true
      },
      {
        "id": "ipip50.38",
        "text": "Уклоняюсь от своих обязанностей.",
        "required": true
      },
      {
        "id": "ipip50.39",
        "text": "У меня частые перепады настроения.",
        "required": true
      },
      {
        "id": "ipip50.40",
        "text": "Употребляю сложные слова.",
        "required": true
      },
      {
        "id": "ipip50.41",
        "text": "Не возражаю против того, чтобы быть в центре внимания.",
        "required": true
      },
      {
        "id": "ipip50.42",
        "text": "Чувствую эмоции других людей.",
        "required": true
      },
      {
        "id": "ipip50.43",
        "text": "Следую расписанию.",
        "required": true
      },
      {
        "id": "ipip50.44",
        "text": "Легко раздражаюсь.",
        "required": true
      },
      {
        "id": "ipip50.45",
        "text": "Уделяю время размышлениям.",
        "required": true
      },
      {
        "id": "ipip50.46",
        "text": "Мало говорю в присутствии незнакомых людей.",
        "required": true
      },
      {
        "id": "ipip50.47",
        "text": "Помогаю людям чувствовать себя непринуждённо.",
        "required": true
      },
      {
        "id": "ipip50.48",
        "text": "Требовательно отношусь к своей работе.",
        "required": true
      },
      {
        "id": "ipip50.49",
        "text": "Часто грущу.",
        "required": true
      },
      {
        "id": "ipip50.50",
        "text": "У меня множество идей.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:48a66d2f907f065b0a6e401d7b4c3be976785e3dd90cb62cc3a06d124060aa04",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "297c1de3-c05e-8efd-8233-59dc01f6e2cf",
    "key": "ipip-cognitive-failures-10",
    "title": "Повседневные когнитивные затруднения (IPIP)",
    "source": {
      "url": "https://ipip.ori.org/newSingleConstructsKey.htm",
      "title": "International Personality Item Pool — Cognitive Failures",
      "citation": "Broadbent, Cooper, FitzGerald & Parkes (1982), comparator cited by the IPIP single-construct table; implemented form: 10-item IPIP representation.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newSingleConstructs.htm",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate more self-reported cognitive failures in this IPIP item set. This is not a test of cognitive ability, a diagnosis or the original 25-item Cognitive Failures Questionnaire.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:afec7759133dd9096a976ea765f6ddb1b1b8f56f1427585bd78a41120cb49257",
      "translationSourceDefinitionId": "4b0e396a-4d7d-577e-87a6-0010a0511f26"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.cognitive_failures",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-cognitive-failures-10.01",
            "ipip-cognitive-failures-10.02",
            "ipip-cognitive-failures-10.03",
            "ipip-cognitive-failures-10.04",
            "ipip-cognitive-failures-10.05",
            "ipip-cognitive-failures-10.06",
            "ipip-cognitive-failures-10.07",
            "ipip-cognitive-failures-10.08",
            "ipip-cognitive-failures-10.09",
            "ipip-cognitive-failures-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-cognitive-failures-10.07",
            "ipip-cognitive-failures-10.08",
            "ipip-cognitive-failures-10.09",
            "ipip-cognitive-failures-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Cognitive Failures"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-cognitive-failures-10.01",
        "text": "Легко прихожу в замешательство.",
        "required": true
      },
      {
        "id": "ipip-cognitive-failures-10.02",
        "text": "Часто забываю разные вещи.",
        "required": true
      },
      {
        "id": "ipip-cognitive-failures-10.03",
        "text": "Позволяю своему вниманию рассеиваться.",
        "required": true
      },
      {
        "id": "ipip-cognitive-failures-10.04",
        "text": "Случается проливать жидкости.",
        "required": true
      },
      {
        "id": "ipip-cognitive-failures-10.05",
        "text": "Мне трудно удерживать информацию в памяти.",
        "required": true
      },
      {
        "id": "ipip-cognitive-failures-10.06",
        "text": "Не могу определиться с решением.",
        "required": true
      },
      {
        "id": "ipip-cognitive-failures-10.07",
        "text": "Люблю брать на себя ответственность за принятие решений.",
        "required": true
      },
      {
        "id": "ipip-cognitive-failures-10.08",
        "text": "Всегда знаю, почему поступаю так или иначе.",
        "required": true
      },
      {
        "id": "ipip-cognitive-failures-10.09",
        "text": "Сохраняю спокойствие под давлением.",
        "required": true
      },
      {
        "id": "ipip-cognitive-failures-10.10",
        "text": "Уделяю внимание деталям.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:c7df14820a2102ec9a2c4b8c879fcfd922f044384b21fde6897fd4902605729f",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "f1581af8-ecab-865d-8994-2bd51d7de729",
    "key": "ipip-locus-of-control-chance-10",
    "title": "Локус контроля: случай (IPIP)",
    "source": {
      "url": "https://ipip.ori.org/newSingleConstructsKey.htm",
      "title": "International Personality Item Pool — Locus of Control: Chance",
      "citation": "Levenson (1981), comparator cited by the IPIP single-construct table; implemented form: individual 10-item IPIP control-beliefs scale, not the original Levenson scale.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newSingleConstructs.htm",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate stronger self-reported beliefs in chance or fate as influences on outcomes. The score neither verifies those beliefs nor defines the right worldview or a mental-health problem.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:512a1d975a5293c2ae3d62d9249d2ba7d9fb405ed9ecb214b79d7000654ecbb3",
      "translationSourceDefinitionId": "8dc8c30d-7a4c-59eb-aab8-6ff7eaac9bf0"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.locus_of_control_chance",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-locus-of-control-chance-10.01",
            "ipip-locus-of-control-chance-10.02",
            "ipip-locus-of-control-chance-10.03",
            "ipip-locus-of-control-chance-10.04",
            "ipip-locus-of-control-chance-10.05",
            "ipip-locus-of-control-chance-10.06",
            "ipip-locus-of-control-chance-10.07",
            "ipip-locus-of-control-chance-10.08",
            "ipip-locus-of-control-chance-10.09",
            "ipip-locus-of-control-chance-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-locus-of-control-chance-10.07",
            "ipip-locus-of-control-chance-10.08",
            "ipip-locus-of-control-chance-10.09",
            "ipip-locus-of-control-chance-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Locus of Control: Chance"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-locus-of-control-chance-10.01",
        "text": "Считаю, что несчастья происходят из-за невезения.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-chance-10.02",
        "text": "Верю, что некоторые люди рождаются везучими.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-chance-10.03",
        "text": "Верю в силу судьбы.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-chance-10.04",
        "text": "Чувствую, что моей жизни не хватает направления.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-chance-10.05",
        "text": "Смиряюсь со своей судьбой.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-chance-10.06",
        "text": "Не знаю точно, куда движется моя жизнь.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-chance-10.07",
        "text": "Верю, что мой успех зависит от способностей, а не от удачи.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-chance-10.08",
        "text": "Мне комфортно с самим собой.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-chance-10.09",
        "text": "Просто знаю, что добьюсь успеха.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-chance-10.10",
        "text": "Нахожу хорошие решения.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:0f3674022b1d4075f16f70f31fb1edbbd1643f4b4068dd9054bf4d13a48ad60c",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "fefdd09b-fd25-89ed-8ad5-8b8e960f3b1f",
    "key": "ipip-responsive-joy-10",
    "title": "Отклик на радость других (IPIP)",
    "source": {
      "url": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
      "title": "IPIP: Barchard (2001), components related to Emotional Intelligence",
      "citation": "Barchard, K. A. (2001). Seven components potentially related to emotional intelligence, as published in the IPIP scale keys.",
      "permission": "Public-domain original IPIP scales; commercial and non-commercial use explicitly permitted.",
      "reviewedAt": "2026-10-19",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "nonDiagnostic": true,
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "A self-description trait sum; higher is not inherently healthier. Do not label clinical ability, percentile or diagnosis.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:191b04f9610931d98dab5270fc733c687a8bd05c5cc21cf052ce5e952397538c",
      "translationSourceDefinitionId": "00089afb-3905-5e84-8efb-f0566342aff5"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.responsive_joy",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-responsive-joy-10.01",
            "ipip-responsive-joy-10.02",
            "ipip-responsive-joy-10.03",
            "ipip-responsive-joy-10.04",
            "ipip-responsive-joy-10.05",
            "ipip-responsive-joy-10.06",
            "ipip-responsive-joy-10.07",
            "ipip-responsive-joy-10.08",
            "ipip-responsive-joy-10.09",
            "ipip-responsive-joy-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-responsive-joy-10.07",
            "ipip-responsive-joy-10.08",
            "ipip-responsive-joy-10.09",
            "ipip-responsive-joy-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Responsive joy"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-responsive-joy-10.01",
        "text": "Люблю смотреть, как дети открывают подарки.",
        "required": true
      },
      {
        "id": "ipip-responsive-joy-10.02",
        "text": "Обычно тоже начинаю смеяться, если окружающие смеются.",
        "required": true
      },
      {
        "id": "ipip-responsive-joy-10.03",
        "text": "Чувствую радость других людей.",
        "required": true
      },
      {
        "id": "ipip-responsive-joy-10.04",
        "text": "Заражаюсь общим воодушевлением, когда другие что-то празднуют.",
        "required": true
      },
      {
        "id": "ipip-responsive-joy-10.05",
        "text": "Хорошее настроение других людей сильно влияет на меня.",
        "required": true
      },
      {
        "id": "ipip-responsive-joy-10.06",
        "text": "Мне трудно оставаться в плохом настроении, если окружающие счастливы.",
        "required": true
      },
      {
        "id": "ipip-responsive-joy-10.07",
        "text": "Не люблю находиться рядом со счастливыми людьми, когда мне грустно.",
        "required": true
      },
      {
        "id": "ipip-responsive-joy-10.08",
        "text": "Счастье других людей на меня не влияет.",
        "required": true
      },
      {
        "id": "ipip-responsive-joy-10.09",
        "text": "Редко поддаюсь общему воодушевлению.",
        "required": true
      },
      {
        "id": "ipip-responsive-joy-10.10",
        "text": "Не люблю детские праздники по случаю дня рождения.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:c6ca5fe39f30b52d1b80c1683879d4cb4f98f52de97dacd205ccf2097de8e4ff",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": 90
  },
  {
    "id": "365f9f0b-2afe-8e4e-8d95-c6e343d8bde9",
    "key": "ipip-via-r-appreciation-beauty-4",
    "title": "Восприятие красоты (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:803f2b30412509f8a40861ce8cb34adb04285a78c17668f1438902e84cd4bb31",
      "translationSourceDefinitionId": "4282c169-808a-5a23-9c3e-bac9d2696a8d"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.appreciation_beauty",
          "max": 5,
          "min": 1,
          "items": [
            "via.appreciation_beauty.01",
            "via.appreciation_beauty.02",
            "via.appreciation_beauty.03",
            "via.appreciation_beauty.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.appreciation_beauty.03",
            "via.appreciation_beauty.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Appreciation of beauty"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.appreciation_beauty.01",
        "text": "Считаю важным жить в мире красоты.",
        "required": true
      },
      {
        "id": "via.appreciation_beauty.02",
        "text": "Испытываю глубокие чувства, когда вижу что-то красивое.",
        "required": true
      },
      {
        "id": "via.appreciation_beauty.03",
        "text": "Редко замечаю красоту окружающей природы.",
        "required": true
      },
      {
        "id": "via.appreciation_beauty.04",
        "text": "Не замечаю красоты, пока другие не обратят на неё внимание.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:e5582f34229a998c1e326f3bd68b17fffe19a1ecaa3248cc87d1217c6e54743d",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "9d071962-b8ad-8f3a-8c07-8135d7c946d9",
    "key": "ipip-via-r-core-dependability-6",
    "title": "Надёжность (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R-core-strengths_Key.html",
      "title": "IPIP-VIA-R-Based Global Core Strength Scales (Partsch, Olaru & Lechner, 2022)",
      "citation": "Partsch, M. V., Olaru, G., & Lechner, C. M. (2022). Measuring global character dimensions: Three core strengths scales. PsyArXiv.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R-core-strengths_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English six-item continuous mean, three positively and three reversely keyed responses; descriptive strengths, not diagnoses/norms. Core items overlap the 24 VIA-R strengths.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:472030fcf2bb7f64d417020e2eb9c7ede9446abfc96f3f0908f9477aeecd04f2",
      "translationSourceDefinitionId": "3d81667e-f088-5fb5-b253-8543562759bc"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.core.dependability",
          "max": 5,
          "min": 1,
          "items": [
            "via.core_dependability.01",
            "via.core_dependability.02",
            "via.core_dependability.03",
            "via.core_dependability.04",
            "via.core_dependability.05",
            "via.core_dependability.06"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.core_dependability.04",
            "via.core_dependability.05",
            "via.core_dependability.06"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Global core strength: dependability"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.core_dependability.01",
        "text": "Тщательно обдумываю свой выбор.",
        "required": true
      },
      {
        "id": "via.core_dependability.02",
        "text": "Никто не назвал бы меня высокомерным человеком.",
        "required": true
      },
      {
        "id": "via.core_dependability.03",
        "text": "Считаю, что права каждого человека одинаково важны.",
        "required": true
      },
      {
        "id": "via.core_dependability.04",
        "text": "Лгу, чтобы избежать неприятностей.",
        "required": true
      },
      {
        "id": "via.core_dependability.05",
        "text": "Теряю терпение, когда другие рассказывают мне о своих проблемах.",
        "required": true
      },
      {
        "id": "via.core_dependability.06",
        "text": "Использую других людей в своих интересах.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:ae25e71f7d50cfd7a0128ecb4fa5b8f47aff6fd939262612f9dd7d4f33e3a995",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "a03ec21c-f3e4-8987-899b-cf35e18586ff",
    "key": "ipip-via-r-core-mastery-6",
    "title": "Мастерство (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R-core-strengths_Key.html",
      "title": "IPIP-VIA-R-Based Global Core Strength Scales (Partsch, Olaru & Lechner, 2022)",
      "citation": "Partsch, M. V., Olaru, G., & Lechner, C. M. (2022). Measuring global character dimensions: Three core strengths scales. PsyArXiv.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R-core-strengths_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English six-item continuous mean, three positively and three reversely keyed responses; descriptive strengths, not diagnoses/norms. Core items overlap the 24 VIA-R strengths.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:b2b1a5bdf4649343e8facf439ee103de3f8e359aeaed39b85f881ae115050ecd",
      "translationSourceDefinitionId": "6cd07c7d-775a-5b0b-abc9-0c22d7cec774"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.core.mastery",
          "max": 5,
          "min": 1,
          "items": [
            "via.core_mastery.01",
            "via.core_mastery.02",
            "via.core_mastery.03",
            "via.core_mastery.04",
            "via.core_mastery.05",
            "via.core_mastery.06"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.core_mastery.04",
            "via.core_mastery.05",
            "via.core_mastery.06"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Global core strength: mastery"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.core_mastery.01",
        "text": "Мыслю оригинально.",
        "required": true
      },
      {
        "id": "via.core_mastery.02",
        "text": "У меня зрелый взгляд на жизнь.",
        "required": true
      },
      {
        "id": "via.core_mastery.03",
        "text": "Друзья ценят меня за способность здраво рассуждать.",
        "required": true
      },
      {
        "id": "via.core_mastery.04",
        "text": "Не отстаиваю свои убеждения.",
        "required": true
      },
      {
        "id": "via.core_mastery.05",
        "text": "Мне трудно предугадать реакцию других людей.",
        "required": true
      },
      {
        "id": "via.core_mastery.06",
        "text": "Мне трудно организовать совместную работу других людей.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:ef1d944042b14ce59eb5c64ced845b4aae3ea7b4301ac17666bd7e8e66a83523",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "2c83ae15-06ef-89a0-8cb9-a80f7adde1b5",
    "key": "ipip-via-r-core-positivity-6",
    "title": "Позитивность (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R-core-strengths_Key.html",
      "title": "IPIP-VIA-R-Based Global Core Strength Scales (Partsch, Olaru & Lechner, 2022)",
      "citation": "Partsch, M. V., Olaru, G., & Lechner, C. M. (2022). Measuring global character dimensions: Three core strengths scales. PsyArXiv.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R-core-strengths_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English six-item continuous mean, three positively and three reversely keyed responses; descriptive strengths, not diagnoses/norms. Core items overlap the 24 VIA-R strengths.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:ac178dac957f016420a331771e082346c2b65130d9e50b58edbdfa520cff727d",
      "translationSourceDefinitionId": "24df183a-da18-5e99-bba8-d4f1210e7964"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.core.positivity",
          "max": 5,
          "min": 1,
          "items": [
            "via.core_positivity.01",
            "via.core_positivity.02",
            "via.core_positivity.03",
            "via.core_positivity.04",
            "via.core_positivity.05",
            "via.core_positivity.06"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.core_positivity.04",
            "via.core_positivity.05",
            "via.core_positivity.06"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Global core strength: positivity"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.core_positivity.01",
        "text": "Сохраняю надежду, несмотря на трудности.",
        "required": true
      },
      {
        "id": "via.core_positivity.02",
        "text": "С нетерпением жду каждого нового дня.",
        "required": true
      },
      {
        "id": "via.core_positivity.03",
        "text": "Знаю, что в моей жизни есть люди, которые заботятся обо мне так же, как о себе.",
        "required": true
      },
      {
        "id": "via.core_positivity.04",
        "text": "Нахожу мало поводов для благодарности в своей жизни.",
        "required": true
      },
      {
        "id": "via.core_positivity.05",
        "text": "Мне трудно прощать других.",
        "required": true
      },
      {
        "id": "via.core_positivity.06",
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
    "contentHash": "sha256:d9e078d545ae9bb936d4b9687c6714014b01b75062e8493c186146bd602c0fb4",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "71d09a87-6c90-8430-8a60-54b4b5683f37",
    "key": "ipip-via-r-gratitude-4",
    "title": "Благодарность (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:14393dab628bd5effafac43818528c5a088f6eb83336da4ab03d1d7eec6d555b",
      "translationSourceDefinitionId": "7d57d976-9ac3-5f0f-a1c0-dc6c6ff4cde9"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.gratitude",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_gratitude_4.01",
            "viar.ipip_via_r_gratitude_4.02",
            "viar.ipip_via_r_gratitude_4.03",
            "viar.ipip_via_r_gratitude_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_gratitude_4.03",
            "viar.ipip_via_r_gratitude_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Gratitude"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_gratitude_4.01",
        "text": "Выражаю благодарность тем, кто заботится обо мне.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_gratitude_4.02",
        "text": "Я очень благодарный человек.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_gratitude_4.03",
        "text": "Не испытываю благодарности к другим.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_gratitude_4.04",
        "text": "Нахожу мало поводов для благодарности в своей жизни.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:46699ada070968efc6702f4fc92f3917663eac83a098a6bbc02e61a03f62e546",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": 60
  },
  {
    "id": "8124c381-8c12-80fe-8348-91b54526cef1",
    "key": "ipip-via-r-hope-4",
    "title": "Надежда (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:81ace526b975bdc6178023cded42686939c21314b44b600944b5278d5e3889e3",
      "translationSourceDefinitionId": "6b803c55-e713-5110-a125-b8bb7e613914"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.hope",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_hope_4.01",
            "viar.ipip_via_r_hope_4.02",
            "viar.ipip_via_r_hope_4.03",
            "viar.ipip_via_r_hope_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_hope_4.03",
            "viar.ipip_via_r_hope_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Hope / optimism"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_hope_4.01",
        "text": "Могу найти положительное в том, что другим кажется отрицательным.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_hope_4.02",
        "text": "Сохраняю надежду, несмотря на трудности.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_hope_4.03",
        "text": "Ожидаю худшего.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_hope_4.04",
        "text": "Часто думаю о возможности неблагоприятных исходов, которые вряд ли произойдут.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:24f4c0b31b56392e910e6d11a9fc0eff48e095aba138e42ea101b78f108877bd",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": 60
  },
  {
    "id": "d70a0c04-2865-8122-821a-f2094837b81b",
    "key": "ipip-via-r-humility-4",
    "title": "Скромность (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:5bcff404b1883a8b73d564787302bc08688c24aac171d8be81f87965723a8522",
      "translationSourceDefinitionId": "8a90f626-0a76-5f05-833f-8bf0ce92e104"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.humility",
          "max": 5,
          "min": 1,
          "items": [
            "via.humility.01",
            "via.humility.02",
            "via.humility.03",
            "via.humility.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.humility.03",
            "via.humility.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Modesty and humility"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.humility.01",
        "text": "Не хвастаюсь своими достижениями.",
        "required": true
      },
      {
        "id": "via.humility.02",
        "text": "Никто не назвал бы меня высокомерным человеком.",
        "required": true
      },
      {
        "id": "via.humility.03",
        "text": "Люблю выделяться из толпы.",
        "required": true
      },
      {
        "id": "via.humility.04",
        "text": "Люблю говорить о себе.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:b34e93c91a8c38b2ba4606c8c1b96bbda45f71b7fb29ffc4e6aaa7d4bd6e916e",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "0fefece2-1a04-887e-8fe8-78059f5a9542",
    "key": "ipip-via-r-humor-4",
    "title": "Чувство юмора (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-10-11",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:65c42bba797dac55a98d47c5e5e28877259ad71283a106e15888565807d8e081",
      "translationSourceDefinitionId": "972393f1-2f84-510b-aeac-b97fe99dd69c"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.humor",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_humor_4.01",
            "viar.ipip_via_r_humor_4.02",
            "viar.ipip_via_r_humor_4.03",
            "viar.ipip_via_r_humor_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_humor_4.03",
            "viar.ipip_via_r_humor_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Humor / playfulness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_humor_4.01",
        "text": "С помощью смеха стараюсь скрасить день других людей.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_humor_4.02",
        "text": "Сохраняю чувство юмора даже в мрачных ситуациях.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_humor_4.03",
        "text": "Окружающие не знают меня как человека с чувством юмора.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_humor_4.04",
        "text": "Со мной невесело.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:768aa0d4a65502cc672841f19d2d6a4299daa476a27656f472c5b56ca75282b5",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": 60
  },
  {
    "id": "ed703294-4ff4-8489-8b58-2cdf0e03f4fc",
    "key": "ipip-via-r-kindness-4",
    "title": "Доброта (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:887836e3284a7f0ada34a5b13a03211baf47e4080ff8ca32d045062f6c1fd461",
      "translationSourceDefinitionId": "bebfef64-55f3-5bc7-81b9-058149ceb837"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.kindness",
          "max": 5,
          "min": 1,
          "items": [
            "via.kindness.01",
            "via.kindness.02",
            "via.kindness.03",
            "via.kindness.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.kindness.03",
            "via.kindness.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Kindness and generosity"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.kindness.01",
        "text": "Как бы ни было много дел, нахожу время помочь другу.",
        "required": true
      },
      {
        "id": "via.kindness.02",
        "text": "Прилагаю особые усилия, чтобы подбодрить людей, которые выглядят подавленными.",
        "required": true
      },
      {
        "id": "via.kindness.03",
        "text": "Теряю терпение, когда другие рассказывают мне о своих проблемах.",
        "required": true
      },
      {
        "id": "via.kindness.04",
        "text": "Проявляю доброту к другим только в ответ на их доброту ко мне.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:bef3e8c9df103e279e7025d532f91f932ea1e657e486471ac99ff97565fadf3b",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "2300d5a1-e54c-8c4f-8fc6-fa8aeb37e05a",
    "key": "ipip-via-r-leadership-4",
    "title": "Лидерство (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:0e35d422e46f0067da10b8cfd2be5e799f89c772b923887e304976118df54171",
      "translationSourceDefinitionId": "cff96f74-e0b3-5ccb-a648-cb004d993ec7"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.leadership",
          "max": 5,
          "min": 1,
          "items": [
            "via.leadership.01",
            "via.leadership.02",
            "via.leadership.03",
            "via.leadership.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.leadership.03",
            "via.leadership.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Leadership"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.leadership.01",
        "text": "Умею помогать людям слаженно работать вместе.",
        "required": true
      },
      {
        "id": "via.leadership.02",
        "text": "Мне говорят, что я сильный, но справедливый руководитель.",
        "required": true
      },
      {
        "id": "via.leadership.03",
        "text": "Мне трудно организовать совместную работу других людей.",
        "required": true
      },
      {
        "id": "via.leadership.04",
        "text": "Мне плохо удаётся руководить группой.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:c27d90e892992b2c7bd64e79f3f972a65069e35813caab4018e0909ae963234c",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "bc54b4db-3da9-891a-8d8e-98baf8ffe296",
    "key": "ipip-via-r-prudence-4",
    "title": "Благоразумие (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:378ce5934077db88064204f68071acfee97b893c1a0244ec1371b2c2d6033041",
      "translationSourceDefinitionId": "b0911a40-a3fc-5312-b6ab-d367fd5d40fc"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.prudence",
          "max": 5,
          "min": 1,
          "items": [
            "via.prudence.01",
            "via.prudence.02",
            "via.prudence.03",
            "via.prudence.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.prudence.03",
            "via.prudence.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Prudence"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.prudence.01",
        "text": "Считаю, что всегда лучше проявить осторожность, чем потом сожалеть.",
        "required": true
      },
      {
        "id": "via.prudence.02",
        "text": "Тщательно обдумываю свой выбор.",
        "required": true
      },
      {
        "id": "via.prudence.03",
        "text": "Действую, не обдумав последствия.",
        "required": true
      },
      {
        "id": "via.prudence.04",
        "text": "Люблю рисковать.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:e15145d0622b580fcdcf48d9272352c3c04764fe926fa7b46f2bc6f7ad3efa6a",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "063af68e-cc25-8113-8c47-b2cc252db05e",
    "key": "ipip-via-r-spirituality-4",
    "title": "Духовность (IPIP-VIA-R)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-10-14",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:e1a0213a9cbb0e5f2257b20db798755572ed51da8de334c2879edbc684b53bee",
      "translationSourceDefinitionId": "35c3a856-68dd-5d69-9e0e-b9e49cf50a2b"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.spirituality",
          "max": 5,
          "min": 1,
          "items": [
            "via.spirituality.01",
            "via.spirituality.02",
            "via.spirituality.03",
            "via.spirituality.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.spirituality.03",
            "via.spirituality.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Spirituality and religiousness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.spirituality.01",
        "text": "Я духовный человек.",
        "required": true
      },
      {
        "id": "via.spirituality.02",
        "text": "Верю, что у каждого человека есть предназначение в жизни.",
        "required": true
      },
      {
        "id": "via.spirituality.03",
        "text": "Чувствую, что жизнь не имеет смысла.",
        "required": true
      },
      {
        "id": "via.spirituality.04",
        "text": "Не верю во вселенскую силу или в Бога.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "contentHash": "sha256:585a04f31bd777f91d67987d875525c8e89352f5f7b648734a612142975cfb55",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  },
  {
    "id": "883ef416-3cc3-8b2c-80f6-6bbf401a3699",
    "key": "ipip-via-r-strengths-96",
    "title": "Профиль сильных сторон характера (IPIP-VIA-R-96)",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "Official IPIP original English items and scoring keys are public domain; use permitted commercially and non-commercially. Not the proprietary VIA Survey.",
      "reviewedAt": "2026-10-15",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация этой версии не подтверждена; нормы других языковых версий не переносятся.",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Twenty-four distinct four-item IPIP strengths scales: mean 1–5, two reverse keyed items per scale. No total health score, psychometric norms, diagnosis, treatment target, or affiliation with the VIA Institute.",
      "translationBasis": "Exact source-pinned public-domain IPIP editorial draft; Russian translations listed by IPIP were not obtained in exact licensed item sets; not an independently validated adaptation.",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationReviewedAt": "2026-12-10",
      "translationSourceContentHash": "sha256:34ea675fe4539c8052bc80c8ec65e65669b98693ec2c450ab70e7c4611d3c37e",
      "translationSourceDefinitionId": "a72fd3a8-343c-5499-a9af-3ab45f1633e6"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.appreciation_beauty",
          "max": 5,
          "min": 1,
          "items": [
            "via.appreciation_beauty.01",
            "via.appreciation_beauty.02",
            "via.appreciation_beauty.03",
            "via.appreciation_beauty.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.appreciation_beauty.03",
            "via.appreciation_beauty.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Appreciation of beauty"
        },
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
        },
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
        },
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
        },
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
        },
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
        },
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
        },
        {
          "key": "trait.via.gratitude",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_gratitude_4.01",
            "viar.ipip_via_r_gratitude_4.02",
            "viar.ipip_via_r_gratitude_4.03",
            "viar.ipip_via_r_gratitude_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_gratitude_4.03",
            "viar.ipip_via_r_gratitude_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Gratitude"
        },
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
        },
        {
          "key": "trait.via.hope",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_hope_4.01",
            "viar.ipip_via_r_hope_4.02",
            "viar.ipip_via_r_hope_4.03",
            "viar.ipip_via_r_hope_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_hope_4.03",
            "viar.ipip_via_r_hope_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Hope / optimism"
        },
        {
          "key": "trait.via.humility",
          "max": 5,
          "min": 1,
          "items": [
            "via.humility.01",
            "via.humility.02",
            "via.humility.03",
            "via.humility.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.humility.03",
            "via.humility.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Modesty and humility"
        },
        {
          "key": "trait.via.humor",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_humor_4.01",
            "viar.ipip_via_r_humor_4.02",
            "viar.ipip_via_r_humor_4.03",
            "viar.ipip_via_r_humor_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_humor_4.03",
            "viar.ipip_via_r_humor_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Humor / playfulness"
        },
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
        },
        {
          "key": "trait.via.kindness",
          "max": 5,
          "min": 1,
          "items": [
            "via.kindness.01",
            "via.kindness.02",
            "via.kindness.03",
            "via.kindness.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.kindness.03",
            "via.kindness.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Kindness and generosity"
        },
        {
          "key": "trait.via.leadership",
          "max": 5,
          "min": 1,
          "items": [
            "via.leadership.01",
            "via.leadership.02",
            "via.leadership.03",
            "via.leadership.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.leadership.03",
            "via.leadership.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Leadership"
        },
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
        },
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
        },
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
        },
        {
          "key": "trait.via.prudence",
          "max": 5,
          "min": 1,
          "items": [
            "via.prudence.01",
            "via.prudence.02",
            "via.prudence.03",
            "via.prudence.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.prudence.03",
            "via.prudence.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Prudence"
        },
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
        },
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
        },
        {
          "key": "trait.via.spirituality",
          "max": 5,
          "min": 1,
          "items": [
            "via.spirituality.01",
            "via.spirituality.02",
            "via.spirituality.03",
            "via.spirituality.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.spirituality.03",
            "via.spirituality.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Spirituality and religiousness"
        },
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
        },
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
        "id": "via.appreciation_beauty.01",
        "text": "Считаю важным жить в мире красоты.",
        "required": true
      },
      {
        "id": "via.appreciation_beauty.02",
        "text": "Испытываю глубокие чувства, когда вижу что-то красивое.",
        "required": true
      },
      {
        "id": "via.appreciation_beauty.03",
        "text": "Редко замечаю красоту окружающей природы.",
        "required": true
      },
      {
        "id": "via.appreciation_beauty.04",
        "text": "Не замечаю красоты, пока другие не обратят на неё внимание.",
        "required": true
      },
      {
        "id": "via.bravery.01",
        "text": "Мне часто приходилось отстаивать свою позицию перед лицом сильного противодействия.",
        "required": true
      },
      {
        "id": "via.bravery.02",
        "text": "Не стесняюсь высказывать непопулярное мнение.",
        "required": true
      },
      {
        "id": "via.bravery.03",
        "text": "Не отстаиваю свои убеждения.",
        "required": true
      },
      {
        "id": "via.bravery.04",
        "text": "Не высказываю свободно своего мнения, когда это может привести к отрицательным последствиям.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_capacity_for_love_4.01",
        "text": "Знаю, что в моей жизни есть люди, которые заботятся обо мне так же, как о себе.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_capacity_for_love_4.02",
        "text": "Могу выражать свою любовь к другому человеку.",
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
      },
      {
        "id": "viar.ipip_via_r_creativity_4.01",
        "text": "Придумываю новые способы делать привычные дела.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_creativity_4.02",
        "text": "Мыслю оригинально.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_creativity_4.03",
        "text": "Окружающие не считают, что у меня бывают новые, необычные идеи.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_creativity_4.04",
        "text": "Не испытываю особого желания сделать что-нибудь оригинальное.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_curiosity_4.01",
        "text": "Меня увлекает множество разных занятий.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_curiosity_4.02",
        "text": "Могу найти что-то интересное в любой ситуации.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_curiosity_4.03",
        "text": "Не испытываю особого любопытства к окружающему миру.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_curiosity_4.04",
        "text": "У меня мало интересов.",
        "required": true
      },
      {
        "id": "via.fairness.01",
        "text": "Отношусь ко всем людям одинаково.",
        "required": true
      },
      {
        "id": "via.fairness.02",
        "text": "Считаю, что права каждого человека одинаково важны.",
        "required": true
      },
      {
        "id": "via.fairness.03",
        "text": "Использую других людей в своих интересах.",
        "required": true
      },
      {
        "id": "via.fairness.04",
        "text": "Отношусь к людям иначе, если они мне не нравятся.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_forgiveness_4.01",
        "text": "Стараюсь реагировать с пониманием, когда кто-то плохо со мной обращается.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_forgiveness_4.02",
        "text": "Даю другим возможность начать заново.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_forgiveness_4.03",
        "text": "Долго помню обиды.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_forgiveness_4.04",
        "text": "Мне трудно прощать других.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_gratitude_4.01",
        "text": "Выражаю благодарность тем, кто заботится обо мне.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_gratitude_4.02",
        "text": "Я очень благодарный человек.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_gratitude_4.03",
        "text": "Не испытываю благодарности к другим.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_gratitude_4.04",
        "text": "Нахожу мало поводов для благодарности в своей жизни.",
        "required": true
      },
      {
        "id": "via.honesty.01",
        "text": "Мне доверяют хранить секреты.",
        "required": true
      },
      {
        "id": "via.honesty.02",
        "text": "Выполняю свои обещания.",
        "required": true
      },
      {
        "id": "via.honesty.03",
        "text": "Лгу, чтобы избежать неприятностей.",
        "required": true
      },
      {
        "id": "via.honesty.04",
        "text": "Обманываю людей, которые мне доверились.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_hope_4.01",
        "text": "Могу найти положительное в том, что другим кажется отрицательным.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_hope_4.02",
        "text": "Сохраняю надежду, несмотря на трудности.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_hope_4.03",
        "text": "Ожидаю худшего.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_hope_4.04",
        "text": "Часто думаю о возможности неблагоприятных исходов, которые вряд ли произойдут.",
        "required": true
      },
      {
        "id": "via.humility.01",
        "text": "Не хвастаюсь своими достижениями.",
        "required": true
      },
      {
        "id": "via.humility.02",
        "text": "Никто не назвал бы меня высокомерным человеком.",
        "required": true
      },
      {
        "id": "via.humility.03",
        "text": "Люблю выделяться из толпы.",
        "required": true
      },
      {
        "id": "via.humility.04",
        "text": "Люблю говорить о себе.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_humor_4.01",
        "text": "С помощью смеха стараюсь скрасить день других людей.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_humor_4.02",
        "text": "Сохраняю чувство юмора даже в мрачных ситуациях.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_humor_4.03",
        "text": "Окружающие не знают меня как человека с чувством юмора.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_humor_4.04",
        "text": "Со мной невесело.",
        "required": true
      },
      {
        "id": "via.judgment.01",
        "text": "Взвешиваю доводы за и против.",
        "required": true
      },
      {
        "id": "via.judgment.02",
        "text": "Друзья ценят меня за способность здраво рассуждать.",
        "required": true
      },
      {
        "id": "via.judgment.03",
        "text": "Не склонен критически обдумывать происходящее.",
        "required": true
      },
      {
        "id": "via.judgment.04",
        "text": "Принимая решения, не рассматриваю разные возможности.",
        "required": true
      },
      {
        "id": "via.kindness.01",
        "text": "Как бы ни было много дел, нахожу время помочь другу.",
        "required": true
      },
      {
        "id": "via.kindness.02",
        "text": "Прилагаю особые усилия, чтобы подбодрить людей, которые выглядят подавленными.",
        "required": true
      },
      {
        "id": "via.kindness.03",
        "text": "Теряю терпение, когда другие рассказывают мне о своих проблемах.",
        "required": true
      },
      {
        "id": "via.kindness.04",
        "text": "Проявляю доброту к другим только в ответ на их доброту ко мне.",
        "required": true
      },
      {
        "id": "via.leadership.01",
        "text": "Умею помогать людям слаженно работать вместе.",
        "required": true
      },
      {
        "id": "via.leadership.02",
        "text": "Мне говорят, что я сильный, но справедливый руководитель.",
        "required": true
      },
      {
        "id": "via.leadership.03",
        "text": "Мне трудно организовать совместную работу других людей.",
        "required": true
      },
      {
        "id": "via.leadership.04",
        "text": "Мне плохо удаётся руководить группой.",
        "required": true
      },
      {
        "id": "via.love_of_learning.01",
        "text": "Учусь на протяжении всей жизни.",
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
        "text": "Не читаю научно-популярную и другую нехудожественную литературу ради удовольствия.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_perseverance_4.01",
        "text": "Не бросаю задачу до её завершения.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_perseverance_4.02",
        "text": "Довожу дела до конца, несмотря на препятствия.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_perseverance_4.03",
        "text": "Не довожу начатое до конца.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_perseverance_4.04",
        "text": "Легко сдаюсь.",
        "required": true
      },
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
        "text": "Мне трудно понять, что действительно важно.",
        "required": true
      },
      {
        "id": "via.perspective.04",
        "text": "Другие редко обращаются ко мне за советом.",
        "required": true
      },
      {
        "id": "via.prudence.01",
        "text": "Считаю, что всегда лучше проявить осторожность, чем потом сожалеть.",
        "required": true
      },
      {
        "id": "via.prudence.02",
        "text": "Тщательно обдумываю свой выбор.",
        "required": true
      },
      {
        "id": "via.prudence.03",
        "text": "Действую, не обдумав последствия.",
        "required": true
      },
      {
        "id": "via.prudence.04",
        "text": "Люблю рисковать.",
        "required": true
      },
      {
        "id": "via.self_regulation.01",
        "text": "Я очень дисциплинированный человек.",
        "required": true
      },
      {
        "id": "via.self_regulation.02",
        "text": "Отказываюсь от того, что вредит мне в долгосрочной перспективе, даже если сейчас это приносит удовольствие.",
        "required": true
      },
      {
        "id": "via.self_regulation.03",
        "text": "Поддаюсь порывам потратить слишком много денег или съесть слишком много.",
        "required": true
      },
      {
        "id": "via.self_regulation.04",
        "text": "Поддаюсь своим порывам.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_social_intelligence_4.01",
        "text": "Хорошо чувствую, что испытывают другие люди.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_social_intelligence_4.02",
        "text": "Знаю, что сказать, чтобы людям стало приятно.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_social_intelligence_4.03",
        "text": "Не знаю, как вести себя в новой для меня социальной ситуации.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_social_intelligence_4.04",
        "text": "Мне трудно предугадать реакцию других людей.",
        "required": true
      },
      {
        "id": "via.spirituality.01",
        "text": "Я духовный человек.",
        "required": true
      },
      {
        "id": "via.spirituality.02",
        "text": "Верю, что у каждого человека есть предназначение в жизни.",
        "required": true
      },
      {
        "id": "via.spirituality.03",
        "text": "Чувствую, что жизнь не имеет смысла.",
        "required": true
      },
      {
        "id": "via.spirituality.04",
        "text": "Не верю во вселенскую силу или в Бога.",
        "required": true
      },
      {
        "id": "via.teamwork.01",
        "text": "Я очень преданный человек.",
        "required": true
      },
      {
        "id": "via.teamwork.02",
        "text": "Поддерживаю товарищей по команде или других участников группы.",
        "required": true
      },
      {
        "id": "via.teamwork.03",
        "text": "Мне трудно работать в группе.",
        "required": true
      },
      {
        "id": "via.teamwork.04",
        "text": "Предпочитаю всё делать самостоятельно.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_zest_4.01",
        "text": "Просыпаюсь с воодушевлением от возможностей предстоящего дня.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_zest_4.02",
        "text": "С нетерпением жду каждого нового дня.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_zest_4.03",
        "text": "Обо мне говорят, что я ворчливый человек.",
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
    "contentHash": "sha256:a21724508288caa0d8a4975d50157e44d5b4eec53e3683623550b4ee4176cb67",
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Совсем не соответствует мне",
      "Скорее не соответствует мне",
      "Ни то ни другое",
      "Скорее соответствует мне",
      "Полностью соответствует мне"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
    "suggestedRepeatDays": null
  }
])
export const CATALOG_RU_IDS=Object.freeze([
  ...CATALOG_RU_DEFINITIONS,
  ...GAD_PHQ_SHORT_RU_DEFINITIONS,
  CESD_FULL_RU_V1,
  CESD_SHORT_RU_V1,
].map(definition=>definition.id))
