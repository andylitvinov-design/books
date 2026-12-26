// Pinned author-university English form and author-hosted Martemyanova Russian translation; exact DB admission is required.
import {deepFreeze} from '../../lib/assessments/contracts.js'

export const NATIVE_SWLS_FIVE_DEFINITIONS=deepFreeze([
  {
    "id": "de176f8a-b310-5be6-a685-b4513bbefe4f",
    "key": "swls",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-university-form-v1",
    "timeframe": "general-life-evaluation-unspecified-period",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Satisfaction With Life Scale (SWLS)",
    "source": {
      "title": "Satisfaction With Life Scale — University of Illinois author-hosted seven-point English form",
      "url": "https://labs.psychology.illinois.edu/~ediener/SWLS.html",
      "instrumentUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/SWLS_English.doc",
      "sourceDocumentHash": "sha256:b53b444d2e6a6efee8fa2b4ab2a805de9af6d2c741d2def5645fa4ea9b2f7b63",
      "scoringUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/SWLS_English.doc",
      "permissionUrl": "https://labs.psychology.illinois.edu/~ediener/SWLS.html",
      "additionalPermissionUrl": "https://labs.psychology.illinois.edu/~ediener/scales.html",
      "permission": "The author’s University of Illinois page expressly permits use without permission or charge by all professionals, including researchers and practitioners, with credit to the scale authors. The same page expressly permits translation; sending a copy is appreciated, not stated as a prerequisite.",
      "rightsBasis": "author-university-professional-use-and-translation-grant",
      "rightsDecision": "eligible-under-pinned-author-university-professional-use-grant",
      "rightsScope": "This practitioner-context course uses the specific original English form and Galina Martemyanova Russian translation linked by the University permission page. No endorsement, personal permission letter or unrestricted resale licence is claimed.",
      "conflictingPermissionUrl": "https://eddiener.com/scales/",
      "rightsSourceConflict": "The separate current eddiener.com scales page states noncommercial-only use. That narrower notice is preserved here as a source conflict; this edition is pinned to the author-hosted University form and its explicit broader professional-use and translation grant, not to a newer form downloaded from eddiener.com. The original article copyright and website design licence are not used as instrument permission.",
      "citation": "Diener, E., Emmons, R. A., Larsen, R. J., & Griffin, S. (1985). The Satisfaction With Life Scale. Journal of Personality Assessment, 49(1), 71–75. https://doi.org/10.1207/s15327752jpa4901_13",
      "attribution": "Ed Diener, Robert A. Emmons, Randy J. Larsen and Sharon Griffin; original 1985 Satisfaction With Life Scale. The English items and seven-point anchors are reproduced from the authors’ University of Illinois form.",
      "validationSourceUrl": "https://pubmed.ncbi.nlm.nih.gov/16367493/",
      "reviewedAt": "2026-12-14",
      "formVersion": "Original author-hosted English five-item, seven-point edition; Russian reproduces the separate University-hosted Galina Martemyanova form.",
      "nonDiagnostic": true,
      "missingResponsePolicy": "All 5 integer responses are required for a score. Missing responses are not converted to zero, imputed or prorated; the respondent may stop without receiving a score.",
      "interpretation": "Sum of all five responses, each 1–7: total 5–35. No reverse-keyed items. Higher totals describe greater reported satisfaction with life. A continuous descriptive result is provided; no clinical diagnosis, population percentile or universal cutoff is assigned. The original seven-point edition is not interchanged with the separately mentioned five-point variant.",
      "validationLimitations": "Original English evidence does not establish validation of this product or its digital delivery. The Russian form is author-hosted and credited to Galina Martemyanova; hosting alone is not evidence of independent psychometric validation. No validation findings or norms from a different Russian adaptation are transferred.",
      "editionNotes": "The author-hosted SWLS_English.doc supplies the exact five items, seven response anchors and summed-score interpretation. The University main page states professional use and translation permission. The separate older Documents/SWLS.html calls the scale public domain; because University pages disagree on copyright status, this implementation relies on the explicit professional-use grant rather than asserting universal public-domain status.",
      "availableRussianEditionUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/SWLS_Russian.pdf",
      "translationAuthorsUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/SWLS_Translators.pdf",
      "availableRussianEditionNote": "The Russian definition reproduces the University-hosted translation credited to Galina Martemyanova, including its five item sentences and seven labelled anchors. It is not the separate Osin–Leontiev adaptation. No independent psychometric validation of this particular Russian translation or digital presentation is asserted.",
      "translationStatus": "original-source-en-items",
      "languageNote": "Exact author-hosted English items and response anchors; the introduction is formatted for online administration."
    },
    "instructions": "Below are five statements that you may agree or disagree with. Using the 1–7 scale, indicate your agreement with each item. Please be open and honest in your responding.",
    "answerScale": {
      "min": 1,
      "max": 7
    },
    "responseAnchors": [
      "Strongly disagree",
      "Disagree",
      "Slightly disagree",
      "Neither agree nor disagree",
      "Slightly agree",
      "Agree",
      "Strongly agree"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.swls.total",
          "method": "sum",
          "items": [
            "swls.01",
            "swls.02",
            "swls.03",
            "swls.04",
            "swls.05"
          ],
          "reverseItems": [],
          "min": 5,
          "max": 35,
          "dimensionClass": "resources",
          "sourceConstruct": "Global cognitive satisfaction with life",
          "direction": "higher-reported-resource"
        }
      ]
    },
    "questions": [
      {
        "id": "swls.01",
        "text": "In most ways my life is close to my ideal.",
        "required": true
      },
      {
        "id": "swls.02",
        "text": "The conditions of my life are excellent.",
        "required": true
      },
      {
        "id": "swls.03",
        "text": "I am satisfied with my life.",
        "required": true
      },
      {
        "id": "swls.04",
        "text": "So far I have gotten the important things I want in life.",
        "required": true
      },
      {
        "id": "swls.05",
        "text": "If I could live my life over, I would change almost nothing.",
        "required": true
      }
    ],
    "optionalContext": [],
    "contentHash": "sha256:fdfac7649198e5171790e72637e277bdcda48d12ec67b052ed8669d0d2ae463d"
  },
  {
    "id": "98b6d843-fa33-5867-a47b-2da8dab92b78",
    "key": "swls",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "author-ru-martemyanova-university-form-v1",
    "timeframe": "general-life-evaluation-unspecified-period",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Шкала удовлетворенности жизнью (SWLS)",
    "source": {
      "title": "Satisfaction With Life Scale — author-hosted Russian translation by Galina Martemyanova",
      "url": "https://labs.psychology.illinois.edu/~ediener/SWLS.html",
      "instrumentUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/SWLS_Russian.pdf",
      "sourceDocumentHash": "sha256:70ea015854230ae995faa51f9ac3e88c5c7b5729387de151556eda2abf459723",
      "scoringUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/SWLS_Russian.pdf",
      "permissionUrl": "https://labs.psychology.illinois.edu/~ediener/SWLS.html",
      "additionalPermissionUrl": "https://labs.psychology.illinois.edu/~ediener/scales.html",
      "permission": "The author’s University of Illinois page expressly permits use without permission or charge by all professionals, including researchers and practitioners, with credit to the scale authors. The same page expressly permits translation; sending a copy is appreciated, not stated as a prerequisite.",
      "rightsBasis": "author-university-professional-use-and-translation-grant",
      "rightsDecision": "eligible-under-pinned-author-university-professional-use-grant",
      "rightsScope": "This practitioner-context course uses the specific original English form and Galina Martemyanova Russian translation linked by the University permission page. No endorsement, personal permission letter or unrestricted resale licence is claimed.",
      "conflictingPermissionUrl": "https://eddiener.com/scales/",
      "rightsSourceConflict": "The separate current eddiener.com scales page states noncommercial-only use. That narrower notice is preserved here as a source conflict; this edition is pinned to the author-hosted University form and its explicit broader professional-use and translation grant, not to a newer form downloaded from eddiener.com. The original article copyright and website design licence are not used as instrument permission.",
      "citation": "Diener, E., Emmons, R. A., Larsen, R. J., & Griffin, S. (1985). The Satisfaction With Life Scale. Journal of Personality Assessment, 49(1), 71–75. https://doi.org/10.1207/s15327752jpa4901_13",
      "attribution": "Satisfaction With Life Scale by Ed Diener, Robert A. Emmons, Randy J. Larsen and Sharon Griffin (1985). Russian translation: Galina Martemyanova, as credited by the author-hosted SWLS_Translators.pdf. Exact Russian item text and response labels reproduced from SWLS_Russian.pdf under the University professional-use grant.",
      "validationSourceUrl": "https://pubmed.ncbi.nlm.nih.gov/16367493/",
      "reviewedAt": "2026-12-14",
      "formVersion": "Original author-hosted English five-item, seven-point edition; Russian reproduces the separate University-hosted Galina Martemyanova form.",
      "nonDiagnostic": true,
      "missingResponsePolicy": "All 5 integer responses are required for a score. Missing responses are not converted to zero, imputed or prorated; the respondent may stop without receiving a score.",
      "interpretation": "Sum of all five responses, each 1–7: total 5–35. No reverse-keyed items. Higher totals describe greater reported satisfaction with life. A continuous descriptive result is provided; no clinical diagnosis, population percentile or universal cutoff is assigned. The original seven-point edition is not interchanged with the separately mentioned five-point variant.",
      "validationLimitations": "Original English evidence does not establish validation of this product or its digital delivery. The Russian form is author-hosted and credited to Galina Martemyanova; hosting alone is not evidence of independent psychometric validation. No validation findings or norms from a different Russian adaptation are transferred.",
      "editionNotes": "The author-hosted SWLS_English.doc supplies the exact five items, seven response anchors and summed-score interpretation. The University main page states professional use and translation permission. The separate older Documents/SWLS.html calls the scale public domain; because University pages disagree on copyright status, this implementation relies on the explicit professional-use grant rather than asserting universal public-domain status.",
      "availableRussianEditionUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/SWLS_Russian.pdf",
      "translationAuthorsUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/SWLS_Translators.pdf",
      "availableRussianEditionNote": "The Russian definition reproduces the University-hosted translation credited to Galina Martemyanova, including its five item sentences and seven labelled anchors. It is not the separate Osin–Leontiev adaptation. No independent psychometric validation of this particular Russian translation or digital presentation is asserted.",
      "translationStatus": "author-hosted-translation-validation-not-established",
      "languageNote": "Точные формулировки русского перевода Галины Мартемьяновой, опубликованного на авторском сайте University of Illinois. Это не редакционный перевод Holistic House. Размещение на авторском сайте само по себе не подтверждает независимую психометрическую валидацию; данные другой русской адаптации не переносятся.",
      "translationSourceDefinitionId": "de176f8a-b310-5be6-a685-b4513bbefe4f",
      "translationSourceContentHash": "sha256:fdfac7649198e5171790e72637e277bdcda48d12ec67b052ed8669d0d2ae463d",
      "translationSourceUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/SWLS_Russian.pdf",
      "translationBasis": "Published author-hosted Russian translation, not a new forward translation. Five items, original grammatical forms and all seven response labels are transcribed from the scanned University PDF. Numeric response ordering remains ascending; scan line breaks and extra spacing are normalized. Item wording and scoring are unchanged. The pinned file was freshly downloaded again and its SHA-256 matched the earlier downloaded source; the signature on the scan confirms the translator.",
      "translationSourceDocumentHash": "sha256:70ea015854230ae995faa51f9ac3e88c5c7b5729387de151556eda2abf459723",
      "translationAuthor": "Galina Martemyanova",
      "validationEvidenceStatus": "not-established-for-this-specific-author-hosted-russian-translation",
      "modifications": "Digital layout only: scanned line breaks and extra spacing normalized; each statement shown as an individual item with the original seven numeric response values. Original Russian wording and grammatical forms retained. The scanned neutral anchor is transcribed with ordinary spaces around its conjunctions, retaining its full slash-delimited explanation."
    },
    "instructions": "Ниже приведены пять высказываний, с которыми Вы можете согласиться или не согласиться. Используя 7-балльную шкалу, поставьте каждому высказыванию подходящий, по Вашему мнению, балл. Пожалуйста, будьте откровенны и честны в своих ответах.",
    "answerScale": {
      "min": 1,
      "max": 7
    },
    "responseAnchors": [
      "совершенно несогласен",
      "несогласен",
      "немного не согласен",
      "неопределенно /и согласен и не согласен/",
      "немного согласен",
      "согласен",
      "совершенно согласен"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.swls.total",
          "method": "sum",
          "items": [
            "swls.01",
            "swls.02",
            "swls.03",
            "swls.04",
            "swls.05"
          ],
          "reverseItems": [],
          "min": 5,
          "max": 35,
          "dimensionClass": "resources",
          "sourceConstruct": "Global cognitive satisfaction with life",
          "direction": "higher-reported-resource"
        }
      ]
    },
    "questions": [
      {
        "id": "swls.01",
        "text": "Почти во всем моя жизнь соответствует моему идеалу.",
        "required": true
      },
      {
        "id": "swls.02",
        "text": "Условия моей жизни превосходные.",
        "required": true
      },
      {
        "id": "swls.03",
        "text": "Я удовлетворен своей жизнью.",
        "required": true
      },
      {
        "id": "swls.04",
        "text": "Пока я достигал в главном всего, чего хотел в жизни.",
        "required": true
      },
      {
        "id": "swls.05",
        "text": "Если бы я смог прожить свою жизнь еще раз, я бы почти ничего в ней не изменил.",
        "required": true
      }
    ],
    "optionalContext": [],
    "contentHash": "sha256:5addf5859aa87035e32432c3b488b675cfc36b1645266796b87d5d4c30fde94e"
  }
])

