// Exact-source Russian screener candidates: review-only; NOT imported by the live registry.
// Run: node scripts/check-library-ru-screeners-review.mjs
// No DB connection, no SQL write, no automatic approval, no new runtime admission.
// Preserve source rights, independent review, actual numeric scorer and all protected release gates.
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {canonicalJSON,deepFreeze} from '../lib/assessments/contracts.js'
import {getDefinitionById} from '../lib/assessments/definitions.js'

export const REVIEW_CANDIDATES=deepFreeze([
  {
    "id": "25605e3a-379c-8de6-ac9d-73859374675b",
    "key": "gad-2",
    "title": "GAD-2 · Краткая оценка тревожных симптомов",
    "source": {
      "url": "https://www.ncbi.nlm.nih.gov/books/NBK92248/",
      "title": "Generalized Anxiety Disorder Scale — 2 item (GAD-2)",
      "permission": "no-permission-required-to-reproduce-translate-display-distribute",
      "retrievedAt": "2026-10-06",
      "translationSourceDefinitionId": "6f9c0e14-46f0-5ac9-9b36-a8ad2a7c6675",
      "translationSourceContentHash": "sha256:ee059226263689325c949adefcda6e3b7c6f4779218a246c9154e8173e7be878",
      "translationStatus": "hh-forward-candidate-unvalidated",
      "languageNote": "Редакционный русский перевод Holistic House; не является подтверждённой валидированной адаптацией. Требует независимой проверки и допуска.",
      "translationBasis": "PHQ family permits reproduction, translation and distribution. Existing HH Russian PHQ-9/GAD-7 consulted; revised forward draft preserves interest OR pleasure and exact two-week frequency. Not claimed to be the official Pfizer Russian form or independently validated.",
      "translationPermissionEvidenceUrl": "https://multiculturalmentalhealth.ca/clinical-tools/screening-for-common-mental-disorders/",
      "translationSourceReviewDate": "2026-12-10",
      "translationPermissionManualUrl": "https://manual.jointcommission.org/pub/BHCInstruments/RomInstr00054/instructions_PHQ.pdf"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.gad2.total",
          "max": 6,
          "min": 0,
          "items": [
            "gad2.01",
            "gad2.02"
          ],
          "method": "sum",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Anxiety screening signal"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "gad2.01",
        "text": "Чувство нервозности, тревоги или напряжения",
        "required": true
      },
      {
        "id": "gad2.02",
        "text": "Невозможность остановить или контролировать беспокойство",
        "required": true
      }
    ],
    "timeframe": "past-2-weeks",
    "scoringKey": "configured",
    "answerScale": {
      "max": 3,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Ни разу",
      "Несколько дней",
      "Более половины дней",
      "Почти каждый день"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-screeners-20261210-v1-unvalidated",
    "suggestedRepeatDays": 14,
    "contentHash": "sha256:6f5bb2843515d4ac29323a17235a64cbeca18d1c4573994e564cf2e2a62aee76"
  },
  {
    "id": "3ca83180-8a1e-8322-bcde-15f38262be9c",
    "key": "k10",
    "title": "Психологический дистресс (K10)",
    "source": {
      "url": "https://rckessler.scholars.harvard.edu/k10-and-k6-scales",
      "title": "Kessler Psychological Distress Scale — 10 (K10)",
      "citation": "Kessler RC et al. Screening for serious mental illness in the general population. Arch Gen Psychiatry. 2003;60(2):184–189.",
      "copyright": "Copyright © Ronald C. Kessler, PhD. All rights reserved.",
      "permission": "free-no-formal-permission-citation-and-copyright-required",
      "retrievedAt": "2026-10-06",
      "translationSourceDefinitionId": "0fe8f9b7-a114-5808-96b8-922f36ac69d3",
      "translationSourceContentHash": "sha256:ef3c5d328e0b3abca3d0a78cd23b4d5a5bfe02605fa99b3a75bcd721108121d5",
      "translationStatus": "hh-forward-candidate-unvalidated",
      "languageNote": "Редакционный русский перевод Holistic House; не является подтверждённой валидированной адаптацией. Требует независимой проверки и допуска.",
      "translationBasis": "Author states unrestricted use with citation/copyright; Russian NSW form exists with a four-week timeframe. Current exact EN source uses 30 days and 0-based scores. Forward draft is a separate candidate; compare authorized Russian form, review translation permission for this adaptation, preserve 30 days and exact 0–4 scoring. Not the NSW form and not claimed validated.",
      "translationPermissionEvidenceUrl": "https://rckessler.scholars.harvard.edu/k10-and-k6-scales",
      "translationSourceReviewDate": "2026-12-10",
      "translationComparisonUrl": "https://www.healthtranslations.vic.gov.au/resources/kessler-10-k10-assessment-form"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.k10.total",
          "max": 40,
          "min": 0,
          "items": [
            "k10.01",
            "k10.02",
            "k10.03",
            "k10.04",
            "k10.05",
            "k10.06",
            "k10.07",
            "k10.08",
            "k10.09",
            "k10.10"
          ],
          "method": "sum",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Non-specific psychological distress"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "k10.01",
        "text": "За последние 30 дней как часто вы чувствовали усталость без веской причины?",
        "required": true
      },
      {
        "id": "k10.02",
        "text": "За последние 30 дней как часто вы нервничали?",
        "required": true
      },
      {
        "id": "k10.03",
        "text": "За последние 30 дней как часто вы нервничали настолько, что ничто не могло вас успокоить?",
        "required": true
      },
      {
        "id": "k10.04",
        "text": "За последние 30 дней как часто вы чувствовали безнадёжность?",
        "required": true
      },
      {
        "id": "k10.05",
        "text": "За последние 30 дней как часто вы чувствовали беспокойство или неусидчивость?",
        "required": true
      },
      {
        "id": "k10.06",
        "text": "За последние 30 дней как часто вы испытывали такое беспокойство, что не могли усидеть на месте?",
        "required": true
      },
      {
        "id": "k10.07",
        "text": "За последние 30 дней как часто вы чувствовали подавленность?",
        "required": true
      },
      {
        "id": "k10.08",
        "text": "За последние 30 дней как часто вы чувствовали такую подавленность, что ничто не могло поднять вам настроение?",
        "required": true
      },
      {
        "id": "k10.09",
        "text": "За последние 30 дней как часто вам казалось, что всё требует усилий?",
        "required": true
      },
      {
        "id": "k10.10",
        "text": "За последние 30 дней как часто вы чувствовали собственную никчёмность?",
        "required": true
      }
    ],
    "timeframe": "past-30-days",
    "scoringKey": "configured",
    "answerScale": {
      "max": 4,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Ни разу",
      "Небольшую часть времени",
      "Некоторую часть времени",
      "Большую часть времени",
      "Всё время"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-screeners-20261210-v1-unvalidated",
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:87e1af309950e0ea103db1bb07ddd10694ad956f03ea50fd7cbdc84b7abd2321"
  },
  {
    "id": "681c046c-76b9-81c2-a792-ee66b14bafdb",
    "key": "k6",
    "title": "Психологический дистресс (K6)",
    "source": {
      "url": "https://rckessler.scholars.harvard.edu/k10-and-k6-scales",
      "title": "Kessler Psychological Distress Scale (K6)",
      "citation": "Kessler RC et al. Screening for serious mental illness in the general population. Arch Gen Psychiatry. 2003;60(2):184–189.",
      "copyright": "Copyright © Ronald C. Kessler, PhD. All rights reserved.",
      "permission": "free-with-citation-and-copyright",
      "retrievedAt": "2026-10-05",
      "translationSourceDefinitionId": "531f52bf-39df-4149-a0e1-03b89f90aa85",
      "translationSourceContentHash": "sha256:1cdfc9c4f7b67fa0218062a1393b51aa89154f1ef50e3bd02b44336379445f46",
      "translationStatus": "hh-forward-candidate-unvalidated",
      "languageNote": "Редакционный русский перевод Holistic House; не является подтверждённой валидированной адаптацией. Требует независимой проверки и допуска.",
      "translationBasis": "Author states unrestricted use with citation/copyright; Russian NSW form exists with a four-week timeframe. Current exact EN source uses 30 days and 0-based scores. Forward draft is a separate candidate; compare authorized Russian form, review translation permission for this adaptation, preserve 30 days and exact 0–4 scoring. Not the NSW form and not claimed validated.",
      "translationPermissionEvidenceUrl": "https://rckessler.scholars.harvard.edu/k10-and-k6-scales",
      "translationSourceReviewDate": "2026-12-10",
      "translationComparisonUrl": "https://www.healthtranslations.vic.gov.au/resources/kessler-10-k10-assessment-form"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.k6.total",
          "max": 24,
          "min": 0,
          "items": [
            "k6.01",
            "k6.02",
            "k6.03",
            "k6.04",
            "k6.05",
            "k6.06"
          ],
          "method": "sum",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Non-specific psychological distress"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "k6.01",
        "text": "За последние 30 дней как часто вы нервничали?",
        "required": true
      },
      {
        "id": "k6.02",
        "text": "За последние 30 дней как часто вы чувствовали безнадёжность?",
        "required": true
      },
      {
        "id": "k6.03",
        "text": "За последние 30 дней как часто вы чувствовали беспокойство или неусидчивость?",
        "required": true
      },
      {
        "id": "k6.04",
        "text": "За последние 30 дней как часто вы чувствовали такую подавленность, что ничто не могло поднять вам настроение?",
        "required": true
      },
      {
        "id": "k6.05",
        "text": "За последние 30 дней как часто вам казалось, что всё требует усилий?",
        "required": true
      },
      {
        "id": "k6.06",
        "text": "За последние 30 дней как часто вы чувствовали собственную никчёмность?",
        "required": true
      }
    ],
    "timeframe": "past-30-days",
    "scoringKey": "configured",
    "answerScale": {
      "max": 4,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Ни разу",
      "Небольшую часть времени",
      "Некоторую часть времени",
      "Большую часть времени",
      "Всё время"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-screeners-20261210-v1-unvalidated",
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:c0eba9921e883b91ede1c3c8fb154826039436ab7f7ad901cdbad604520cc705"
  },
  {
    "id": "29fe07db-e1d9-8219-b87a-398c7c95aaab",
    "key": "phq-2",
    "title": "PHQ-2 · Краткая оценка депрессивных симптомов",
    "source": {
      "url": "https://www.nih.gov/node/19936",
      "title": "Patient Health Questionnaire-2 (PHQ-2)",
      "permission": "no-permission-required-to-reproduce-translate-display-distribute",
      "retrievedAt": "2026-10-06",
      "translationSourceDefinitionId": "3718f80f-470c-5924-88ca-9a973d1d2cbb",
      "translationSourceContentHash": "sha256:2cd80bebd2ac1ca94bd435453ce8e21013961e49e9d8998261c37c57030c32a4",
      "translationStatus": "hh-forward-candidate-unvalidated",
      "languageNote": "Редакционный русский перевод Holistic House; не является подтверждённой валидированной адаптацией. Требует независимой проверки и допуска.",
      "translationBasis": "PHQ family permits reproduction, translation and distribution. Existing HH Russian PHQ-9/GAD-7 consulted; revised forward draft preserves interest OR pleasure and exact two-week frequency. Not claimed to be the official Pfizer Russian form or independently validated.",
      "translationPermissionEvidenceUrl": "https://multiculturalmentalhealth.ca/clinical-tools/screening-for-common-mental-disorders/",
      "translationSourceReviewDate": "2026-12-10",
      "translationPermissionManualUrl": "https://manual.jointcommission.org/pub/BHCInstruments/RomInstr00054/instructions_PHQ.pdf"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.phq2.total",
          "max": 6,
          "min": 0,
          "items": [
            "phq2.01",
            "phq2.02"
          ],
          "method": "sum",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Depression screening signal"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "phq2.01",
        "text": "Снижение интереса к занятиям или удовольствия от них",
        "required": true
      },
      {
        "id": "phq2.02",
        "text": "Подавленное настроение, уныние или чувство безнадёжности",
        "required": true
      }
    ],
    "timeframe": "past-2-weeks",
    "scoringKey": "configured",
    "answerScale": {
      "max": 3,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Ни разу",
      "Несколько дней",
      "Более половины дней",
      "Почти каждый день"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-screeners-20261210-v1-unvalidated",
    "suggestedRepeatDays": 14,
    "contentHash": "sha256:ce0a04d687e6daf5a0a6d0ff3a3f7e9d9748738a394d6e9fd4b6a60c14eb9475"
  },
  {
    "id": "3f2fda9b-86cd-85ed-9ec2-07d7ec8277c1",
    "key": "phq-4",
    "title": "PHQ-4 · Краткая оценка настроения и тревоги",
    "source": {
      "url": "https://www.nih.gov/node/21506",
      "title": "Patient Health Questionnaire 4 (PHQ-4)",
      "permission": "copyright-no",
      "retrievedAt": "2026-10-05",
      "translationSourceDefinitionId": "2c1c78ad-b4f1-4d15-8b18-37e3f2f55a41",
      "translationSourceContentHash": "sha256:a18df8048a4b70fd34ab27e8344efea51e538deab3f1f37219171e34d31d4bcf",
      "translationStatus": "hh-forward-candidate-unvalidated",
      "languageNote": "Редакционный русский перевод Holistic House; не является подтверждённой валидированной адаптацией. Требует независимой проверки и допуска.",
      "translationBasis": "PHQ family permits reproduction, translation and distribution. Existing HH Russian PHQ-9/GAD-7 consulted; revised forward draft preserves interest OR pleasure and exact two-week frequency. Not claimed to be the official Pfizer Russian form or independently validated.",
      "translationPermissionEvidenceUrl": "https://multiculturalmentalhealth.ca/clinical-tools/screening-for-common-mental-disorders/",
      "translationSourceReviewDate": "2026-12-10",
      "translationPermissionManualUrl": "https://manual.jointcommission.org/pub/BHCInstruments/RomInstr00054/instructions_PHQ.pdf"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.phq4.total",
          "max": 12,
          "min": 0,
          "items": [
            "phq4.01",
            "phq4.02",
            "phq4.03",
            "phq4.04"
          ],
          "method": "sum",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Mood and anxiety symptoms"
        },
        {
          "key": "symptoms.phq4.depression",
          "max": 6,
          "min": 0,
          "items": [
            "phq4.01",
            "phq4.02"
          ],
          "method": "sum",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Depression screening signal"
        },
        {
          "key": "symptoms.phq4.anxiety",
          "max": 6,
          "min": 0,
          "items": [
            "phq4.03",
            "phq4.04"
          ],
          "method": "sum",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Anxiety screening signal"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "phq4.01",
        "text": "Снижение интереса к занятиям или удовольствия от них",
        "required": true
      },
      {
        "id": "phq4.02",
        "text": "Подавленное настроение, уныние или чувство безнадёжности",
        "required": true
      },
      {
        "id": "phq4.03",
        "text": "Чувство нервозности, тревоги или напряжения",
        "required": true
      },
      {
        "id": "phq4.04",
        "text": "Невозможность остановить или контролировать беспокойство",
        "required": true
      }
    ],
    "timeframe": "past-2-weeks",
    "scoringKey": "configured",
    "answerScale": {
      "max": 3,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Ни разу",
      "Несколько дней",
      "Более половины дней",
      "Почти каждый день"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-screeners-20261210-v1-unvalidated",
    "suggestedRepeatDays": 14,
    "contentHash": "sha256:c20e16f27b0e97e4533bc32ab74da510e30ad35174789855c22f69cf5f163d35"
  },
  {
    "id": "a7bb9978-153e-8a27-8541-faef7e056f05",
    "key": "phq-8",
    "title": "PHQ-8 · Депрессивные симптомы",
    "source": {
      "url": "https://pubmed.ncbi.nlm.nih.gov/18752852/",
      "title": "Patient Health Questionnaire-8 (PHQ-8)",
      "citation": "Kroenke K et al. The PHQ-8 as a measure of current depression in the general population. J Affect Disord. 2009;114:163–173.",
      "permission": "phq-family-no-copyright-restriction-pfizer-2010",
      "reviewedAt": "2026-10-08",
      "interpretation": "Self-reported symptoms; not a diagnosis. Interpretation requires context.",
      "translationSourceDefinitionId": "d0e6183c-0dbd-50ba-a2a6-81fe3887a677",
      "translationSourceContentHash": "sha256:0abed0977cfc5fa7ef2a2ae2064a0147c4ccf66b9b8ae5ba7f5d590f8a553f8f",
      "translationStatus": "hh-forward-candidate-unvalidated",
      "languageNote": "Редакционный русский перевод Holistic House; не является подтверждённой валидированной адаптацией. Требует независимой проверки и допуска.",
      "translationBasis": "PHQ family permits reproduction, translation and distribution. Existing HH Russian PHQ-9/GAD-7 consulted; revised forward draft preserves interest OR pleasure and exact two-week frequency. Not claimed to be the official Pfizer Russian form or independently validated.",
      "translationPermissionEvidenceUrl": "https://multiculturalmentalhealth.ca/clinical-tools/screening-for-common-mental-disorders/",
      "translationSourceReviewDate": "2026-12-10",
      "translationPermissionManualUrl": "https://manual.jointcommission.org/pub/BHCInstruments/RomInstr00054/instructions_PHQ.pdf"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.phq_8.total",
          "max": 24,
          "min": 0,
          "items": [
            "phq8.01",
            "phq8.02",
            "phq8.03",
            "phq8.04",
            "phq8.05",
            "phq8.06",
            "phq8.07",
            "phq8.08"
          ],
          "method": "sum",
          "direction": "lower-reported-difficulty",
          "dimensionClass": "symptoms",
          "sourceConstruct": "Patient Health Questionnaire-8 (PHQ-8)"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "phq8.01",
        "text": "Снижение интереса к занятиям или удовольствия от них",
        "required": true
      },
      {
        "id": "phq8.02",
        "text": "Подавленное настроение, уныние или чувство безнадёжности",
        "required": true
      },
      {
        "id": "phq8.03",
        "text": "Трудности с засыпанием или поддержанием сна либо чрезмерная сонливость",
        "required": true
      },
      {
        "id": "phq8.04",
        "text": "Чувство усталости или нехватки энергии",
        "required": true
      },
      {
        "id": "phq8.05",
        "text": "Плохой аппетит или переедание",
        "required": true
      },
      {
        "id": "phq8.06",
        "text": "Негативное отношение к себе: ощущение себя неудачником (неудачницей) либо чувство, что вы подвели себя или свою семью",
        "required": true
      },
      {
        "id": "phq8.07",
        "text": "Трудности с сосредоточением, например при чтении газеты или просмотре телевизора",
        "required": true
      },
      {
        "id": "phq8.08",
        "text": "Движения или речь настолько медленные, что окружающие могли это заметить; либо, наоборот, такая суетливость или неусидчивость, что вы двигались гораздо больше обычного",
        "required": true
      }
    ],
    "timeframe": "past-2-weeks",
    "scoringKey": "configured",
    "answerScale": {
      "max": 3,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Ни разу",
      "Несколько дней",
      "Более половины дней",
      "Почти каждый день"
    ],
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-screeners-20261210-v1-unvalidated",
    "suggestedRepeatDays": 14,
    "contentHash": "sha256:11b85c6dd70545978094576d853adb39f5bab411c456bba738c61c6190c4504b"
  }
])
const digest = d => {const {contentHash,...payload}=d; return 'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex')}
const withoutText = q => {const {text,...rest}=q;return rest}
const scoreVector = (d,answers) => d.scoring.dimensions.map(s=>({
 key:s.key,value:s.items.reduce((n,id)=>n+answers[id],0),min:s.min,max:s.max
}))
export function checkReviewCandidates(lookup=getDefinitionById,candidates=REVIEW_CANDIDATES){
 assert.equal(candidates.length,6)
 assert.equal(new Set(candidates.map(d=>d.id)).size,6)
 assert.equal(new Set(candidates.map(d=>d.key)).size,6)
 let cases=0
 for(const ru of candidates){
  const en=lookup(ru.source.translationSourceDefinitionId)
  assert.equal(en.instrumentLocale,'en')
  assert.equal(ru.instrumentLocale,'ru')
  assert.notEqual(en.id,ru.id)
  assert.equal(ru.source.translationSourceContentHash,en.contentHash)
  assert.equal(digest(en),en.contentHash)
  assert.equal(digest(ru),ru.contentHash)
  for(const k of ['key','version','scoring','answerScale','timeframe','scoringKey','scoringVersion','resultVersion','suggestedRepeatDays','optionalContext'])
   assert.deepEqual(ru[k],en[k],ru.key+': '+k)
  assert.equal(en.scoringKey,'configured')
  assert.equal(en.scoringVersion,'v1')
  assert.ok(en.scoring.dimensions.every(s=>s.method==='sum'&&!s.reverseItems?.length))
  assert.equal(ru.questions.length,en.questions.length)
  assert.deepEqual(ru.questions.map(withoutText),en.questions.map(withoutText))
  assert.ok(ru.questions.every(q=>/[А-Яа-яЁё]/.test(q.text)))
  assert.equal(ru.responseAnchors.length,en.responseAnchors.length)
  assert.ok(ru.responseAnchors.every(t=>/[А-Яа-яЁё]/.test(t)))
  assert.equal(ru.source.translationStatus,'hh-forward-candidate-unvalidated')
  const lo=en.answerScale.min,hi=en.answerScale.max,ids=en.questions.map(q=>q.id)
  const vectors=[ids.map(()=>lo),ids.map(()=>hi),ids.map((_,i)=>i%2?hi:lo)]
  for(let i=0;i<ids.length;i++)for(let v=lo;v<=hi;v++){const a=ids.map(()=>lo);a[i]=v;vectors.push(a)}
  for(const vector of vectors){
   const answers=Object.fromEntries(ids.map((id,i)=>[id,vector[i]]))
   assert.deepEqual(scoreVector(en,answers),scoreVector(ru,answers))
   cases++
  }
 }
 return {status:'REVIEW_ONLY_NOT_APPROVED_NOT_REGISTERED',definitions:candidates.length,questions:candidates.reduce((n,d)=>n+d.questions.length,0),scoreVectors:cases}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) console.log(JSON.stringify(checkReviewCandidates(),null,2))
