// Exact English item material from a Gloster-coauthored CC BY 4.0 publication; exact DB admission is required.
import {deepFreeze} from '../../lib/assessments/contracts.js'

export const NATIVE_PSYFLEX_SIX_DEFINITIONS=deepFreeze([
  {
    "id": "d4263abd-a70e-5a0f-b77d-b99411025174",
    "key": "psy-flex-6",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "author-en-2021-10-ccby2024-v1",
    "timeframe": "past-7-days",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Psy-Flex — Psychological Flexibility",
    "source": {
      "title": "Psy-Flex — original English six-item wording reproduced in Neto et al. (2024), with Gloster author form (10/2021) for administration and scoring",
      "url": "https://link.springer.com/article/10.1007/s12144-024-06241-9",
      "instrumentUrl": "https://psychologie.unibas.ch/fileadmin/user_upload/psychologie/Abteilungen/Clinical_Psychology_and_Intervention_Science/docs/psy-flex/psy-flex-eng.pdf",
      "scoringUrl": "https://psychologie.unibas.ch/fileadmin/user_upload/psychologie/Abteilungen/Clinical_Psychology_and_Intervention_Science/docs/psy-flex/psy-flex-eng.pdf",
      "permissionUrl": "https://link.springer.com/article/10.1007/s12144-024-06241-9",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "sourceDocumentHash": "sha256:1dc77ed6f79b7599a3e643ad7152b0c663b34a3a09861d37a1788b4fe32dbdcf",
      "licensedMaterialUrl": "https://link.springer.com/content/pdf/10.1007/s12144-024-06241-9.pdf",
      "licensedMaterialHash": "sha256:38b27327e3c2b76f177c4a1956b3692ef85b58e69cf276cadf9c73c2f0ee8221",
      "permission": "Neto et al. (2024), coauthored by Psy-Flex developer Andrew T. Gloster, reproduces all six English item sentences in its Translation and cultural adaptation section. Its CC BY 4.0 notice includes article material unless a separate credit line excludes it; no such exclusion accompanies these six items. This is the item-specific reproduction/adaptation basis. The Basel author form independently confirms the same wording, anchors, seven-day recall and sum.",
      "rightsBasis": "cc-by-4.0-specific-six-english-items-in-author-coauthored-2024-article",
      "rightsDecision": "eligible-for-credited-reproduction-and-editorial-translation",
      "rightsScope": "The six English sentences actually reproduced in the licensed 2024 article are the licensed material used here. This is not an inference that all psychological instruments cited in that article are covered, nor a transfer of Chinese, Portuguese or Spanish validation to English or Russian. CC BY 4.0 permits adaptation and commercial use with attribution, licence link and indication of changes; no endorsement is claimed.",
      "rightsReview": "The older 2021 article has a different CC BY-NC-ND publication licence. It is retained as the original validation citation, not used as the reproduction licence. The 2024 article is a later independently licensed source of the six exact English items. The printed English sentences were compared with the author form; typography and terminal punctuation are normalized to the author questionnaire, and the article’s parenthetical facet labels are omitted as on the respondent sheet.",
      "citation": "Gloster, A. T., Block, V. J., Klotsche, J., Villanueva, J., Rinner, M. T. B., Benoy, C., Walter, M., Karekla, M., & Bader, K. (2021). Psy-Flex: A contextually sensitive measure of psychological flexibility. Journal of Contextual Behavioral Science, 22, 13–23. https://doi.org/10.1016/j.jcbs.2021.09.001",
      "licensedMaterialCitation": "Neto, D. D., Mouadeb, D., Lemos, N., Nunes da Silva, A., Gloster, A. T., & Perez, W. F. (2024). Contextual similarities in psychological flexibility: the Brazil-Portugal transcultural adaptation of Psy-Flex. Current Psychology, 43, 25595–25603. https://doi.org/10.1007/s12144-024-06241-9",
      "attribution": "English item sentences reproduced from Neto, Mouadeb, Lemos, Nunes da Silva, Gloster and Perez (2024), © The Author(s) 2024, under CC BY 4.0. Original Psy-Flex by Gloster et al. (2021); English form by Andrew Gloster, updated 10/2021. Holistic House digital formatting and separate editorial Russian translation are indicated changes. No author endorsement.",
      "changes": "Original item order and numeric key retained. Screen formatting, ascending display of the original five labelled response values, and separately identified Russian translation are product adaptations. No additional restrictions are imposed on reuse of the licensed questionnaire text.",
      "reviewedAt": "2026-12-14",
      "formVersion": "Six-item English author questionnaire, updated 10/2021, with exact item material licensed in the 2024 article; RU separately identified.",
      "nonDiagnostic": true,
      "missingResponsePolicy": "All six integer responses are required. No missing answer is scored zero, imputed or prorated; the respondent may stop without receiving a score.",
      "interpretation": "Sum all six responses, each 1–5: range 6–30. All items are forward-scored. Higher sums describe more frequently reported psychological-flexibility skills in the last seven days. The six processes are covered by one composite, not six validated one-item subscales. No diagnostic thresholds, population percentiles or universal norms are assigned.",
      "scoringEvidence": "The author English instruction sheet explicitly says to sum all six answers. Its response coding is very seldom=1, seldom=2, from time to time=3, often=4, very often=5; instructions specify the last seven days.",
      "validationLimitations": "Original English studies and later language-specific studies do not establish validation of this product or its Russian editorial wording. No Portuguese sample norms, quartiles, age effects or equivalence claims are transferred to these definitions.",
      "translationStatus": "original-source-en-items",
      "languageNote": "Exact six author English item sentences; no parenthetical facet headings are added to the respondent items."
    },
    "instructions": "The questions refer to your experiences in the last seven days.",
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Very seldom",
      "Seldom",
      "From time to time",
      "Often",
      "Very often"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.psyflex.total",
          "method": "sum",
          "items": [
            "psyflex.01",
            "psyflex.02",
            "psyflex.03",
            "psyflex.04",
            "psyflex.05",
            "psyflex.06"
          ],
          "reverseItems": [],
          "min": 6,
          "max": 30,
          "dimensionClass": "resources",
          "sourceConstruct": "Psychological flexibility in the last seven days",
          "direction": "higher-reported-resource"
        }
      ]
    },
    "questions": [
      {
        "id": "psyflex.01",
        "text": "Even if I am somewhere else with my thoughts, I can focus on what's going on in important moments.",
        "required": true
      },
      {
        "id": "psyflex.02",
        "text": "If need be, I can let unpleasant thoughts and experiences happen without having to get rid of them immediately.",
        "required": true
      },
      {
        "id": "psyflex.03",
        "text": "I can look at hindering thoughts from a distance without letting them control me.",
        "required": true
      },
      {
        "id": "psyflex.04",
        "text": "Even if thoughts and experiences are confusing me I can notice something like a steady core inside of me.",
        "required": true
      },
      {
        "id": "psyflex.05",
        "text": "I determine what's important for me and decide what I want to use my energy for.",
        "required": true
      },
      {
        "id": "psyflex.06",
        "text": "I engage thoroughly in things that are important, useful, or meaningful to me.",
        "required": true
      }
    ],
    "optionalContext": [],
    "contentHash": "sha256:d20e8d89f3d8c4eb89605713e31a586bc5013fdca5a033d1b6b29348def9c011"
  },
  {
    "id": "d19e443a-3196-5869-b214-744e8edee25f",
    "key": "psy-flex-6",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-editorial-20261214-v1-unvalidated",
    "timeframe": "past-7-days",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Psy-Flex — психологическая гибкость",
    "source": {
      "title": "Psy-Flex — original English six-item wording reproduced in Neto et al. (2024), with Gloster author form (10/2021) for administration and scoring",
      "url": "https://link.springer.com/article/10.1007/s12144-024-06241-9",
      "instrumentUrl": "https://psychologie.unibas.ch/fileadmin/user_upload/psychologie/Abteilungen/Clinical_Psychology_and_Intervention_Science/docs/psy-flex/psy-flex-eng.pdf",
      "scoringUrl": "https://psychologie.unibas.ch/fileadmin/user_upload/psychologie/Abteilungen/Clinical_Psychology_and_Intervention_Science/docs/psy-flex/psy-flex-eng.pdf",
      "permissionUrl": "https://link.springer.com/article/10.1007/s12144-024-06241-9",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "sourceDocumentHash": "sha256:1dc77ed6f79b7599a3e643ad7152b0c663b34a3a09861d37a1788b4fe32dbdcf",
      "licensedMaterialUrl": "https://link.springer.com/content/pdf/10.1007/s12144-024-06241-9.pdf",
      "licensedMaterialHash": "sha256:38b27327e3c2b76f177c4a1956b3692ef85b58e69cf276cadf9c73c2f0ee8221",
      "permission": "Neto et al. (2024), coauthored by Psy-Flex developer Andrew T. Gloster, reproduces all six English item sentences in its Translation and cultural adaptation section. Its CC BY 4.0 notice includes article material unless a separate credit line excludes it; no such exclusion accompanies these six items. This is the item-specific reproduction/adaptation basis. The Basel author form independently confirms the same wording, anchors, seven-day recall and sum.",
      "rightsBasis": "cc-by-4.0-specific-six-english-items-in-author-coauthored-2024-article",
      "rightsDecision": "eligible-for-credited-reproduction-and-editorial-translation",
      "rightsScope": "The six English sentences actually reproduced in the licensed 2024 article are the licensed material used here. This is not an inference that all psychological instruments cited in that article are covered, nor a transfer of Chinese, Portuguese or Spanish validation to English or Russian. CC BY 4.0 permits adaptation and commercial use with attribution, licence link and indication of changes; no endorsement is claimed.",
      "rightsReview": "The older 2021 article has a different CC BY-NC-ND publication licence. It is retained as the original validation citation, not used as the reproduction licence. The 2024 article is a later independently licensed source of the six exact English items. The printed English sentences were compared with the author form; typography and terminal punctuation are normalized to the author questionnaire, and the article’s parenthetical facet labels are omitted as on the respondent sheet.",
      "citation": "Gloster, A. T., Block, V. J., Klotsche, J., Villanueva, J., Rinner, M. T. B., Benoy, C., Walter, M., Karekla, M., & Bader, K. (2021). Psy-Flex: A contextually sensitive measure of psychological flexibility. Journal of Contextual Behavioral Science, 22, 13–23. https://doi.org/10.1016/j.jcbs.2021.09.001",
      "licensedMaterialCitation": "Neto, D. D., Mouadeb, D., Lemos, N., Nunes da Silva, A., Gloster, A. T., & Perez, W. F. (2024). Contextual similarities in psychological flexibility: the Brazil-Portugal transcultural adaptation of Psy-Flex. Current Psychology, 43, 25595–25603. https://doi.org/10.1007/s12144-024-06241-9",
      "attribution": "English item sentences reproduced from Neto, Mouadeb, Lemos, Nunes da Silva, Gloster and Perez (2024), © The Author(s) 2024, under CC BY 4.0. Original Psy-Flex by Gloster et al. (2021); English form by Andrew Gloster, updated 10/2021. Holistic House digital formatting and separate editorial Russian translation are indicated changes. No author endorsement.",
      "changes": "Original item order and numeric key retained. Screen formatting, ascending display of the original five labelled response values, and separately identified Russian translation are product adaptations. No additional restrictions are imposed on reuse of the licensed questionnaire text.",
      "reviewedAt": "2026-12-14",
      "formVersion": "Six-item English author questionnaire, updated 10/2021, with exact item material licensed in the 2024 article; RU separately identified.",
      "nonDiagnostic": true,
      "missingResponsePolicy": "All six integer responses are required. No missing answer is scored zero, imputed or prorated; the respondent may stop without receiving a score.",
      "interpretation": "Sum all six responses, each 1–5: range 6–30. All items are forward-scored. Higher sums describe more frequently reported psychological-flexibility skills in the last seven days. The six processes are covered by one composite, not six validated one-item subscales. No diagnostic thresholds, population percentiles or universal norms are assigned.",
      "scoringEvidence": "The author English instruction sheet explicitly says to sum all six answers. Its response coding is very seldom=1, seldom=2, from time to time=3, often=4, very often=5; instructions specify the last seven days.",
      "validationLimitations": "Original English studies and later language-specific studies do not establish validation of this product or its Russian editorial wording. No Portuguese sample norms, quartiles, age effects or equivalence claims are transferred to these definitions.",
      "translationStatus": "editorial-forward-translation-not-psychometrically-validated",
      "languageNote": "Редакционный перевод Holistic House с исходных шести английских пунктов. Независимая психометрическая валидация этой русской редакции не подтверждена.",
      "translationSourceDefinitionId": "d4263abd-a70e-5a0f-b77d-b99411025174",
      "translationSourceContentHash": "sha256:d20e8d89f3d8c4eb89605713e31a586bc5013fdca5a033d1b6b29348def9c011",
      "translationSourceUrl": "https://link.springer.com/article/10.1007/s12144-024-06241-9",
      "translationBasis": "Holistic House editorial forward translation of the six English items licensed under CC BY 4.0, retaining item order, five frequency anchors, seven-day recall and the original six-item sum. This is not represented as an official or psychometrically validated Russian adaptation.",
      "translationReview": "Independent bilingual review: original can / if need be / without having to are retained. The Russian wording does not imply a prohibition on attempting to change an experience. Review does not establish psychometric validation."
    },
    "instructions": "Вопросы относятся к вашему опыту за последние семь дней.",
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Очень редко",
      "Редко",
      "Время от времени",
      "Часто",
      "Очень часто"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.psyflex.total",
          "method": "sum",
          "items": [
            "psyflex.01",
            "psyflex.02",
            "psyflex.03",
            "psyflex.04",
            "psyflex.05",
            "psyflex.06"
          ],
          "reverseItems": [],
          "min": 6,
          "max": 30,
          "dimensionClass": "resources",
          "sourceConstruct": "Psychological flexibility in the last seven days",
          "direction": "higher-reported-resource"
        }
      ]
    },
    "questions": [
      {
        "id": "psyflex.01",
        "text": "Даже если мои мысли где-то далеко, в важные моменты я могу сосредоточиться на происходящем.",
        "required": true
      },
      {
        "id": "psyflex.02",
        "text": "Если нужно, я могу допустить неприятные мысли и переживания, не испытывая необходимости сразу от них избавляться.",
        "required": true
      },
      {
        "id": "psyflex.03",
        "text": "Я могу смотреть на мешающие мне мысли со стороны, не позволяя им управлять мной.",
        "required": true
      },
      {
        "id": "psyflex.04",
        "text": "Даже если мысли и переживания меня запутывают, я могу замечать внутри себя нечто вроде устойчивой основы.",
        "required": true
      },
      {
        "id": "psyflex.05",
        "text": "Я определяю, что важно для меня, и решаю, на что хочу направить свою энергию.",
        "required": true
      },
      {
        "id": "psyflex.06",
        "text": "Я полностью включаюсь в дела, которые важны, полезны или значимы для меня.",
        "required": true
      }
    ],
    "optionalContext": [],
    "contentHash": "sha256:939bc69e3b09ab5dfb2c19ea955a6e3f30a973202ab8dff3ab511f3286d28a4f"
  }
])

