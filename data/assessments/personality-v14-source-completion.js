// Licensed exact-source English assessments, separate immutable editions.
import { deepFreeze } from '../../lib/assessments/contracts.js'
export const V14_COMPLETION_DEFINITIONS = deepFreeze([
  {
    "id": "6b3e1ac6-397d-48a9-bfcd-29afec6f0410",
    "key": "gse-10",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "General Self-Efficacy Scale (GSE)",
    "source": {
      "title": "Schwarzer and Jerusalem (1995), official English GSE appendix",
      "url": "https://userpage.fu-berlin.de/~health/engscal.htm",
      "scoringUrl": "https://userpage.fu-berlin.de/~health/engscal.htm",
      "permissionUrl": "https://github.com/stmueller/OpenScales/blob/main/permissions/schwarzer_june172026.pdf",
      "permission": "CC BY 4.0, author grant to OpenScales dated 17 June 2026; attribution required. Licensed OpenScales encoding reconciled to the official 1995 English appendix (items 2,3,5,8,9,10 and response anchor 2 restored to author wording). No claim of cross-language equivalence.",
      "citation": "Schwarzer, R., & Jerusalem, M. (1995). Generalized Self-Efficacy scale. In J. Weinman, S. Wright, & M. Johnston (Eds.), Measures in health psychology: A user's portfolio. Causal and control beliefs (pp. 35–37). Windsor, UK: NFER-NELSON.",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "encodingAttribution": "OpenScales Project, Shane T. Mueller, https://github.com/stmueller/OpenScales/blob/main/scales/openscales/GSE/GSE.osd; source blob 47f797c577cafbbc2ebc98c4ef4d4b465394bce0. HH restored the official English wording and converted the encoding.",
      "reviewedAt": "2026-12-06",
      "interpretation": "Ten source-English items, sum 10–40, no reversals. Perceived coping confidence, not actual competence, diagnosis or a population norm."
    },
    "answerScale": {
      "min": 1,
      "max": 4
    },
    "responseAnchors": [
      "Not at all true",
      "Hardly true",
      "Moderately true",
      "Exactly true"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.gse.self_efficacy",
          "method": "sum",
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
          "min": 10,
          "max": 40,
          "dimensionClass": "resources",
          "sourceConstruct": "General self-efficacy",
          "direction": "higher-reported-resource",
          "reverseItems": []
        }
      ]
    },
    "questions": [
      {
        "id": "gse1",
        "text": "I can always manage to solve difficult problems if I try hard enough.",
        "required": true
      },
      {
        "id": "gse2",
        "text": "If someone opposes me, I can find the means and ways to get what I want.",
        "required": true
      },
      {
        "id": "gse3",
        "text": "It is easy for me to stick to my aims and accomplish my goals.",
        "required": true
      },
      {
        "id": "gse4",
        "text": "I am confident that I could deal efficiently with unexpected events.",
        "required": true
      },
      {
        "id": "gse5",
        "text": "Thanks to my resourcefulness, I know how to handle unforeseen situations.",
        "required": true
      },
      {
        "id": "gse6",
        "text": "I can solve most problems if I invest the necessary effort.",
        "required": true
      },
      {
        "id": "gse7",
        "text": "I can remain calm when facing difficulties because I can rely on my coping abilities.",
        "required": true
      },
      {
        "id": "gse8",
        "text": "When I am confronted with a problem, I can usually find several solutions.",
        "required": true
      },
      {
        "id": "gse9",
        "text": "If I am in trouble, I can usually think of a solution.",
        "required": true
      },
      {
        "id": "gse10",
        "text": "I can usually handle whatever comes my way.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:77ecb7aa044ba29f753c1feb59a1792d9286007cccbcc0baede46413b0842406"
  },
  {
    "id": "8be9c7c3-f82b-440c-b3fb-073075fc5d08",
    "key": "ipip-aspect-assertiveness-10",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "BFAS — Assertiveness (10-item aspect)",
    "source": {
      "title": "DeYoung, Quilty and Peterson (2007), BFAS Assertiveness grouped scoring key",
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "permissionUrl": "https://deyoung.psych.umn.edu/research",
      "permission": "Author laboratory explicitly places the BFAS in the public domain. Source footnote d: item 7 is a reverse-worded BFI item in the published BFAS, not an IPIP-origin item. Preserve as the BFAS author item; do not claim rights to the full BFI.",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93(5), 880–896. doi:10.1037/0022-3514.93.5.880.",
      "reviewedAt": "2026-12-06",
      "interpretation": "Ten original grouped BFAS items, six positive and four negative; mean 1–5 of keyed responses (sum 10–50 divided by 10). Descriptive standalone aspect, not independently validated as a separate test, not the four-item IPIP-NEO facet or full BFAS-100."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Very inaccurate",
      "Moderately inaccurate",
      "Neither accurate nor inaccurate",
      "Moderately accurate",
      "Very accurate"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.assertiveness",
          "method": "mean",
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
          "min": 1,
          "max": 5,
          "dimensionClass": "trait",
          "sourceConstruct": "Assertiveness",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.assertiveness.07",
            "bfas.assertiveness.08",
            "bfas.assertiveness.09",
            "bfas.assertiveness.10"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "bfas.assertiveness.01",
        "text": "Take charge.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.02",
        "text": "Have a strong personality.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.03",
        "text": "Know how to captivate people.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.04",
        "text": "See myself as a good leader.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.05",
        "text": "Can talk others into doing things.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.06",
        "text": "Am the first to act.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.07",
        "text": "Do not have an assertive personality.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.08",
        "text": "Lack the talent for influencing people.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.09",
        "text": "Wait for others to lead the way.",
        "required": true
      },
      {
        "id": "bfas.assertiveness.10",
        "text": "Hold back my opinions.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:0670dba0d23a348ff0b7d66dd5312c3a41ffcc2ed6ffeae42bab182432808b9b"
  }
])
export const V14_COMPLETION_CATALOG = deepFreeze([
  {
    "key": "gse-10",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "resources",
    "resultAxes": [
      "resources"
    ],
    "topics": [
      "resources",
      "work",
      "personality"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 10,
    "durationMinutes": 4,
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
      "en": "General Self-Efficacy Scale (GSE)",
      "ru": "Общая самоэффективность (GSE) · EN",
      "es": "Autoeficacia general (GSE) · EN"
    },
    "description": {
      "en": "Original 1995 English GSE, 10–40 self-reported coping confidence. No diagnostic threshold.",
      "ru": "Оригинальная английская форма 1995 года: уверенность в совладании, 10–40. Не диагноз.",
      "es": "GSE original en inglés de 1995: confianza percibida, 10–40. No diagnóstico."
    }
  },
  {
    "key": "ipip-aspect-assertiveness-10",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "baseline",
    "resultAxes": [
      "baseline"
    ],
    "topics": [
      "relationships",
      "personality"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 10,
    "durationMinutes": 4,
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
      "en": "BFAS — Assertiveness (10-item aspect)",
      "ru": "BFAS — Ассертивность (10 пунктов) · EN",
      "es": "BFAS — Asertividad (10 ítems) · EN"
    },
    "description": {
      "en": "Ten original English BFAS aspect items; descriptive mean 1–5. Not an independently validated standalone form or diagnosis.",
      "ru": "10 исходных английских пунктов BFAS; описательное среднее 1–5. Отдельная форма не валидирована; не диагноз.",
      "es": "Diez ítems originales de BFAS en inglés; media descriptiva 1–5. Sin validación independiente como forma aislada."
    }
  }
])
export const V14_COMPLETION_ROWS = deepFreeze([
  [
    "gse-10",
    "resources",
    "Identify a particular difficult task, one realistic next action, and support that would make that action more achievable.",
    "Выберите конкретную трудную задачу, один посильный следующий шаг и доступную поддержку."
  ],
  [
    "ipip-aspect-assertiveness-10",
    "personality",
    "Notice where taking initiative or expressing an opinion helps, and where listening or sharing decisions is more useful. Respect personal and other people's boundaries.",
    "Заметьте, когда инициатива и выражение мнения помогают, а когда полезно слушать и делить решения. Уважайте свои и чужие границы."
  ]
])
export const V14_COMPLETION_DIMENSION_ROWS = deepFreeze([
  [
    "gse-10",
    "resources.gse.self_efficacy",
    "resources",
    "General self-efficacy",
    "Общая самоэффективность",
    "Identify a particular difficult task, one realistic next action, and support that would make that action more achievable.",
    "Выберите конкретную трудную задачу, один посильный следующий шаг и доступную поддержку."
  ],
  [
    "ipip-aspect-assertiveness-10",
    "trait.bfas.assertiveness",
    "personality",
    "Assertiveness",
    "Ассертивность",
    "Notice where taking initiative or expressing an opinion helps, and where listening or sharing decisions is more useful. Respect personal and other people's boundaries.",
    "Заметьте, когда инициатива и выражение мнения помогают, а когда полезно слушать и делить решения. Уважайте свои и чужие границы."
  ]
])
