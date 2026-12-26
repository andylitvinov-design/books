// Pinned author-university English form and editorial Russian edition; exact DB admission is required.
import {deepFreeze} from '../../lib/assessments/contracts.js'

export const NATIVE_FLOURISHING_EIGHT_DEFINITIONS=deepFreeze([
  {
    "id": "cf0bc9f5-4c7b-587f-a111-4f822d38a23f",
    "key": "flourishing-scale",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-university-form-v1",
    "timeframe": "general-self-evaluation-unspecified-period",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Flourishing Scale (FS)",
    "source": {
      "title": "Flourishing Scale — University of Illinois author-hosted January 2009 English form",
      "url": "https://labs.psychology.illinois.edu/~ediener/FS.html",
      "instrumentUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/FS.pdf",
      "sourceDocumentHash": "sha256:4e06b14bd2801049cc0c1ee8f2a5b67de5b213d01aacf7824175d1d76c8ba47b",
      "scoringUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/FS.pdf",
      "permissionUrl": "https://labs.psychology.illinois.edu/~ediener/FS.html",
      "additionalPermissionUrl": "https://labs.psychology.illinois.edu/~ediener/scales.html",
      "permission": "The author’s University of Illinois page expressly permits use without permission or charge by all professionals, including researchers and practitioners, with credit to the scale authors. The same page expressly permits translation; sending a copy is appreciated, not stated as a prerequisite.",
      "rightsBasis": "author-university-professional-use-and-translation-grant",
      "rightsDecision": "eligible-under-pinned-author-university-professional-use-grant",
      "rightsScope": "This practitioner-context course uses the specific original English form linked by the University permission page and a separately labelled editorial Russian translation. No endorsement, personal permission letter or unrestricted resale licence is claimed.",
      "conflictingPermissionUrl": "https://eddiener.com/scales/",
      "rightsSourceConflict": "The separate current eddiener.com scales page states noncommercial-only use. That narrower notice is preserved here as a source conflict; this edition is pinned to the author-hosted University form and its explicit broader professional-use and translation grant, not to a newer form downloaded from eddiener.com. The original article copyright and website design licence are not used as instrument permission.",
      "citation": "Diener, E., Wirtz, D., Tov, W., Kim-Prieto, C., Choi, D., Oishi, S., & Biswas-Diener, R. (2010). New Well-being Measures: Short Scales to Assess Flourishing and Positive and Negative Feelings. Social Indicators Research, 97(2), 143–156. https://doi.org/10.1007/s11205-009-9493-y",
      "attribution": "Flourishing Scale © Ed Diener and Robert Biswas-Diener, January 2009. Research attribution: Ed Diener, Derrick Wirtz, William Tov, Chu Kim-Prieto, Dong-won Choi, Shigehiro Oishi and Robert Biswas-Diener (2010). Reproduced from the authors’ University of Illinois form under its professional-use permission.",
      "validationSourceUrl": "https://link.springer.com/article/10.1007/s11205-009-9493-y",
      "reviewedAt": "2026-12-14",
      "formVersion": "Original author-hosted English 8-item, seven-point edition; separately pinned editorial Russian translation.",
      "nonDiagnostic": true,
      "missingResponsePolicy": "All 8 integer responses are required for a score. Missing responses are not converted to zero, imputed or prorated; the respondent may stop without receiving a score.",
      "interpretation": "Sum all eight responses, each 1–7: total 8–56. No reverse-keyed items. The original form describes higher scores as greater self-perceived psychological resources and strengths. There is one composite, not eight single-item subscales. No clinical cutoffs, population percentiles or objective judgments of personal worth are assigned.",
      "validationLimitations": "Published original-scale evidence does not validate this product, delivery mode or Holistic House Russian wording. No unverified population norms, percentiles or diagnostic meaning are assigned.",
      "editionNotes": "The January 2009 author form supplies eight items, seven response anchors and the exact sum. The professional-use and translation grant is on the University FS page. Publication metadata are checked against the publisher: Social Indicators Research 97(2), 143–156 (2010); the different volume/page numbers on the older University page are not repeated. No four-week recall period from SPANE, a different scale in the same article, is transferred to FS.",
      "translationStatus": "original-source-en-items",
      "languageNote": "Exact author-hosted English items and response anchors; the introduction is formatted for online administration."
    },
    "instructions": "Below are 8 statements with which you may agree or disagree. Using the 1–7 scale, indicate your agreement with each item.",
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
          "key": "resources.flourishing.total",
          "method": "sum",
          "items": [
            "fs.01",
            "fs.02",
            "fs.03",
            "fs.04",
            "fs.05",
            "fs.06",
            "fs.07",
            "fs.08"
          ],
          "reverseItems": [],
          "min": 8,
          "max": 56,
          "dimensionClass": "resources",
          "sourceConstruct": "Self-perceived psychological flourishing",
          "direction": "higher-reported-resource"
        }
      ]
    },
    "questions": [
      {
        "id": "fs.01",
        "text": "I lead a purposeful and meaningful life",
        "required": true
      },
      {
        "id": "fs.02",
        "text": "My social relationships are supportive and rewarding",
        "required": true
      },
      {
        "id": "fs.03",
        "text": "I am engaged and interested in my daily activities",
        "required": true
      },
      {
        "id": "fs.04",
        "text": "I actively contribute to the happiness and well-being of others",
        "required": true
      },
      {
        "id": "fs.05",
        "text": "I am competent and capable in the activities that are important to me",
        "required": true
      },
      {
        "id": "fs.06",
        "text": "I am a good person and live a good life",
        "required": true
      },
      {
        "id": "fs.07",
        "text": "I am optimistic about my future",
        "required": true
      },
      {
        "id": "fs.08",
        "text": "People respect me",
        "required": true
      }
    ],
    "optionalContext": [],
    "contentHash": "sha256:38ccfdcca86690ca8218f07657097d0e3b2f3ff54375ae1168ab71f655f70656"
  },
  {
    "id": "d1a0e0a6-b916-5101-a4b3-5dded81e125e",
    "key": "flourishing-scale",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-editorial-20261214-v1-unvalidated",
    "timeframe": "general-self-evaluation-unspecified-period",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Шкала психологического благополучия (Flourishing Scale)",
    "source": {
      "title": "Flourishing Scale — University of Illinois author-hosted January 2009 English form",
      "url": "https://labs.psychology.illinois.edu/~ediener/FS.html",
      "instrumentUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/FS.pdf",
      "sourceDocumentHash": "sha256:4e06b14bd2801049cc0c1ee8f2a5b67de5b213d01aacf7824175d1d76c8ba47b",
      "scoringUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/FS.pdf",
      "permissionUrl": "https://labs.psychology.illinois.edu/~ediener/FS.html",
      "additionalPermissionUrl": "https://labs.psychology.illinois.edu/~ediener/scales.html",
      "permission": "The author’s University of Illinois page expressly permits use without permission or charge by all professionals, including researchers and practitioners, with credit to the scale authors. The same page expressly permits translation; sending a copy is appreciated, not stated as a prerequisite.",
      "rightsBasis": "author-university-professional-use-and-translation-grant",
      "rightsDecision": "eligible-under-pinned-author-university-professional-use-grant",
      "rightsScope": "This practitioner-context course uses the specific original English form linked by the University permission page and a separately labelled editorial Russian translation. No endorsement, personal permission letter or unrestricted resale licence is claimed.",
      "conflictingPermissionUrl": "https://eddiener.com/scales/",
      "rightsSourceConflict": "The separate current eddiener.com scales page states noncommercial-only use. That narrower notice is preserved here as a source conflict; this edition is pinned to the author-hosted University form and its explicit broader professional-use and translation grant, not to a newer form downloaded from eddiener.com. The original article copyright and website design licence are not used as instrument permission.",
      "citation": "Diener, E., Wirtz, D., Tov, W., Kim-Prieto, C., Choi, D., Oishi, S., & Biswas-Diener, R. (2010). New Well-being Measures: Short Scales to Assess Flourishing and Positive and Negative Feelings. Social Indicators Research, 97(2), 143–156. https://doi.org/10.1007/s11205-009-9493-y",
      "attribution": "Flourishing Scale © Ed Diener and Robert Biswas-Diener, January 2009. Research attribution: Ed Diener, Derrick Wirtz, William Tov, Chu Kim-Prieto, Dong-won Choi, Shigehiro Oishi and Robert Biswas-Diener (2010). Reproduced from the authors’ University of Illinois form under its professional-use permission.",
      "validationSourceUrl": "https://link.springer.com/article/10.1007/s11205-009-9493-y",
      "reviewedAt": "2026-12-14",
      "formVersion": "Original author-hosted English 8-item, seven-point edition; separately pinned editorial Russian translation.",
      "nonDiagnostic": true,
      "missingResponsePolicy": "All 8 integer responses are required for a score. Missing responses are not converted to zero, imputed or prorated; the respondent may stop without receiving a score.",
      "interpretation": "Sum all eight responses, each 1–7: total 8–56. No reverse-keyed items. The original form describes higher scores as greater self-perceived psychological resources and strengths. There is one composite, not eight single-item subscales. No clinical cutoffs, population percentiles or objective judgments of personal worth are assigned.",
      "validationLimitations": "Published original-scale evidence does not validate this product, delivery mode or Holistic House Russian wording. No unverified population norms, percentiles or diagnostic meaning are assigned.",
      "editionNotes": "The January 2009 author form supplies eight items, seven response anchors and the exact sum. The professional-use and translation grant is on the University FS page. Publication metadata are checked against the publisher: Social Indicators Research 97(2), 143–156 (2010); the different volume/page numbers on the older University page are not repeated. No four-week recall period from SPANE, a different scale in the same article, is transferred to FS.",
      "translationStatus": "editorial-forward-translation-not-psychometrically-validated",
      "languageNote": "Редакционный перевод Holistic House с исходной английской формы. Независимая психометрическая валидация этой русской редакции не подтверждена; это не опубликованная валидированная адаптация.",
      "translationSourceDefinitionId": "cf0bc9f5-4c7b-587f-a111-4f822d38a23f",
      "translationSourceContentHash": "sha256:38ccfdcca86690ca8218f07657097d0e3b2f3ff54375ae1168ab71f655f70656",
      "translationSourceUrl": "https://labs.psychology.illinois.edu/~ediener/Documents/FS.pdf",
      "translationBasis": "Holistic House editorial forward translation under the author University translation grant. Original item order, seven numeric choices, single sum and unspecified recall period are preserved. This is not represented as an official or psychometrically validated translation."
    },
    "instructions": "Ниже приведены восемь утверждений, с которыми вы можете согласиться или не согласиться. По шкале от 1 до 7 отметьте, насколько вы согласны с каждым утверждением.",
    "answerScale": {
      "min": 1,
      "max": 7
    },
    "responseAnchors": [
      "Совершенно не согласен(-на)",
      "Не согласен(-на)",
      "Немного не согласен(-на)",
      "Не могу ни согласиться, ни не согласиться",
      "Немного согласен(-на)",
      "Согласен(-на)",
      "Совершенно согласен(-на)"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.flourishing.total",
          "method": "sum",
          "items": [
            "fs.01",
            "fs.02",
            "fs.03",
            "fs.04",
            "fs.05",
            "fs.06",
            "fs.07",
            "fs.08"
          ],
          "reverseItems": [],
          "min": 8,
          "max": 56,
          "dimensionClass": "resources",
          "sourceConstruct": "Self-perceived psychological flourishing",
          "direction": "higher-reported-resource"
        }
      ]
    },
    "questions": [
      {
        "id": "fs.01",
        "text": "В моей жизни есть цель и смысл.",
        "required": true
      },
      {
        "id": "fs.02",
        "text": "Мои отношения с другими людьми дают мне поддержку и удовлетворение.",
        "required": true
      },
      {
        "id": "fs.03",
        "text": "Я увлечён(-ена) своими повседневными занятиями и заинтересован(а) в них.",
        "required": true
      },
      {
        "id": "fs.04",
        "text": "Я активно способствую счастью и благополучию других людей.",
        "required": true
      },
      {
        "id": "fs.05",
        "text": "Я компетентен(-на) и способен(-на) справляться с занятиями, которые для меня важны.",
        "required": true
      },
      {
        "id": "fs.06",
        "text": "Я хороший человек и живу хорошей жизнью.",
        "required": true
      },
      {
        "id": "fs.07",
        "text": "Я с оптимизмом смотрю в своё будущее.",
        "required": true
      },
      {
        "id": "fs.08",
        "text": "Люди меня уважают.",
        "required": true
      }
    ],
    "optionalContext": [],
    "contentHash": "sha256:094f545f2ab4d20296ab1c50801f944f0b126dd24ca50719af3f984c288be47c"
  }
])