export const NATIVE_SWLS_FIVE_CATALOG=deepFreeze([
  {
    "key": "swls",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "resources",
    "topics": [
      "wellbeing",
      "resources",
      "personality"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 5,
    "durationMinutes": 2,
    "testStyle": "professional",
    "testLength": "short",
    "suggestedRepeatDays": 30,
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
      "en": "Satisfaction With Life Scale (SWLS)",
      "ru": "Шкала удовлетворённости жизнью (SWLS) · EN",
      "es": "Escala de satisfacción con la vida (SWLS) · EN"
    },
    "description": {
      "en": "Five statements about your overall satisfaction with life. One total from 5 to 35; the score does not diagnose a condition or rank your life against other people.",
      "ru": "Пять утверждений на английском об общей удовлетворённости жизнью. Одна сумма от 5 до 35; результат не ставит диагноз и не оценивает вашу жизнь по сравнению с другими людьми.",
      "es": "Cinco afirmaciones en inglés sobre satisfacción general con la vida. Una suma de 5 a 35; no ofrece un diagnóstico ni clasifica tu vida frente a otras personas."
    }
  }
])

export const NATIVE_SWLS_FIVE_INTERPRETATION_ROWS=deepFreeze([
  [
    "swls",
    "resources",
    "Reflect on one area of life that matters to your own standards and one change or source of support you would find useful. Consider this overall life judgment alongside your circumstances, without judging yourself by the number.",
    "Выберите одну область жизни, важную по вашим собственным меркам, и одно изменение или источник поддержки, которые могли бы помочь. Рассматривайте общую оценку жизни вместе с обстоятельствами, без оценки себя по числу."
  ]
])

export const NATIVE_SWLS_FIVE_DIMENSION_ROWS=deepFreeze([
  [
    "swls",
    "resources.swls.total",
    "resources",
    "Satisfaction with life",
    "Удовлетворённость жизнью",
    "A higher sum means stronger agreement with the five life-satisfaction statements. This is your reported evaluation, not an objective assessment of how successful your life is.",
    "Более высокая сумма означает больше согласия с пятью утверждениями об удовлетворённости жизнью. Это ваша собственная оценка, а не объективное измерение успешности жизни."
  ]
])
