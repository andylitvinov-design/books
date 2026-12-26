// Author-supplied English VQ and separate editorial Russian edition; exact DB admission is required.
import {deepFreeze} from '../../lib/assessments/contracts.js'

export const NATIVE_VQ_TEN_DEFINITIONS=deepFreeze([
  {
    "id": "d5ccbb29-c508-5154-afa4-defa1dc06845",
    "key": "vq-10",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "past-seven-days-including-today",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Valuing Questionnaire (VQ-10)",
    "source": {
      "title": "Valuing Questionnaire (VQ), Smout, Davies, Burns & Christie (2014)",
      "url": "https://www.drmatthewsmout.com/clinician-resources",
      "instrumentUrl": "https://www.drmatthewsmout.com/s/VQ-FINAL.pdf",
      "sourceDocumentHash": "sha256:7bfb560b9707ba220d7e1f6414bdfdfee03121bafded2fc5e9e6497ab46eb0de",
      "scoringUrl": "https://contextualscience.org/sites/default/files/Smout%20et%202014%20development%20of%20VQ%20published.pdf",
      "permissionUrl": "https://www.drmatthewsmout.com/clinician-resources",
      "permission": "The author explicitly permits free use by clinicians and researchers without written permission, with appropriate citation. This edition is prepared for practitioner-context assessment under that stated grant; no unrestricted product-resale licence is asserted and no separate written-author-approval condition is invented.",
      "rightsBasis": "author-clinical-and-research-use-with-citation",
      "citation": "Smout, M., Davies, M., Burns, N., & Christie, A. (2014). Development of the Valuing Questionnaire (VQ). Journal of Contextual Behavioral Science, 3(3), 164–172. https://doi.org/10.1016/j.jcbs.2014.06.001",
      "reviewedAt": "2026-12-14",
      "interpretation": "Two separate five-item sums: Progress (3,4,5,7,9) and Obstruction (1,2,6,8,10), each 0–30. Higher Progress indicates more reported action in valued directions; higher Obstruction indicates more reported interference with such action. No reverse-keyed items, combined total, clinical cutoffs or population norms.",
      "scoringEvidence": "Smout et al. (2014), Table 1: P=3,4,5,7,9; O=1,2,6,8,10. Appendix 1 gives the exact ten-item order. Author clinician-resources page specifies separate sums of five items.",
      "rightsDecision": "eligible-for-clinical-and-research-use-with-citation",
      "rightsScope": "The author explicitly grants clinicians and researchers free use with citation, without written permission. No noncommercial-only or unpaid-therapy condition is stated. This source grant is used in the practitioner-context course; the journal article copyright is not treated as a restriction on the separately supplied questionnaire.",
      "nonDiagnostic": true,
      "missingResponsePolicy": "All ten integer responses are required. No missing response is scored zero, imputed or prorated; the respondent may stop without receiving a score.",
      "responseAnchorNote": "The original form labels only endpoints 0 and 6. Intermediate choices 1–5 retain their numeric labels; no invented verbal anchors.",
      "validationLimitations": "Published studies concern the original English VQ. This does not validate this product, mode or editorial Russian translation. No clinical cutoffs, population percentiles or universal norms are assigned.",
      "translationStatus": "original-source-en-items"
    },
    "answerScale": {
      "min": 0,
      "max": 6
    },
    "responseAnchors": [
      "Not at all true",
      "1",
      "2",
      "3",
      "4",
      "5",
      "Completely true"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.vq.progress",
          "method": "sum",
          "items": [
            "vq3",
            "vq4",
            "vq5",
            "vq7",
            "vq9"
          ],
          "min": 0,
          "max": 30,
          "dimensionClass": "resources",
          "sourceConstruct": "Progress in valued living",
          "direction": "higher-reported-resource",
          "reverseItems": []
        },
        {
          "key": "resources.vq.obstruction",
          "method": "sum",
          "items": [
            "vq1",
            "vq2",
            "vq6",
            "vq8",
            "vq10"
          ],
          "min": 0,
          "max": 30,
          "dimensionClass": "resources",
          "sourceConstruct": "Obstruction of valued living",
          "direction": "lower-reported-difficulty",
          "reverseItems": []
        }
      ]
    },
    "questions": [
      {
        "id": "vq1",
        "text": "I spent a lot of time thinking about the past or future, rather than being engaged in activities that mattered to me",
        "required": true
      },
      {
        "id": "vq2",
        "text": "I was basically on “auto-pilot” most of the time",
        "required": true
      },
      {
        "id": "vq3",
        "text": "I worked toward my goals even if I didn’t feel motivated to",
        "required": true
      },
      {
        "id": "vq4",
        "text": "I was proud about how I lived my life",
        "required": true
      },
      {
        "id": "vq5",
        "text": "I made progress in the areas of my life I care most about",
        "required": true
      },
      {
        "id": "vq6",
        "text": "Difficult thoughts, feelings or memories got in the way of what I really wanted to do",
        "required": true
      },
      {
        "id": "vq7",
        "text": "I continued to get better at being the kind of person I want to be",
        "required": true
      },
      {
        "id": "vq8",
        "text": "When things didn’t go according to plan, I gave up easily",
        "required": true
      },
      {
        "id": "vq9",
        "text": "I felt like I had a purpose in life",
        "required": true
      },
      {
        "id": "vq10",
        "text": "It seemed like I was just ‘going through the motions’, rather than focusing on what was important to me",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "instructions": "Please read each statement carefully and then choose the number which best describes how much the statement was true for you during the past week, including today.",
    "contentHash": "sha256:d7d6c994a670b51b894cc9d3cc9abef28750888b7bca8398d13c76e7197fa1ec"
  },
  {
    "id": "aa1428b6-ee69-5953-a95e-b2b7014c9997",
    "key": "vq-10",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-editorial-20261214-v1-unvalidated",
    "timeframe": "past-seven-days-including-today",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Опросник жизни в соответствии с ценностями (VQ-10)",
    "source": {
      "title": "Valuing Questionnaire (VQ), Smout, Davies, Burns & Christie (2014)",
      "url": "https://www.drmatthewsmout.com/clinician-resources",
      "instrumentUrl": "https://www.drmatthewsmout.com/s/VQ-FINAL.pdf",
      "sourceDocumentHash": "sha256:7bfb560b9707ba220d7e1f6414bdfdfee03121bafded2fc5e9e6497ab46eb0de",
      "scoringUrl": "https://contextualscience.org/sites/default/files/Smout%20et%202014%20development%20of%20VQ%20published.pdf",
      "permissionUrl": "https://www.drmatthewsmout.com/clinician-resources",
      "permission": "The author explicitly permits free use by clinicians and researchers without written permission, with appropriate citation. This edition is prepared for practitioner-context assessment under that stated grant; no unrestricted product-resale licence is asserted and no separate written-author-approval condition is invented.",
      "rightsBasis": "author-clinical-and-research-use-with-citation",
      "citation": "Smout, M., Davies, M., Burns, N., & Christie, A. (2014). Development of the Valuing Questionnaire (VQ). Journal of Contextual Behavioral Science, 3(3), 164–172. https://doi.org/10.1016/j.jcbs.2014.06.001",
      "reviewedAt": "2026-12-14",
      "interpretation": "Two separate five-item sums: Progress (3,4,5,7,9) and Obstruction (1,2,6,8,10), each 0–30. Higher Progress indicates more reported action in valued directions; higher Obstruction indicates more reported interference with such action. No reverse-keyed items, combined total, clinical cutoffs or population norms.",
      "translationStatus": "editorial-forward-translation-not-psychometrically-validated",
      "translationSourceDefinitionId": "d5ccbb29-c508-5154-afa4-defa1dc06845",
      "translationSourceContentHash": "sha256:d7d6c994a670b51b894cc9d3cc9abef28750888b7bca8398d13c76e7197fa1ec",
      "translationSourceUrl": "https://www.drmatthewsmout.com/s/VQ-FINAL.pdf",
      "languageNote": "Редакционный перевод Holistic House. Независимая психометрическая валидация данной русской редакции не подтверждена; это не опубликованная валидированная адаптация.",
      "translationBasis": "Holistic House forward translation of the original ten-item English VQ, preserving order, seven numeric choices, endpoint anchors, timeframe and the two original five-item sums. Not presented as a published validated translation.",
      "scoringEvidence": "Smout et al. (2014), Table 1: P=3,4,5,7,9; O=1,2,6,8,10. Appendix 1 gives the exact ten-item order. Author clinician-resources page specifies separate sums of five items.",
      "rightsDecision": "eligible-for-clinical-and-research-use-with-citation",
      "rightsScope": "The author explicitly grants clinicians and researchers free use with citation, without written permission. No noncommercial-only or unpaid-therapy condition is stated. This source grant is used in the practitioner-context course; the journal article copyright is not treated as a restriction on the separately supplied questionnaire.",
      "nonDiagnostic": true,
      "missingResponsePolicy": "All ten integer responses are required. No missing response is scored zero, imputed or prorated; the respondent may stop without receiving a score.",
      "responseAnchorNote": "The original form labels only endpoints 0 and 6. Intermediate choices 1–5 retain their numeric labels; no invented verbal anchors.",
      "validationLimitations": "Published studies concern the original English VQ. This does not validate this product, mode or editorial Russian translation. No clinical cutoffs, population percentiles or universal norms are assigned."
    },
    "answerScale": {
      "min": 0,
      "max": 6
    },
    "responseAnchors": [
      "Совсем не верно",
      "1",
      "2",
      "3",
      "4",
      "5",
      "Полностью верно"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.vq.progress",
          "method": "sum",
          "items": [
            "vq3",
            "vq4",
            "vq5",
            "vq7",
            "vq9"
          ],
          "min": 0,
          "max": 30,
          "dimensionClass": "resources",
          "sourceConstruct": "Progress in valued living",
          "direction": "higher-reported-resource",
          "reverseItems": []
        },
        {
          "key": "resources.vq.obstruction",
          "method": "sum",
          "items": [
            "vq1",
            "vq2",
            "vq6",
            "vq8",
            "vq10"
          ],
          "min": 0,
          "max": 30,
          "dimensionClass": "resources",
          "sourceConstruct": "Obstruction of valued living",
          "direction": "lower-reported-difficulty",
          "reverseItems": []
        }
      ]
    },
    "questions": [
      {
        "id": "vq1",
        "text": "Я много времени думал(а) о прошлом или будущем вместо того, чтобы заниматься тем, что для меня важно.",
        "required": true
      },
      {
        "id": "vq2",
        "text": "Большую часть времени я действовал(а) как будто на «автопилоте».",
        "required": true
      },
      {
        "id": "vq3",
        "text": "Я работал(а) над достижением своих целей, даже когда не чувствовал(а) мотивации.",
        "required": true
      },
      {
        "id": "vq4",
        "text": "Я гордился(-лась) тем, как проживал(а) свою жизнь.",
        "required": true
      },
      {
        "id": "vq5",
        "text": "Я продвинулся(-лась) в тех областях жизни, которые для меня наиболее важны.",
        "required": true
      },
      {
        "id": "vq6",
        "text": "Трудные мысли, чувства или воспоминания мешали мне делать то, чего я действительно хотел(а).",
        "required": true
      },
      {
        "id": "vq7",
        "text": "Я продолжал(а) приближаться к тому, каким человеком хочу быть.",
        "required": true
      },
      {
        "id": "vq8",
        "text": "Когда всё шло не по плану, я легко сдавался(-лась).",
        "required": true
      },
      {
        "id": "vq9",
        "text": "Я чувствовал(а), что в моей жизни есть цель.",
        "required": true
      },
      {
        "id": "vq10",
        "text": "Казалось, что я просто действую механически, вместо того чтобы сосредоточиться на том, что для меня важно.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "instructions": "Внимательно прочитайте каждое утверждение и выберите число, которое лучше всего показывает, насколько оно было верно для вас за последнюю неделю, включая сегодняшний день.",
    "contentHash": "sha256:64f4bcb3a7da333e43b170988f30e008c684b34910ebae63c07989a2a12aa37f"
  }
])
export const NATIVE_VQ_TEN_CATALOG=deepFreeze([
  {
    "key": "vq-10",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "resources",
    "topics": [
      "meaning",
      "resources",
      "personality"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "other"
    ],
    "questionCount": 10,
    "durationMinutes": 3,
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
      "en": "Valuing Questionnaire (VQ-10)",
      "ru": "Жизнь в соответствии с ценностями (VQ-10) · EN",
      "es": "Acción según valores (VQ-10) · EN"
    },
    "description": {
      "en": "Ten statements about the past week, including today. Separate Progress and Obstruction sums, each 0–30; no combined score or diagnosis.",
      "ru": "Десять утверждений на английском о последней неделе, включая сегодня. Отдельные суммы движения к ценностям и препятствий, каждая 0–30; без общего балла и диагноза.",
      "es": "Diez afirmaciones en inglés sobre la última semana, incluido hoy. Sumas separadas de Progreso y Obstáculos, cada una de 0–30; sin puntuación global ni diagnóstico."
    }
  }
])
export const NATIVE_VQ_TEN_INTERPRETATION_ROWS=deepFreeze([
  [
    "vq-10",
    "resources",
    "Choose one personally meaningful action for the coming week and notice what could support it or get in its way. Progress and Obstruction describe different experiences and should be considered separately.",
    "Выберите одно лично значимое действие на ближайшую неделю и отметьте, что может помочь или помешать ему. Движение к ценностям и препятствия описывают разные стороны опыта и рассматриваются отдельно."
  ]
])
export const NATIVE_VQ_TEN_DIMENSION_ROWS=deepFreeze([
  [
    "vq-10",
    "resources.vq.progress",
    "resources",
    "Progress in valued living",
    "Движение в соответствии с ценностями",
    "A higher sum reflects more reported movement toward what matters to you during the past week. Consider a concrete action and its context, without treating the score as a measure of personal worth.",
    "Более высокая сумма отражает больше действий в направлении того, что важно именно вам, за последнюю неделю. Рассмотрите конкретное действие и его обстоятельства; балл не оценивает вашу ценность как человека."
  ],
  [
    "vq-10",
    "resources.vq.obstruction",
    "resources",
    "Obstruction of valued living",
    "Препятствия жизни в соответствии с ценностями",
    "A higher sum reflects more reported distraction, avoidance or difficult experiences interfering with valued action. Identify one obstacle and a workable form of support; this is not a diagnosis or the reverse of Progress.",
    "Более высокая сумма отражает больше отвлечения, избегания или трудных переживаний, мешающих важным действиям. Выберите одно препятствие и посильную поддержку; это не диагноз и не обратный балл шкалы движения к ценностям."
  ]
])