export const NATIVE_FLOURISHING_EIGHT_CATALOG=deepFreeze([
  {
    "key": "flourishing-scale",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "resources",
    "topics": [
      "wellbeing",
      "resources",
      "meaning",
      "personality"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 8,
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
      "en": "Flourishing Scale (FS)",
      "ru": "Шкала психологического благополучия (Flourishing Scale) · EN",
      "es": "Escala de florecimiento (FS) · EN"
    },
    "description": {
      "en": "Eight statements about self-perceived purpose, relationships and positive functioning. One sum from 8 to 56; no diagnosis or separate scores for individual statements.",
      "ru": "Восемь утверждений на английском о субъективном ощущении смысла, отношений и благополучия. Одна сумма от 8 до 56; без диагноза и отдельных шкал по каждому утверждению.",
      "es": "Ocho afirmaciones en inglés sobre propósito, relaciones y funcionamiento percibidos. Una suma de 8 a 56; sin diagnóstico ni subescalas de un solo ítem."
    }
  }
])

export const NATIVE_FLOURISHING_EIGHT_INTERPRETATION_ROWS=deepFreeze([
  [
    "flourishing-scale",
    "resources",
    "Choose one area named by the statements that feels meaningful to you, and identify a small action or support that could help there. Use the total as a prompt for reflection, not a judgment of your worth.",
    "Выберите одну лично значимую область из утверждений и определите небольшое действие или поддержку, которые могли бы в ней помочь. Используйте сумму как повод для размышления, а не оценку вашей ценности."
  ]
])

export const NATIVE_FLOURISHING_EIGHT_DIMENSION_ROWS=deepFreeze([
  [
    "flourishing-scale",
    "resources.flourishing.total",
    "resources",
    "Self-perceived flourishing",
    "Субъективное психологическое благополучие",
    "A higher total reflects stronger agreement with the eight positive-functioning statements. Context and personal interpretation matter; agreement with an item about being a good person is not an objective rating of moral worth.",
    "Более высокая сумма отражает больше согласия с восемью утверждениями о благополучии. Учитывайте обстоятельства и личный смысл ответов; согласие с фразой «я хороший человек» не является объективной оценкой нравственности."
  ]
])
