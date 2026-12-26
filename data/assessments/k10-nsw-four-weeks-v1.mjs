import {deepFreeze} from '../../lib/assessments/contracts.js'

// Only page 1, questions 1–10, of the official NSW Health forms SMR060.934 / SMR060.983.
// Do not merge records with legacy k10@v1 (30 days, 0–40) or across languages.
export const K10_NSW_DEFINITIONS=deepFreeze([
  {
    "id": "ae8abf19-45ab-4566-a203-29ae76a5a81c",
    "key": "k10-nsw-4w",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "nsw-official-en-smr060934-v1",
    "timeframe": "past-4-weeks",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Psychological Distress — K10 (NSW, 4 weeks)",
    "source": {
      "title": "NSW Health — SR1 Self Report Measures for Adults and Older People (K10 + LM, page 1)",
      "url": "https://www.nsw.gov.au/sites/default/files/noindex/resources/ENGLISH.pdf",
      "scoringUrl": "https://aci.health.nsw.gov.au/__data/assets/pdf_file/0015/212901/Kessler_10_and_scoring.pdf",
      "permissionUrl": "https://rckessler.scholars.harvard.edu/k10-and-k6-scales",
      "permission": "Free use with attribution and preservation of copyright; exact official NSW Health form, page 1. K10 items 1–10 only.",
      "sourceEdition": "SMR060.934",
      "pdfSha256": "sha256:6f1adf9d9b993460491c5af2b7e3cf7bc51d6a961a8f4fb46932077100c42c58",
      "copyright": "Copyright © Ronald C. Kessler, PhD. All rights reserved.",
      "citation": "Kessler RC et al. Screening for serious mental illness in the general population. Arch Gen Psychiatry. 2003;60(2):184–189. Form edition: NSW Health.",
      "languageNote": "Official NSW Health English form. Do not combine results across languages or recall periods.",
      "translationStatus": "official-nsw-english-form",
      "nonDiagnostic": true,
      "missingResponsePolicy": "Digital edition: all ten items are required; do not compute a result for incomplete responses.",
      "notes": "Original NSW strings and locale-specific anchors, with print line wrapping normalized. Excludes LM 11–14 and administrative fields."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "None of the time",
      "A little of the time",
      "Some of the time",
      "Most of the time",
      "All of the time"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.k10_nsw_4w.total",
          "method": "sum",
          "items": [
            "k10nsw.01",
            "k10nsw.02",
            "k10nsw.03",
            "k10nsw.04",
            "k10nsw.05",
            "k10nsw.06",
            "k10nsw.07",
            "k10nsw.08",
            "k10nsw.09",
            "k10nsw.10"
          ],
          "min": 10,
          "max": 50,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Self-reported non-specific psychological distress, NSW four-week form",
          "direction": "lower-reported-nonspecific-psychological-distress"
        }
      ]
    },
    "questions": [
      {
        "id": "k10nsw.01",
        "text": "In the last four weeks, about how often did you feel tired out for no good reason?",
        "required": true
      },
      {
        "id": "k10nsw.02",
        "text": "In the last four weeks, about how often did you feel nervous?",
        "required": true
      },
      {
        "id": "k10nsw.03",
        "text": "In the last four weeks, about how often did you feel so nervous that nothing could calm you down?",
        "required": true
      },
      {
        "id": "k10nsw.04",
        "text": "In the last four weeks, about how often did you feel hopeless?",
        "required": true
      },
      {
        "id": "k10nsw.05",
        "text": "In the last four weeks, about how often did you feel restless or fidgety?",
        "required": true
      },
      {
        "id": "k10nsw.06",
        "text": "In the last four weeks, about how often did you feel so restless you could not sit still?",
        "required": true
      },
      {
        "id": "k10nsw.07",
        "text": "In the last four weeks, about how often did you feel depressed?",
        "required": true
      },
      {
        "id": "k10nsw.08",
        "text": "In the last four weeks, about how often did you feel that everything was an effort?",
        "required": true
      },
      {
        "id": "k10nsw.09",
        "text": "In the last four weeks, about how often did you feel so sad that nothing could cheer you up?",
        "required": true
      },
      {
        "id": "k10nsw.10",
        "text": "In the last four weeks, about how often did you feel worthless?",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": 28,
    "instructions": "The following ten questions ask about how you have been feeling in the last four weeks. For each question, mark the circle under the option that best describes the amount of time you felt that way.",
    "contentHash": "sha256:22f19b7a96a0044843ac9fd359443030fa29740cffc4ff1e1ff01899de12ecbb"
  },
  {
    "id": "0261f3ea-05f9-44b7-a21e-6b3fd353d84e",
    "key": "k10-nsw-4w",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "nsw-official-ru-smr060983-v1",
    "timeframe": "past-4-weeks",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Психологический дистресс — K10 (NSW, 4 недели)",
    "source": {
      "title": "NSW Health — SR1 Self Report Measures for Adults and Older People (K10 + LM, page 1)",
      "url": "https://www.nsw.gov.au/sites/default/files/noindex/resources/RUSSIAN.pdf",
      "scoringUrl": "https://aci.health.nsw.gov.au/__data/assets/pdf_file/0015/212901/Kessler_10_and_scoring.pdf",
      "permissionUrl": "https://rckessler.scholars.harvard.edu/k10-and-k6-scales",
      "permission": "Free use with attribution and preservation of copyright; exact official NSW Health form, page 1. K10 items 1–10 only.",
      "sourceEdition": "SMR060.983",
      "pdfSha256": "sha256:085c264ebd96343f3a6a2c7e2a29b3cfca61618914be6e7a013c72ff4a0b8fee",
      "copyright": "Copyright © Ronald C. Kessler, PhD. All rights reserved.",
      "citation": "Kessler RC et al. Screening for serious mental illness in the general population. Arch Gen Psychiatry. 2003;60(2):184–189. Form edition: NSW Health.",
      "languageNote": "Официальный русский бланк NSW Health; не перевод Holistic House. Сопоставимость с другими языками и редакциями в нашей аудитории не подтверждена.",
      "translationStatus": "official-nsw-russian-form-validation-not-established-for-product-population",
      "nonDiagnostic": true,
      "missingResponsePolicy": "Digital edition: all ten items are required; do not compute a result for incomplete responses.",
      "notes": "Original NSW strings and locale-specific anchors, with print line wrapping normalized. Excludes LM 11–14 and administrative fields."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Никогда",
      "Редко",
      "Иногда",
      "Часто",
      "Всегда"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.k10_nsw_4w.total",
          "method": "sum",
          "items": [
            "k10nsw.01",
            "k10nsw.02",
            "k10nsw.03",
            "k10nsw.04",
            "k10nsw.05",
            "k10nsw.06",
            "k10nsw.07",
            "k10nsw.08",
            "k10nsw.09",
            "k10nsw.10"
          ],
          "min": 10,
          "max": 50,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Self-reported non-specific psychological distress, NSW four-week form",
          "direction": "lower-reported-nonspecific-psychological-distress"
        }
      ]
    },
    "questions": [
      {
        "id": "k10nsw.01",
        "text": "За последние 4 недели как часто вы чувствовали усталость без причины?",
        "required": true
      },
      {
        "id": "k10nsw.02",
        "text": "За последние 4 недели как часто Вы нервничали?",
        "required": true
      },
      {
        "id": "k10nsw.03",
        "text": "За последние 4 недели как часто вы нервничали так сильно, что ничто не могло вас успокоить?",
        "required": true
      },
      {
        "id": "k10nsw.04",
        "text": "За последние 4 недели как часто Вы ощущали свою безнадежность?",
        "required": true
      },
      {
        "id": "k10nsw.05",
        "text": "За последние 4 недели как часто вы были беспокойны или суетливы?",
        "required": true
      },
      {
        "id": "k10nsw.06",
        "text": "За последние 4 недели как часто Вы были настолько беспокойны, что не могли усидеть на месте?",
        "required": true
      },
      {
        "id": "k10nsw.07",
        "text": "За последние 4 недели как часто вы ощущали, что у вас депрессия?",
        "required": true
      },
      {
        "id": "k10nsw.08",
        "text": "За последние 4 недели как часто вы чувствовали, что все требует усилий?",
        "required": true
      },
      {
        "id": "k10nsw.09",
        "text": "За последние 4 недели как часто Вы чувствовали себя так грустно, что ничто не могло Вас развеселить?",
        "required": true
      },
      {
        "id": "k10nsw.10",
        "text": "За последние 4 недели как часто вы ощущали, что вы никчемны?",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": 28,
    "instructions": "Целью следующих 10 вопросов является выяснение вашего самочувствия за последние 4 недели. Отметьте кружком вариант ответа, который лучше всего соответствует вашему самочувствию за последние 4 недели.",
    "contentHash": "sha256:6a8609882fd6a19e8a84c9e7f839e949ca369f0e6f5cb1e7c51169d9ee4b0429"
  }
])
export const K10_NSW_PINS=deepFreeze(Object.fromEntries(K10_NSW_DEFINITIONS.map(d=>[d.instrumentLocale,
  {id:d.id,version:d.version,locale:d.instrumentLocale,contentHash:d.contentHash}
])))
export const K10_NSW_KEYS=deepFreeze(['k10-nsw-4w'])
export const K10_NSW_CATALOG=deepFreeze([{
  key:'k10-nsw-4w',version:'v1',instrumentLocale:'dynamic',axis:'symptoms',resultAxes:['symptoms'],
  topics:['stress','mood','function'],moodAffinities:[],categoryAffinities:['emotions','other'],
  questionCount:10,durationMinutes:3,testStyle:'professional',testLength:'medium',suggestedRepeatDays:28,cooldownDays:14,
  startable:true,access:'account',rightsStatus:'cleared',registrationRequired:true,publishedDefinitionByLocale:K10_NSW_PINS,
  guestEligible:false,starterEligible:false,free:true,explicitOptIn:true,analysisAxes:[],
  title:{en:K10_NSW_DEFINITIONS[0].title,ru:K10_NSW_DEFINITIONS[1].title,es:'K10 de NSW (4 semanas) · EN/RU'},
  description:{en:'Official NSW Health form, 10–50. Answers describe the last four weeks. Not a diagnosis.',
    ru:'Официальный русский бланк NSW Health: сумма 10–50 за последние четыре недели. Не диагноз.',
    es:'Formulario oficial de NSW Health. El cuestionario está disponible en inglés y ruso.'},
}])
export const K10_NSW_INTERPRETATION_ROWS=deepFreeze([['k10-nsw-4w','anxiety',
  'Look at which situations coincided with more or less distress over these four weeks. Discuss persistent difficulties with a qualified healthcare professional, regardless of the score.',
  'Отметьте, в каких ситуациях за четыре недели было тяжелее или легче. Если трудности сохраняются, обсудите их со специалистом независимо от балла.']])
export const K10_NSW_DIMENSION_ROWS=deepFreeze([['k10-nsw-4w','symptoms.k10_nsw_4w.total','anxiety',
  'Self-reported distress over four weeks','Психологический дистресс за четыре недели',
  'A higher sum indicates more frequently reported experiences of distress during these four weeks. Compare only repeated results from the same version and language.',
  'Большая сумма отражает более частые переживания дистресса за четыре недели. Сравнивайте только повторные результаты одной версии на одном языке.']])
