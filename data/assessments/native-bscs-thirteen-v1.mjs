// Licensed published English item table and separate editorial Russian edition. Exact DB admission required.
import {deepFreeze} from '../../lib/assessments/contracts.js'

export const NATIVE_BSCS_THIRTEEN_DEFINITIONS=deepFreeze([
  {
    "id": "a47f4268-6e28-5fd7-abf6-4e94d1c3b10a",
    "key": "bscs-13",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "published-table-en-torres2024-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Brief Self-Control Scale — BSCS-13",
    "source": {
      "title": "Brief Self-Control Scale — original English items published in Torres-Marín et al. (2024), Table 1, under CC BY 4.0",
      "url": "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0296719",
      "questionnaireUrl": "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0296719#pone.0296719.t001",
      "scoringUrl": "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0296719#pone.0296719.t001",
      "sourceFileUrl": "https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0296719&type=manuscript",
      "sourceFileHash": "sha256:1cae7908d00ea5bca01c408547423abf227493d95422adf601f8ded3624d5987",
      "orderSourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7261631/",
      "permissionUrl": "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0296719",
      "publisherReusePolicyUrl": "https://journals.plos.org/plosone/s/licenses-and-copyright",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "permission": "The 2024 PLOS ONE article publishes all 13 original English statements in Table 1 under its CC BY 4.0 notice, with no separate exclusion on that table. PLOS explicitly permits reuse and adaptation for any purpose, including commercial use, with attribution; its policy requires third-party content to be CC BY-compatible. This edition reproduces that attributed table, not a separately licensed manual.",
      "rightsDecision": "eligible-under-cc-by-4.0-for-this-published-item-table",
      "rightsScope": "The scope is the English item text published in Table 1 and a labelled editorial translation from it, with attribution, licence link and changes disclosed. This is not a claim that every BSCS document is public domain or that the original authors personally approved this product.",
      "citation": "Torres-Marín, J., Gómez-Benito, J., Guerrero, E., Guilera, G., & Barrios, M. (2024). Testing the latent structure, factorial equivalence, and external correlates of the brief self-control scale in a community sample of Spanish adults. PLOS ONE, 19(2), e0296719. https://doi.org/10.1371/journal.pone.0296719. Original scale: Tangney, J. P., Baumeister, R. F., & Boone, A. L. (2004). High self-control predicts good adjustment, less pathology, better grades, and interpersonal success. Journal of Personality, 72(2), 271–324. https://doi.org/10.1111/j.0022-3506.2004.00263.x.",
      "attribution": "English item text from Torres-Marín et al. (2024), Table 1, CC BY 4.0; original Brief Self-Control Scale by Tangney, Baumeister and Boone (2004).",
      "reviewedAt": "2026-12-14",
      "minimumAge": 18,
      "nonDiagnostic": true,
      "formVersion": "All 13 published original English items, presented in conventional original BSCS order, integer response values 1–5 with two endpoint labels.",
      "sourceTableRowsInQuestionOrder": [
        7,
        1,
        2,
        3,
        4,
        5,
        6,
        8,
        9,
        10,
        11,
        12,
        13
      ],
      "modifications": "Reordered the original-English rows of 2024 Table 1 as [7,1,2,3,4,5,6,8,9,10,11,12,13] to match conventional BSCS-13 numbering; all English item text unchanged. Editorial online instruction. Russian edition is a separate editorial translation, not the article’s Spanish adaptation.",
      "missingResponsePolicy": "All 13 integer responses are required. No imputation or prorating. An omitted answer is never zero; the whole instrument may be skipped.",
      "administrationNote": "Describe how you generally are; no seven-day, two-week or month window is added. Intermediate numeric response positions 2, 3 and 4 have no invented verbal anchors. Items remain in the pinned order.",
      "interpretation": "One sum from 13 to 65. Reverse items 2,3,4,5,7,9,10,12,13 by 6 minus response; direct items 1,6,8,11. Higher sums describe more reported trait self-control. No cutoffs, population percentiles, subscale scores or diagnoses are assigned. A trait is not a deficit or a mandatory score-improvement target.",
      "validationLimitations": "The source article is an item-text and rights source, not evidence that this 13-item total or Russian translation was validated in its Spanish sample. The 2024 study reported poor fit for both 13-item models and favored a refined seven-item two-factor model. Factor structures vary across populations. This course intentionally retains the planned original 13-item descriptive total and does not import the seven-item factors, Spanish norms or a claim of universal unidimensionality.",
      "translationStatus": "published-en-source-items",
      "languageNote": "All English item wording follows the licensed published table; item order restored to the conventional original BSCS-13 numbering. Online instructions are editorial."
    },
    "instructions": "Using the 1–5 scale, indicate how well each statement describes how you generally are. The endpoints are “Not at all like me” and “Very much like me”.",
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bscs13.total",
          "method": "sum",
          "items": [
            "bscs13.01",
            "bscs13.02",
            "bscs13.03",
            "bscs13.04",
            "bscs13.05",
            "bscs13.06",
            "bscs13.07",
            "bscs13.08",
            "bscs13.09",
            "bscs13.10",
            "bscs13.11",
            "bscs13.12",
            "bscs13.13"
          ],
          "reverseItems": [
            "bscs13.02",
            "bscs13.03",
            "bscs13.04",
            "bscs13.05",
            "bscs13.07",
            "bscs13.09",
            "bscs13.10",
            "bscs13.12",
            "bscs13.13"
          ],
          "min": 13,
          "max": 65,
          "dimensionClass": "trait",
          "sourceConstruct": "General trait self-control — 13-item total",
          "direction": "non-normative"
        }
      ]
    },
    "questions": [
      {
        "id": "bscs13.01",
        "text": "I am good at resisting temptation.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.02",
        "text": "I have a hard time breaking bad habits.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.03",
        "text": "I am lazy.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.04",
        "text": "I say inappropriate things.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.05",
        "text": "I do certain things that are bad for me, if they are fun.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.06",
        "text": "I refuse things that are bad for me.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.07",
        "text": "I wish I had more self-discipline.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.08",
        "text": "People would say that I have iron self-discipline.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.09",
        "text": "Pleasure and fun sometimes keep me from getting work done.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.10",
        "text": "I have trouble concentrating.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.11",
        "text": "I am able to work effectively toward long-term goals.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.12",
        "text": "Sometimes I can’t stop myself from doing something, even if I know it is wrong.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      },
      {
        "id": "bscs13.13",
        "text": "I often act without thinking through all the alternatives.",
        "required": true,
        "anchors": [
          "Not at all like me",
          "Very much like me"
        ]
      }
    ],
    "optionalContext": [],
    "contentHash": "sha256:6a3b3bea5f0949666da3afc0af2862c8333b324b90d9059150fc32f194b0d2d9"
  },
  {
    "id": "fb3aae9f-b143-52bb-ad11-cd0c67d83178",
    "key": "bscs-13",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-editorial-20261214-v1-unvalidated",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Краткая шкала самоконтроля — BSCS-13",
    "source": {
      "title": "Brief Self-Control Scale — original English items published in Torres-Marín et al. (2024), Table 1, under CC BY 4.0",
      "url": "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0296719",
      "questionnaireUrl": "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0296719#pone.0296719.t001",
      "scoringUrl": "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0296719#pone.0296719.t001",
      "sourceFileUrl": "https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0296719&type=manuscript",
      "sourceFileHash": "sha256:1cae7908d00ea5bca01c408547423abf227493d95422adf601f8ded3624d5987",
      "orderSourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7261631/",
      "permissionUrl": "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0296719",
      "publisherReusePolicyUrl": "https://journals.plos.org/plosone/s/licenses-and-copyright",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "permission": "The 2024 PLOS ONE article publishes all 13 original English statements in Table 1 under its CC BY 4.0 notice, with no separate exclusion on that table. PLOS explicitly permits reuse and adaptation for any purpose, including commercial use, with attribution; its policy requires third-party content to be CC BY-compatible. This edition reproduces that attributed table, not a separately licensed manual.",
      "rightsDecision": "eligible-under-cc-by-4.0-for-this-published-item-table",
      "rightsScope": "The scope is the English item text published in Table 1 and a labelled editorial translation from it, with attribution, licence link and changes disclosed. This is not a claim that every BSCS document is public domain or that the original authors personally approved this product.",
      "citation": "Torres-Marín, J., Gómez-Benito, J., Guerrero, E., Guilera, G., & Barrios, M. (2024). Testing the latent structure, factorial equivalence, and external correlates of the brief self-control scale in a community sample of Spanish adults. PLOS ONE, 19(2), e0296719. https://doi.org/10.1371/journal.pone.0296719. Original scale: Tangney, J. P., Baumeister, R. F., & Boone, A. L. (2004). High self-control predicts good adjustment, less pathology, better grades, and interpersonal success. Journal of Personality, 72(2), 271–324. https://doi.org/10.1111/j.0022-3506.2004.00263.x.",
      "attribution": "English item text from Torres-Marín et al. (2024), Table 1, CC BY 4.0; original Brief Self-Control Scale by Tangney, Baumeister and Boone (2004).",
      "reviewedAt": "2026-12-14",
      "minimumAge": 18,
      "nonDiagnostic": true,
      "formVersion": "All 13 published original English items, presented in conventional original BSCS order, integer response values 1–5 with two endpoint labels.",
      "sourceTableRowsInQuestionOrder": [
        7,
        1,
        2,
        3,
        4,
        5,
        6,
        8,
        9,
        10,
        11,
        12,
        13
      ],
      "modifications": "Reordered the original-English rows of 2024 Table 1 as [7,1,2,3,4,5,6,8,9,10,11,12,13] to match conventional BSCS-13 numbering; all English item text unchanged. Editorial online instruction. Russian edition is a separate editorial translation, not the article’s Spanish adaptation.",
      "missingResponsePolicy": "All 13 integer responses are required. No imputation or prorating. An omitted answer is never zero; the whole instrument may be skipped.",
      "administrationNote": "Describe how you generally are; no seven-day, two-week or month window is added. Intermediate numeric response positions 2, 3 and 4 have no invented verbal anchors. Items remain in the pinned order.",
      "interpretation": "One sum from 13 to 65. Reverse items 2,3,4,5,7,9,10,12,13 by 6 minus response; direct items 1,6,8,11. Higher sums describe more reported trait self-control. No cutoffs, population percentiles, subscale scores or diagnoses are assigned. A trait is not a deficit or a mandatory score-improvement target.",
      "validationLimitations": "The source article is an item-text and rights source, not evidence that this 13-item total or Russian translation was validated in its Spanish sample. The 2024 study reported poor fit for both 13-item models and favored a refined seven-item two-factor model. Factor structures vary across populations. This course intentionally retains the planned original 13-item descriptive total and does not import the seven-item factors, Spanish norms or a claim of universal unidimensionality.",
      "translationStatus": "editorial-forward-translation-not-psychometrically-validated",
      "languageNote": "Редакционный перевод Holistic House с английской формы из опубликованной таблицы. Психометрическая валидизация этой русской редакции не проводилась; она не является опубликованной валидированной русской адаптацией.",
      "translationSourceDefinitionId": "a47f4268-6e28-5fd7-abf6-4e94d1c3b10a",
      "translationSourceContentHash": "sha256:6a3b3bea5f0949666da3afc0af2862c8333b324b90d9059150fc32f194b0d2d9"
    },
    "instructions": "С помощью шкалы от 1 до 5 укажите, насколько каждое утверждение описывает то, какой или какая вы обычно. Крайние значения: «Совсем на меня не похоже» и «Очень на меня похоже».",
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bscs13.total",
          "method": "sum",
          "items": [
            "bscs13.01",
            "bscs13.02",
            "bscs13.03",
            "bscs13.04",
            "bscs13.05",
            "bscs13.06",
            "bscs13.07",
            "bscs13.08",
            "bscs13.09",
            "bscs13.10",
            "bscs13.11",
            "bscs13.12",
            "bscs13.13"
          ],
          "reverseItems": [
            "bscs13.02",
            "bscs13.03",
            "bscs13.04",
            "bscs13.05",
            "bscs13.07",
            "bscs13.09",
            "bscs13.10",
            "bscs13.12",
            "bscs13.13"
          ],
          "min": 13,
          "max": 65,
          "dimensionClass": "trait",
          "sourceConstruct": "General trait self-control — 13-item total",
          "direction": "non-normative"
        }
      ]
    },
    "questions": [
      {
        "id": "bscs13.01",
        "text": "Я хорошо умею противостоять соблазнам.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.02",
        "text": "Мне трудно избавляться от вредных привычек.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.03",
        "text": "Я ленив(а).",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.04",
        "text": "Я говорю неуместные вещи.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.05",
        "text": "Я делаю некоторые вещи, которые мне вредят, если они доставляют удовольствие.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.06",
        "text": "Я отказываюсь от того, что мне вредит.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.07",
        "text": "Мне хотелось бы больше самодисциплины.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.08",
        "text": "Люди сказали бы, что у меня железная самодисциплина.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.09",
        "text": "Удовольствия и развлечения иногда мешают мне выполнять работу.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.10",
        "text": "Мне трудно сосредоточиться.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.11",
        "text": "Я умею эффективно работать ради долгосрочных целей.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.12",
        "text": "Иногда я не могу удержаться от какого-то поступка, даже если знаю, что это неправильно.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      },
      {
        "id": "bscs13.13",
        "text": "Я часто действую, не обдумав все возможные варианты.",
        "required": true,
        "anchors": [
          "Совсем на меня не похоже",
          "Очень на меня похоже"
        ]
      }
    ],
    "optionalContext": [],
    "contentHash": "sha256:1e8718431633d2031ef621f30faaedd58bdfa2093a13e34bc2ee1cf2ef115627"
  }
])

