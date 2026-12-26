// Separate immutable author English and editorial Russian editions; exact DB admission is required.
import { deepFreeze } from '../../lib/assessments/contracts.js'

export const NATIVE_CSI_FOUR_DEFINITIONS = deepFreeze([
  {
    "id": "7eca8230-90bb-5b6b-bbc3-d20d34d6c159",
    "key": "csi-4",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "author-en-csi4-v1",
    "timeframe": "general-current-no-fixed-period",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Couples Satisfaction Index — CSI-4",
    "source": {
      "title": "Funk & Rogge (2007), Couples Satisfaction Index — four-item author form",
      "url": "https://couples-research.com/measures/",
      "questionnaireUrl": "https://couples-research.com/wp-content/uploads/2017/06/CSI-4.docx",
      "scoringUrl": "https://couples-research.com/wp-content/uploads/2017/06/CSI-4.docx",
      "permissionUrl": "https://couples-research.com/measures/",
      "sourceFileHash": "sha256:8902dec1852bba15b8ffeae6096488b03b820a12c4fbf2fba2662503e33de123",
      "permission": "The authors make the CSI scales freely available for research and clinical use. The downloadable CSI-4 form says no further permission is required and that study-specific permission letters will not be generated.",
      "rightsDecision": "eligible-for-research-and-clinical-use-with-credit",
      "rightsScope": "The explicit grant covers clinical and research settings and contains no noncommercial-only condition. It is not restricted to unpaid psychotherapy. This record does not recast a standalone commercial course as clinical care or claim an unlimited resale licence; the actual setting must be represented accurately.",
      "translationNote": "Author English item text; only visual line breaks and typesetting of Some-what were normalized. The preceding instruction is editorial.",
      "citation": "Funk, J. L., & Rogge, R. D. (2007). Testing the ruler with item response theory: Increasing precision of measurement for relationship satisfaction with the Couples Satisfaction Index. Journal of Family Psychology, 21(4), 572–583. https://doi.org/10.1037/0893-3200.21.4.572",
      "reviewedAt": "2026-12-14",
      "nonDiagnostic": true,
      "formVersion": "Author CSI-4 download, item 1 uses 0–6, items 2–4 use 0–5",
      "languageNote": "Original English author items.",
      "translationStatus": "original-en-author-items",
      "missingResponsePolicy": "All four integer answers are required to compute a score; zero is a valid answer, never a substitute for a missing response. No imputation or prorating. The entire instrument may be skipped if it is not applicable.",
      "applicability": "Current romantic or marital relationship. Do not require people without an applicable current relationship to answer hypothetically, and do not turn non-applicability into a zero score.",
      "administrationNote": "Authors recommend showing response labels/radio buttons without numeric point values. No answer is preselected. The source has no fixed recall window.",
      "interpretation": "Total 0–21; higher means higher reported relationship satisfaction. The author reference value below 13.5 (integer totals 0–13) suggests notable relationship dissatisfaction. This is not a diagnosis or a decision rule to leave or stay in a relationship; it is not a validated cutoff for this editorial Russian edition.",
      "publishedReferencePoint": {
        "value": 13.5,
        "comparison": "less-than",
        "integerEquivalent": "0–13",
        "meaning": "notable relationship dissatisfaction",
        "source": "https://couples-research.com/wp-content/uploads/2017/06/CSI-4.docx",
        "diagnostic": false,
        "validatedForEditorialRussian": false
      },
      "validationLimitations": "Original English psychometric findings and the published threshold do not establish validity of this Russian translation, every cultural setting, or this electronic administration."
    },
    "instructions": "Answer about your current romantic relationship. Choose the response that best describes your experience for each item.",
    "optionalContext": [],
    "answerScale": {
      "min": 0,
      "max": 5
    },
    "questions": [
      {
        "id": "csi4.01",
        "text": "Please indicate the degree of happiness, all things considered, of your relationship.",
        "required": true,
        "min": 0,
        "max": 6,
        "responseAnchors": [
          "Extremely Unhappy",
          "Fairly Unhappy",
          "A Little Unhappy",
          "Happy",
          "Very Happy",
          "Extremely Happy",
          "Perfect"
        ]
      },
      {
        "id": "csi4.02",
        "text": "I have a warm and comfortable relationship with my partner",
        "required": true,
        "min": 0,
        "max": 5,
        "responseAnchors": [
          "Not at all TRUE",
          "A little TRUE",
          "Somewhat TRUE",
          "Mostly TRUE",
          "Almost Completely TRUE",
          "Completely TRUE"
        ]
      },
      {
        "id": "csi4.03",
        "text": "How rewarding is your relationship with your partner?",
        "required": true,
        "min": 0,
        "max": 5,
        "responseAnchors": [
          "Not at all",
          "A little",
          "Somewhat",
          "Mostly",
          "Almost Completely",
          "Completely"
        ]
      },
      {
        "id": "csi4.04",
        "text": "In general, how satisfied are you with your relationship?",
        "required": true,
        "min": 0,
        "max": 5,
        "responseAnchors": [
          "Not at all",
          "A little",
          "Somewhat",
          "Mostly",
          "Almost Completely",
          "Completely"
        ]
      }
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "relationships.csi4.total",
          "method": "sum",
          "items": [
            "csi4.01",
            "csi4.02",
            "csi4.03",
            "csi4.04"
          ],
          "reverseItems": [],
          "min": 0,
          "max": 21,
          "dimensionClass": "relationships",
          "sourceConstruct": "Current relationship satisfaction — CSI-4 total",
          "direction": "higher-reported-resource"
        }
      ]
    },
    "contentHash": "sha256:d0a8c42f574d1f5e73e2984a35e222194aee0410c732dc28fa970a2b8fb23336"
  },
  {
    "id": "b90b2d1f-7780-5e02-9761-a35fb0e555e2",
    "key": "csi-4",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-editorial-20261214-v1-unvalidated",
    "timeframe": "general-current-no-fixed-period",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Индекс удовлетворённости отношениями — CSI-4",
    "source": {
      "title": "Funk & Rogge (2007), Couples Satisfaction Index — four-item author form",
      "url": "https://couples-research.com/measures/",
      "questionnaireUrl": "https://couples-research.com/wp-content/uploads/2017/06/CSI-4.docx",
      "scoringUrl": "https://couples-research.com/wp-content/uploads/2017/06/CSI-4.docx",
      "permissionUrl": "https://couples-research.com/measures/",
      "sourceFileHash": "sha256:8902dec1852bba15b8ffeae6096488b03b820a12c4fbf2fba2662503e33de123",
      "permission": "The authors make the CSI scales freely available for research and clinical use. The downloadable CSI-4 form says no further permission is required and that study-specific permission letters will not be generated.",
      "rightsDecision": "eligible-for-research-and-clinical-use-with-credit",
      "rightsScope": "The explicit grant covers clinical and research settings and contains no noncommercial-only condition. It is not restricted to unpaid psychotherapy. This record does not recast a standalone commercial course as clinical care or claim an unlimited resale licence; the actual setting must be represented accurately.",
      "translationNote": "No separate prior-approval condition for translation was identified in the author form; this editorial Russian translation is identified as a modification and does not claim author endorsement or validated equivalence.",
      "citation": "Funk, J. L., & Rogge, R. D. (2007). Testing the ruler with item response theory: Increasing precision of measurement for relationship satisfaction with the Couples Satisfaction Index. Journal of Family Psychology, 21(4), 572–583. https://doi.org/10.1037/0893-3200.21.4.572",
      "reviewedAt": "2026-12-14",
      "nonDiagnostic": true,
      "formVersion": "Author CSI-4 download, item 1 uses 0–6, items 2–4 use 0–5",
      "languageNote": "Редакционный перевод Holistic House; психометрическая валидизация этой русской формы не проводилась.",
      "translationStatus": "editorial-forward-translation-not-psychometrically-validated",
      "missingResponsePolicy": "All four integer answers are required to compute a score; zero is a valid answer, never a substitute for a missing response. No imputation or prorating. The entire instrument may be skipped if it is not applicable.",
      "applicability": "Current romantic or marital relationship. Do not require people without an applicable current relationship to answer hypothetically, and do not turn non-applicability into a zero score.",
      "administrationNote": "Authors recommend showing response labels/radio buttons without numeric point values. No answer is preselected. The source has no fixed recall window.",
      "interpretation": "Total 0–21; higher means higher reported relationship satisfaction. The author reference value below 13.5 (integer totals 0–13) suggests notable relationship dissatisfaction. This is not a diagnosis or a decision rule to leave or stay in a relationship; it is not a validated cutoff for this editorial Russian edition.",
      "publishedReferencePoint": {
        "value": 13.5,
        "comparison": "less-than",
        "integerEquivalent": "0–13",
        "meaning": "notable relationship dissatisfaction",
        "source": "https://couples-research.com/wp-content/uploads/2017/06/CSI-4.docx",
        "diagnostic": false,
        "validatedForEditorialRussian": false
      },
      "validationLimitations": "Original English psychometric findings and the published threshold do not establish validity of this Russian translation, every cultural setting, or this electronic administration.",
      "translationSourceDefinitionId": "7eca8230-90bb-5b6b-bbc3-d20d34d6c159",
      "translationSourceContentHash": "sha256:d0a8c42f574d1f5e73e2984a35e222194aee0410c732dc28fa970a2b8fb23336"
    },
    "instructions": "Ответьте о ваших текущих романтических или супружеских отношениях. Для каждого пункта выберите ответ, который лучше всего описывает ваш опыт.",
    "optionalContext": [],
    "answerScale": {
      "min": 0,
      "max": 5
    },
    "questions": [
      {
        "id": "csi4.01",
        "text": "Оцените, насколько счастливыми являются ваши отношения с учётом всех обстоятельств.",
        "required": true,
        "min": 0,
        "max": 6,
        "responseAnchors": [
          "Крайне несчастливые",
          "Довольно несчастливые",
          "Немного несчастливые",
          "Счастливые",
          "Очень счастливые",
          "Крайне счастливые",
          "Идеальные"
        ]
      },
      {
        "id": "csi4.02",
        "text": "У меня тёплые и комфортные отношения с моим партнёром",
        "required": true,
        "min": 0,
        "max": 5,
        "responseAnchors": [
          "Совсем не соответствует действительности",
          "Немного соответствует действительности",
          "Отчасти соответствует действительности",
          "В основном соответствует действительности",
          "Почти полностью соответствует действительности",
          "Полностью соответствует действительности"
        ]
      },
      {
        "id": "csi4.03",
        "text": "Насколько ваши отношения с партнёром приносят вам удовлетворение?",
        "required": true,
        "min": 0,
        "max": 5,
        "responseAnchors": [
          "Совсем нет",
          "Немного",
          "Отчасти",
          "В основном",
          "Почти полностью",
          "Полностью"
        ]
      },
      {
        "id": "csi4.04",
        "text": "В целом, насколько вы довольны своими отношениями?",
        "required": true,
        "min": 0,
        "max": 5,
        "responseAnchors": [
          "Совсем нет",
          "Немного",
          "Отчасти",
          "В основном",
          "Почти полностью",
          "Полностью"
        ]
      }
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "relationships.csi4.total",
          "method": "sum",
          "items": [
            "csi4.01",
            "csi4.02",
            "csi4.03",
            "csi4.04"
          ],
          "reverseItems": [],
          "min": 0,
          "max": 21,
          "dimensionClass": "relationships",
          "sourceConstruct": "Current relationship satisfaction — CSI-4 total",
          "direction": "higher-reported-resource"
        }
      ]
    },
    "contentHash": "sha256:b1d00eca067cf84f8d897dd560021f443d91b82e5e0a4ab8eaba2f1c92860c67"
  }
])
export const NATIVE_CSI_FOUR_CATALOG=deepFreeze([{
 key:'csi-4',version:'v1',instrumentLocale:'en',axis:'resources',
 topics:['relationships','intimacy'],moodAffinities:[],categoryAffinities:['relationships'],
 questionCount:4,durationMinutes:2,testStyle:'professional',testLength:'short',
 suggestedRepeatDays:30,cooldownDays:14,startable:true,access:'account',rightsStatus:'cleared',
 registrationRequired:true,guestEligible:false,starterEligible:false,free:true,explicitOptIn:true,analysisAxes:[],
 responseDisplay:'labels-only',
 applicabilityNotice:{
  en:'Answer only about a current romantic relationship. If this does not apply, skip this questionnaire; no score will be assigned.',
  ru:'Отвечайте только о текущих романтических отношениях. Если это сейчас не относится к вам, пропустите опросник; балл присвоен не будет.',
  es:'Responde solo sobre una relación romántica actual. Si no corresponde, omite el cuestionario; no se asignará una puntuación.',
 },
 title:{en:'Couples Satisfaction Index — CSI-4',ru:'Удовлетворённость отношениями — CSI-4 · EN',es:'Satisfacción en la pareja — CSI-4 · EN'},
 description:{
  en:'Four author questions about your current romantic relationship. Sum 0–21. Skip the questionnaire if a current relationship does not apply; missing answers are not a zero score.',
  ru:'Четыре авторских вопроса о текущих романтических отношениях. Сумма 0–21. Если сейчас нет подходящих отношений, пропустите опросник; отсутствие ответов не равно нулевому баллу.',
  es:'Cuatro preguntas sobre la relación romántica actual. Suma 0–21. Omite el cuestionario si no corresponde; la ausencia de respuestas no equivale a cero.',
 },
}])
export const NATIVE_CSI_FOUR_INTERPRETATION_ROWS=deepFreeze([
 ['csi-4','relationship',
  'Consider which parts of your current relationship feel satisfying and which needs you would like to discuss safely.',
  'Подумайте, что радует в текущих отношениях и какие потребности вам хотелось бы обсудить в безопасной обстановке.'],
])
export const NATIVE_CSI_FOUR_DIMENSION_ROWS=deepFreeze([
 ['csi-4','relationships.csi4.total','relationships',
  'Current relationship satisfaction','Удовлетворённость текущими отношениями',
  'Use the score as a starting point for reflecting on your needs, not as an instruction to stay in or leave a relationship.',
  'Используйте балл как повод подумать о своих потребностях, а не как указание сохранять или прекращать отношения.'],
])
