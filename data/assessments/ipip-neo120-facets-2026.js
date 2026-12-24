// Source-reviewed IPIP-NEO-120 original EN facets. Separate administration is descriptive only.
import { deepFreeze } from '../../lib/assessments/contracts.js'
export const IPIP_NEO_FACET_DEFINITIONS = deepFreeze([
  {
    "id": "dafc0315-5356-4f91-b3a7-10242929e588",
    "key": "ipip-neo120-a1-trust-4",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "IPIP-NEO-120 — Trust",
    "source": {
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "reviewedAt": "2026-12-06",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Very inaccurate",
      "Moderately inaccurate",
      "Neither inaccurate nor accurate",
      "Moderately accurate",
      "Very accurate"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.trust",
          "method": "sum",
          "items": [
            "ipip-neo120-a1-trust-4.01",
            "ipip-neo120-a1-trust-4.02",
            "ipip-neo120-a1-trust-4.03",
            "ipip-neo120-a1-trust-4.04"
          ],
          "min": 4,
          "max": 20,
          "dimensionClass": "trait",
          "sourceConstruct": "Trust",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-a1-trust-4.04"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "ipip-neo120-a1-trust-4.01",
        "text": "Trust others.",
        "required": true
      },
      {
        "id": "ipip-neo120-a1-trust-4.02",
        "text": "Believe that others have good intentions.",
        "required": true
      },
      {
        "id": "ipip-neo120-a1-trust-4.03",
        "text": "Trust what people say.",
        "required": true
      },
      {
        "id": "ipip-neo120-a1-trust-4.04",
        "text": "Distrust people.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:015d95f0fd7e1a7657913c6b29db98823ae954d47c61dbd5002d37e259f0c5be"
  },
  {
    "id": "3c9c7617-f08c-4d9b-ba77-f7620826834f",
    "key": "ipip-neo120-c3-dutifulness-4",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "IPIP-NEO-120 — Dutifulness",
    "source": {
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "reviewedAt": "2026-12-06",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Very inaccurate",
      "Moderately inaccurate",
      "Neither inaccurate nor accurate",
      "Moderately accurate",
      "Very accurate"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.dutifulness",
          "method": "sum",
          "items": [
            "ipip-neo120-c3-dutifulness-4.01",
            "ipip-neo120-c3-dutifulness-4.02",
            "ipip-neo120-c3-dutifulness-4.03",
            "ipip-neo120-c3-dutifulness-4.04"
          ],
          "min": 4,
          "max": 20,
          "dimensionClass": "trait",
          "sourceConstruct": "Dutifulness",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c3-dutifulness-4.03",
            "ipip-neo120-c3-dutifulness-4.04"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "ipip-neo120-c3-dutifulness-4.01",
        "text": "Keep my promises.",
        "required": true
      },
      {
        "id": "ipip-neo120-c3-dutifulness-4.02",
        "text": "Tell the truth.",
        "required": true
      },
      {
        "id": "ipip-neo120-c3-dutifulness-4.03",
        "text": "Break rules.",
        "required": true
      },
      {
        "id": "ipip-neo120-c3-dutifulness-4.04",
        "text": "Break my promises.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:1b0e49db6307ec09da7972fadafe079296a46e012949ea70d3ba2a64baf683ce"
  },
  {
    "id": "d9cc6c57-7d74-4bd2-a6b0-fdf60bcb8854",
    "key": "ipip-neo120-c4-achievement-striving-4",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "IPIP-NEO-120 — Achievement striving",
    "source": {
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "reviewedAt": "2026-12-06",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Very inaccurate",
      "Moderately inaccurate",
      "Neither inaccurate nor accurate",
      "Moderately accurate",
      "Very accurate"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.achievement_striving",
          "method": "sum",
          "items": [
            "ipip-neo120-c4-achievement-striving-4.01",
            "ipip-neo120-c4-achievement-striving-4.02",
            "ipip-neo120-c4-achievement-striving-4.03",
            "ipip-neo120-c4-achievement-striving-4.04"
          ],
          "min": 4,
          "max": 20,
          "dimensionClass": "trait",
          "sourceConstruct": "Achievement striving",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c4-achievement-striving-4.03",
            "ipip-neo120-c4-achievement-striving-4.04"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "ipip-neo120-c4-achievement-striving-4.01",
        "text": "Do more than what's expected of me.",
        "required": true
      },
      {
        "id": "ipip-neo120-c4-achievement-striving-4.02",
        "text": "Work hard.",
        "required": true
      },
      {
        "id": "ipip-neo120-c4-achievement-striving-4.03",
        "text": "Put little time and effort into my work.",
        "required": true
      },
      {
        "id": "ipip-neo120-c4-achievement-striving-4.04",
        "text": "Do just enough work to get by.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:ab068520ca055925759af636cd40039cafed6004b2891cf67a18cb9f3ae92a08"
  },
  {
    "id": "fb005b63-652d-4ac2-bf42-a83315431eb2",
    "key": "ipip-neo120-c5-self-discipline-4",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "IPIP-NEO-120 — Self-discipline",
    "source": {
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "reviewedAt": "2026-12-06",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Very inaccurate",
      "Moderately inaccurate",
      "Neither inaccurate nor accurate",
      "Moderately accurate",
      "Very accurate"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.self_discipline",
          "method": "sum",
          "items": [
            "ipip-neo120-c5-self-discipline-4.01",
            "ipip-neo120-c5-self-discipline-4.02",
            "ipip-neo120-c5-self-discipline-4.03",
            "ipip-neo120-c5-self-discipline-4.04"
          ],
          "min": 4,
          "max": 20,
          "dimensionClass": "trait",
          "sourceConstruct": "Self-discipline",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c5-self-discipline-4.03",
            "ipip-neo120-c5-self-discipline-4.04"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "ipip-neo120-c5-self-discipline-4.01",
        "text": "Am always prepared.",
        "required": true
      },
      {
        "id": "ipip-neo120-c5-self-discipline-4.02",
        "text": "Carry out my plans.",
        "required": true
      },
      {
        "id": "ipip-neo120-c5-self-discipline-4.03",
        "text": "Waste my time.",
        "required": true
      },
      {
        "id": "ipip-neo120-c5-self-discipline-4.04",
        "text": "Have difficulty starting tasks.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:66dc3e501b6ef9a8024a3e8c36418b3bcb62b7223221e2c0d0140643b937f8bc"
  },
  {
    "id": "529b9a96-f759-4e7c-8b2f-8a3b9c9323d0",
    "key": "ipip-neo120-c6-cautiousness-4",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "IPIP-NEO-120 — Cautiousness",
    "source": {
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "reviewedAt": "2026-12-06",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Very inaccurate",
      "Moderately inaccurate",
      "Neither inaccurate nor accurate",
      "Moderately accurate",
      "Very accurate"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.cautiousness",
          "method": "sum",
          "items": [
            "ipip-neo120-c6-cautiousness-4.01",
            "ipip-neo120-c6-cautiousness-4.02",
            "ipip-neo120-c6-cautiousness-4.03",
            "ipip-neo120-c6-cautiousness-4.04"
          ],
          "min": 4,
          "max": 20,
          "dimensionClass": "trait",
          "sourceConstruct": "Cautiousness",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c6-cautiousness-4.01",
            "ipip-neo120-c6-cautiousness-4.02",
            "ipip-neo120-c6-cautiousness-4.03",
            "ipip-neo120-c6-cautiousness-4.04"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "ipip-neo120-c6-cautiousness-4.01",
        "text": "Jump into things without thinking.",
        "required": true
      },
      {
        "id": "ipip-neo120-c6-cautiousness-4.02",
        "text": "Make rash decisions.",
        "required": true
      },
      {
        "id": "ipip-neo120-c6-cautiousness-4.03",
        "text": "Rush into things.",
        "required": true
      },
      {
        "id": "ipip-neo120-c6-cautiousness-4.04",
        "text": "Act without thinking.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:b92897c2cde20a06bc0d2866ff957c8d1b0d2f5570094a7d6c6eb32c2c611f06"
  },
  {
    "id": "8c947960-add8-48c8-bc52-6fb11bd65875",
    "key": "ipip-neo120-e3-assertiveness-4",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "IPIP-NEO-120 — Assertiveness",
    "source": {
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "reviewedAt": "2026-12-06",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Very inaccurate",
      "Moderately inaccurate",
      "Neither inaccurate nor accurate",
      "Moderately accurate",
      "Very accurate"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.assertiveness",
          "method": "sum",
          "items": [
            "ipip-neo120-e3-assertiveness-4.01",
            "ipip-neo120-e3-assertiveness-4.02",
            "ipip-neo120-e3-assertiveness-4.03",
            "ipip-neo120-e3-assertiveness-4.04"
          ],
          "min": 4,
          "max": 20,
          "dimensionClass": "trait",
          "sourceConstruct": "Assertiveness",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-e3-assertiveness-4.04"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "ipip-neo120-e3-assertiveness-4.01",
        "text": "Take charge.",
        "required": true
      },
      {
        "id": "ipip-neo120-e3-assertiveness-4.02",
        "text": "Try to lead others.",
        "required": true
      },
      {
        "id": "ipip-neo120-e3-assertiveness-4.03",
        "text": "Take control of things.",
        "required": true
      },
      {
        "id": "ipip-neo120-e3-assertiveness-4.04",
        "text": "Wait for others to lead the way.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:777caa38c85752e262ca368b11a1991a312658dad938b28ba8b64b61e8ba6b74"
  }
])
export const IPIP_NEO_FACET_CATALOG = deepFreeze([
  {
    "key": "ipip-neo120-a1-trust-4",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "baseline",
    "resultAxes": [
      "baseline"
    ],
    "topics": [
      "personality",
      "relationships"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 4,
    "durationMinutes": 2,
    "testStyle": "professional",
    "testLength": "short",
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
      "en": "IPIP-NEO-120 — Trust",
      "ru": "IPIP-NEO-120 — Доверие · EN",
      "es": "IPIP-NEO-120 — Confianza · EN"
    },
    "description": {
      "en": "Four original English items, descriptive facet score 4–20; standalone equivalence not established. Not a diagnosis.",
      "ru": "Четыре оригинальных английских пункта; описательная шкала 4–20. Самостоятельная форма отдельно не валидирована. Не диагноз.",
      "es": "Cuatro ítems originales en inglés; puntuación descriptiva 4–20. Sin validación independiente de la forma aislada. No diagnóstico."
    }
  },
  {
    "key": "ipip-neo120-c3-dutifulness-4",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "baseline",
    "resultAxes": [
      "baseline"
    ],
    "topics": [
      "personality",
      "work"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 4,
    "durationMinutes": 2,
    "testStyle": "professional",
    "testLength": "short",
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
      "en": "IPIP-NEO-120 — Dutifulness",
      "ru": "IPIP-NEO-120 — Ответственность · EN",
      "es": "IPIP-NEO-120 — Responsabilidad · EN"
    },
    "description": {
      "en": "Four original English items, descriptive facet score 4–20; standalone equivalence not established. Not a diagnosis.",
      "ru": "Четыре оригинальных английских пункта; описательная шкала 4–20. Самостоятельная форма отдельно не валидирована. Не диагноз.",
      "es": "Cuatro ítems originales en inglés; puntuación descriptiva 4–20. Sin validación independiente de la forma aislada. No diagnóstico."
    }
  },
  {
    "key": "ipip-neo120-c4-achievement-striving-4",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "baseline",
    "resultAxes": [
      "baseline"
    ],
    "topics": [
      "personality",
      "work"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 4,
    "durationMinutes": 2,
    "testStyle": "professional",
    "testLength": "short",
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
      "en": "IPIP-NEO-120 — Achievement striving",
      "ru": "IPIP-NEO-120 — Стремление к достижениям · EN",
      "es": "IPIP-NEO-120 — Afán de logro · EN"
    },
    "description": {
      "en": "Four original English items, descriptive facet score 4–20; standalone equivalence not established. Not a diagnosis.",
      "ru": "Четыре оригинальных английских пункта; описательная шкала 4–20. Самостоятельная форма отдельно не валидирована. Не диагноз.",
      "es": "Cuatro ítems originales en inglés; puntuación descriptiva 4–20. Sin validación independiente de la forma aislada. No diagnóstico."
    }
  },
  {
    "key": "ipip-neo120-c5-self-discipline-4",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "baseline",
    "resultAxes": [
      "baseline"
    ],
    "topics": [
      "personality",
      "work"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 4,
    "durationMinutes": 2,
    "testStyle": "professional",
    "testLength": "short",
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
      "en": "IPIP-NEO-120 — Self-discipline",
      "ru": "IPIP-NEO-120 — Самодисциплина · EN",
      "es": "IPIP-NEO-120 — Autodisciplina · EN"
    },
    "description": {
      "en": "Four original English items, descriptive facet score 4–20; standalone equivalence not established. Not a diagnosis.",
      "ru": "Четыре оригинальных английских пункта; описательная шкала 4–20. Самостоятельная форма отдельно не валидирована. Не диагноз.",
      "es": "Cuatro ítems originales en inglés; puntuación descriptiva 4–20. Sin validación independiente de la forma aislada. No diagnóstico."
    }
  },
  {
    "key": "ipip-neo120-c6-cautiousness-4",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "baseline",
    "resultAxes": [
      "baseline"
    ],
    "topics": [
      "personality",
      "work"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 4,
    "durationMinutes": 2,
    "testStyle": "professional",
    "testLength": "short",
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
      "en": "IPIP-NEO-120 — Cautiousness",
      "ru": "IPIP-NEO-120 — Обдуманность решений · EN",
      "es": "IPIP-NEO-120 — Prudencia · EN"
    },
    "description": {
      "en": "Four original English items, descriptive facet score 4–20; standalone equivalence not established. Not a diagnosis.",
      "ru": "Четыре оригинальных английских пункта; описательная шкала 4–20. Самостоятельная форма отдельно не валидирована. Не диагноз.",
      "es": "Cuatro ítems originales en inglés; puntuación descriptiva 4–20. Sin validación independiente de la forma aislada. No diagnóstico."
    }
  },
  {
    "key": "ipip-neo120-e3-assertiveness-4",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "baseline",
    "resultAxes": [
      "baseline"
    ],
    "topics": [
      "personality",
      "relationships"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 4,
    "durationMinutes": 2,
    "testStyle": "professional",
    "testLength": "short",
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
      "en": "IPIP-NEO-120 — Assertiveness",
      "ru": "IPIP-NEO-120 — Инициативность · EN",
      "es": "IPIP-NEO-120 — Asertividad · EN"
    },
    "description": {
      "en": "Four original English items, descriptive facet score 4–20; standalone equivalence not established. Not a diagnosis.",
      "ru": "Четыре оригинальных английских пункта; описательная шкала 4–20. Самостоятельная форма отдельно не валидирована. Не диагноз.",
      "es": "Cuatro ítems originales en inglés; puntuación descriptiva 4–20. Sin validación independiente de la forma aislada. No diagnóstico."
    }
  }
])
export const IPIP_NEO_FACET_ROWS = deepFreeze([
  [
    "ipip-neo120-a1-trust-4",
    "personality",
    "Explore relationships in which trust is helpful and those that call for caution; trust is not an unconditional obligation.",
    "Рассмотреть, в каких отношениях доверие помогает, где необходима осторожность. Доверие не является безусловной обязанностью."
  ],
  [
    "ipip-neo120-c3-dutifulness-4",
    "personality",
    "Explore whether commitments match real capacity and needs; do not judge a person's moral worth by the score.",
    "Исследовать соответствие обязательств реальным возможностям и потребностям; не оценивать моральную ценность человека по баллу."
  ],
  [
    "ipip-neo120-c4-achievement-striving-4",
    "personality",
    "Discuss the balance of achievement, personal goals and rest; intense effort is not always beneficial.",
    "Обсудить баланс стремления к достижениям, личных целей и отдыха; высокая интенсивность усилий не всегда полезна."
  ],
  [
    "ipip-neo120-c5-self-discipline-4",
    "personality",
    "Identify barriers to starting and completing tasks, and choose realistic ways to organize them while considering sleep, health and workload.",
    "Уточнить препятствия началу и завершению задач, выбрать реалистичные способы организации и учитывать сон, здоровье, нагрузку."
  ],
  [
    "ipip-neo120-c6-cautiousness-4",
    "personality",
    "Discuss when considering consequences is useful and when timely action is needed; maximum caution is not an ideal.",
    "Обсудить, когда полезно обдумывать последствия, а когда нужен своевременный шаг; не считать максимальную осторожность идеалом."
  ],
  [
    "ipip-neo120-e3-assertiveness-4",
    "personality",
    "Explore when initiative is appropriate and how it can coexist with respect for others' boundaries; this facet does not measure all assertiveness skills.",
    "Обсудить, в каких ситуациях инициатива уместна и как сочетать её с уважением чужих границ. Не измеряет все навыки ассертивности."
  ]
])
export const IPIP_NEO_FACET_DIMENSION_ROWS = deepFreeze([
  [
    "ipip-neo120-a1-trust-4",
    "trait.ipipneo120.trust",
    "personality",
    "Trust",
    "Доверие",
    "Explore relationships in which trust is helpful and those that call for caution; trust is not an unconditional obligation.",
    "Рассмотреть, в каких отношениях доверие помогает, где необходима осторожность. Доверие не является безусловной обязанностью."
  ],
  [
    "ipip-neo120-c3-dutifulness-4",
    "trait.ipipneo120.dutifulness",
    "personality",
    "Dutifulness",
    "Ответственность",
    "Explore whether commitments match real capacity and needs; do not judge a person's moral worth by the score.",
    "Исследовать соответствие обязательств реальным возможностям и потребностям; не оценивать моральную ценность человека по баллу."
  ],
  [
    "ipip-neo120-c4-achievement-striving-4",
    "trait.ipipneo120.achievement_striving",
    "personality",
    "Achievement striving",
    "Стремление к достижениям",
    "Discuss the balance of achievement, personal goals and rest; intense effort is not always beneficial.",
    "Обсудить баланс стремления к достижениям, личных целей и отдыха; высокая интенсивность усилий не всегда полезна."
  ],
  [
    "ipip-neo120-c5-self-discipline-4",
    "trait.ipipneo120.self_discipline",
    "personality",
    "Self-discipline",
    "Самодисциплина",
    "Identify barriers to starting and completing tasks, and choose realistic ways to organize them while considering sleep, health and workload.",
    "Уточнить препятствия началу и завершению задач, выбрать реалистичные способы организации и учитывать сон, здоровье, нагрузку."
  ],
  [
    "ipip-neo120-c6-cautiousness-4",
    "trait.ipipneo120.cautiousness",
    "personality",
    "Cautiousness",
    "Обдуманность решений",
    "Discuss when considering consequences is useful and when timely action is needed; maximum caution is not an ideal.",
    "Обсудить, когда полезно обдумывать последствия, а когда нужен своевременный шаг; не считать максимальную осторожность идеалом."
  ],
  [
    "ipip-neo120-e3-assertiveness-4",
    "trait.ipipneo120.assertiveness",
    "personality",
    "Assertiveness",
    "Инициативность",
    "Explore when initiative is appropriate and how it can coexist with respect for others' boundaries; this facet does not measure all assertiveness skills.",
    "Обсудить, в каких ситуациях инициатива уместна и как сочетать её с уважением чужих границ. Не измеряет все навыки ассертивности."
  ]
])