export const NATIVE_BSCS_THIRTEEN_CATALOG=deepFreeze([
  {
    "key": "bscs-13",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "resources",
    "topics": [
      "personality",
      "focus"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "personality"
    ],
    "questionCount": 13,
    "durationMinutes": 3,
    "testStyle": "professional",
    "testLength": "medium",
    "suggestedRepeatDays": 90,
    "cooldownDays": 30,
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
      "en": "Brief Self-Control Scale — BSCS-13",
      "ru": "Краткая шкала самоконтроля — BSCS-13 · EN",
      "es": "Escala breve de autocontrol — BSCS-13 · EN"
    },
    "description": {
      "en": "Thirteen source-English statements about general self-control. One descriptive sum, 13–65; no clinical cutoff or separate factor scores.",
      "ru": "13 английских утверждений об общем самоконтроле. Одна описательная сумма 13–65, без клинического порога и отдельных факторных баллов.",
      "es": "Trece afirmaciones originales en inglés sobre el autocontrol general. Una suma descriptiva de 13–65, sin umbral clínico ni factores separados."
    }
  }
])

export const NATIVE_BSCS_THIRTEEN_INTERPRETATION_ROWS=deepFreeze([
  [
    "bscs-13",
    "personality",
    "Compare two situations in which acting on a chosen intention feels easier or harder; the score is not a judgment of character.",
    "Сравните две ситуации, в которых следовать своему намерению легче или труднее; балл не является оценкой вашего характера."
  ]
])

export const NATIVE_BSCS_THIRTEEN_DIMENSION_ROWS=deepFreeze([
  [
    "bscs-13",
    "trait.bscs13.total",
    "personality",
    "General trait self-control",
    "Общий самоконтроль",
    "Notice how context, habits and competing demands affect choices; choose a practical adjustment only if useful.",
    "Отметьте, как обстоятельства, привычки и конкурирующие задачи влияют на выбор; меняйте что-либо только по своему желанию."
  ]
])