export const NATIVE_PSYFLEX_SIX_CATALOG=deepFreeze([
  {
    "key": "psy-flex-6",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "resources",
    "topics": [
      "resources",
      "emotional_regulation",
      "meaning",
      "personality"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 6,
    "durationMinutes": 2,
    "testStyle": "professional",
    "testLength": "short",
    "suggestedRepeatDays": 7,
    "cooldownDays": 7,
    "startable": true,
    "access": "account",
    "rightsStatus": "cleared",
    "registrationRequired": true,
    "guestEligible": false,
    "starterEligible": false,
    "free": true,
    "explicitOptIn": true,
    "analysisAxes": [],
    "title": {
      "en": "Psy-Flex — Psychological Flexibility",
      "ru": "Psy-Flex — психологическая гибкость · EN",
      "es": "Psy-Flex — flexibilidad psicológica · EN"
    },
    "description": {
      "en": "Six statements about psychological flexibility during the last seven days. One sum from 6 to 30; no diagnostic cutoff or six separate subscales.",
      "ru": "Шесть утверждений на английском о психологической гибкости за последние семь дней. Одна сумма от 6 до 30; без диагностического порога и шести отдельных подшкал.",
      "es": "Seis afirmaciones en inglés sobre flexibilidad psicológica durante los últimos siete días. Una suma de 6 a 30; sin diagnóstico ni seis subescalas separadas."
    }
  }
])

export const NATIVE_PSYFLEX_SIX_INTERPRETATION_ROWS=deepFreeze([
  [
    "psy-flex-6",
    "emotional_regulation",
    "Notice one moment when you could make room for a difficult experience and choose a meaningful action. Treat the score as a prompt for context-sensitive reflection, not a demand to control every thought.",
    "Вспомните один момент, когда удалось оставить место трудному переживанию и выбрать значимое действие. Используйте результат для размышления об обстоятельствах, без требования контролировать каждую мысль."
  ]
])

export const NATIVE_PSYFLEX_SIX_DIMENSION_ROWS=deepFreeze([
  [
    "psy-flex-6",
    "resources.psyflex.total",
    "emotional_regulation",
    "Psychological flexibility",
    "Психологическая гибкость",
    "A higher sum reflects more frequent reported flexibility skills during the past week. Consider the circumstances and available support; six short items do not establish six separate abilities or a diagnosis.",
    "Более высокая сумма отражает более частое проявление навыков гибкости в ваших ответах за неделю. Учитывайте обстоятельства и поддержку; шесть коротких пунктов не измеряют шесть независимых способностей и не устанавливают диагноз."
  ]
])
