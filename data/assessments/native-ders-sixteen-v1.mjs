// Separate immutable published English and editorial Russian editions; exact DB admission is required.
import { deepFreeze } from '../../lib/assessments/contracts.js'

export const NATIVE_DERS_SIXTEEN_DEFINITIONS = deepFreeze([
  {
    "id": "a56ffad9-707f-5c70-955e-928be7059b1d",
    "key": "ders-16",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "published-table-en-visted2023-v1",
    "timeframe": "usual-frequency-no-fixed-period",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Difficulties in Emotion Regulation Scale — DERS-16",
    "source": {
      "title": "DERS-16: Bjureberg et al. (2016); English item text and item-to-factor map reproduced in Visted et al. (2023), Table 2, under CC BY 4.0",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4882111/",
      "questionnaireUrl": "https://link.springer.com/content/pdf/10.1007/s10433-023-00775-w.pdf#page=5",
      "scoringUrl": "https://link.springer.com/content/pdf/10.1007/s10433-023-00775-w.pdf#page=5",
      "permissionUrl": "https://link.springer.com/article/10.1007/s10433-023-00775-w#rightslink",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "sourceFileHash": "sha256:10c82fbf608e2d64413ca8704431ae234ca97a4c533fa1c5d39e705daae9638c",
      "permission": "This implementation reproduces the complete English item table in Visted et al. (2023), Table 2 (PDF p5). The article CC BY 4.0 statement (PDF p8) explicitly includes third-party material unless excluded in a credit line. Table 2 carries no separate exclusion. Adaptation and reproduction are permitted with attribution, licence link and an indication of changes.",
      "rightsDecision": "eligible-under-cc-by-4.0-for-this-published-item-table",
      "rightsScope": "CC BY 4.0 does not impose a noncommercial-only condition. This decision covers the attributed published Table 2 item text and the editorial translation from it, not the wholesale reproduction of a separate proprietary manual or an unpublished official Russian translation.",
      "additionalRightsEvidence": [
        {
          "url": "https://www.nctsn.org/measures/difficulties-emotion-regulation-scale",
          "note": "The original 36-item DERS is listed as free and not copyrighted. This is corroborating evidence for the source item family, not a direct DERS-16 edition licence."
        },
        {
          "url": "https://connect.ichom.org/wp-content/uploads/2022/02/36-Personality_Disorders_Reference_Guide_V4.0_24.01.2022.pdf",
          "note": "Official indexed ICHOM 2022 reference guide identifies DERS-16 as Free to use; direct link now redirects to membership. Not the sole rights basis."
        }
      ],
      "citation": "Bjureberg, J., Ljótsson, B., Tull, M. T., et al. (2016). Development and validation of a brief version of the Difficulties in Emotion Regulation Scale: The DERS-16. Journal of Psychopathology and Behavioral Assessment, 38, 284–296. https://doi.org/10.1007/s10862-015-9514-x. Original DERS: Gratz & Roemer (2004). Item table source: Visted, E., Solbakken, O. A., Mæland, S., et al. (2023). Validation of a brief version of the Difficulties in Emotion Regulation Scale (DERS-16) with an older Norwegian population. European Journal of Ageing, 20, 26. https://doi.org/10.1007/s10433-023-00775-w. Licensed under CC BY 4.0.",
      "reviewedAt": "2026-12-14",
      "formVersion": "16-item English wording printed in Visted et al. 2023 Table 2, restored to original item-number order, 1–5 frequency anchors",
      "modifications": "Restored item order 1–16 from factor-grouped Table 2; editorial online instruction; labels expanded with the original frequency percentages. No item content changed.",
      "nonDiagnostic": true,
      "languageNote": "Published English item text. Validation findings in a Norwegian sample do not themselves validate every English administration or population.",
      "translationStatus": "published-en-source-items",
      "missingResponsePolicy": "All 16 integer responses required. No imputation or prorating. Missing is not zero; zero is outside this answer range.",
      "interpretation": "Total 16–80; higher scores describe greater reported difficulties in emotion regulation. Five component sums are descriptive areas, not diagnoses or independently normed tests. No population percentile or clinical cutoff is assigned.",
      "validationLimitations": "The original 2016 study primarily supports the overall total. Five-factor structure and reliability vary across populations. In Visted et al. 2023, Norwegian adults aged 70–95 (n=2525), clarity alpha was 0.66; those group statistics are not local Russian norms. No Awareness subscale is included.",
      "administrationNote": "Assess usual frequency without adding a seven-day, two-week or thirty-day recall period. Domain labels are scoring metadata and are not shown after each question."
    },
    "instructions": "Indicate how often each statement applies to you in general. Choose one response for each statement.",
    "optionalContext": [],
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Almost never (0–10%)",
      "Sometimes (11–35%)",
      "About half the time (36–65%)",
      "Most of the time (66–90%)",
      "Almost always (91–100%)"
    ],
    "questions": [
      {
        "id": "ders16.01",
        "text": "I have difficulty making sense out of my feelings",
        "required": true
      },
      {
        "id": "ders16.02",
        "text": "I am confused about how I feel",
        "required": true
      },
      {
        "id": "ders16.03",
        "text": "When I am upset, I have difficulty getting work done",
        "required": true
      },
      {
        "id": "ders16.04",
        "text": "When I am upset, I become out of control",
        "required": true
      },
      {
        "id": "ders16.05",
        "text": "When I am upset, I believe that I will remain that way for a long time",
        "required": true
      },
      {
        "id": "ders16.06",
        "text": "When I am upset, I believe that I’ll end up feeling very depressed",
        "required": true
      },
      {
        "id": "ders16.07",
        "text": "When I am upset, I have difficulty focusing on other things",
        "required": true
      },
      {
        "id": "ders16.08",
        "text": "When I am upset, I feel out of control",
        "required": true
      },
      {
        "id": "ders16.09",
        "text": "When I am upset, I feel ashamed with myself for feeling that way",
        "required": true
      },
      {
        "id": "ders16.10",
        "text": "When I am upset, I feel like I am weak",
        "required": true
      },
      {
        "id": "ders16.11",
        "text": "When I am upset, I have difficulty controlling my behaviors",
        "required": true
      },
      {
        "id": "ders16.12",
        "text": "When I am upset, I believe that there is nothing I can do to make myself feel better",
        "required": true
      },
      {
        "id": "ders16.13",
        "text": "When I am upset, I become irritated with myself for feeling that way",
        "required": true
      },
      {
        "id": "ders16.14",
        "text": "When I am upset, I start to feel very bad about myself",
        "required": true
      },
      {
        "id": "ders16.15",
        "text": "When I am upset, I have difficulty thinking about anything else",
        "required": true
      },
      {
        "id": "ders16.16",
        "text": "When I am upset, my emotions feel overwhelming",
        "required": true
      }
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "state.ders16.total",
          "method": "sum",
          "items": [
            "ders16.01",
            "ders16.02",
            "ders16.03",
            "ders16.04",
            "ders16.05",
            "ders16.06",
            "ders16.07",
            "ders16.08",
            "ders16.09",
            "ders16.10",
            "ders16.11",
            "ders16.12",
            "ders16.13",
            "ders16.14",
            "ders16.15",
            "ders16.16"
          ],
          "reverseItems": [],
          "min": 16,
          "max": 80,
          "dimensionClass": "state",
          "sourceConstruct": "Overall difficulties in emotion regulation",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "state.ders16.clarity",
          "method": "sum",
          "items": [
            "ders16.01",
            "ders16.02"
          ],
          "reverseItems": [],
          "min": 2,
          "max": 10,
          "dimensionClass": "state",
          "sourceConstruct": "Lack of emotional clarity",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "state.ders16.goals",
          "method": "sum",
          "items": [
            "ders16.03",
            "ders16.07",
            "ders16.15"
          ],
          "reverseItems": [],
          "min": 3,
          "max": 15,
          "dimensionClass": "state",
          "sourceConstruct": "Difficulties engaging in goal-directed behavior",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "state.ders16.impulse",
          "method": "sum",
          "items": [
            "ders16.04",
            "ders16.08",
            "ders16.11"
          ],
          "reverseItems": [],
          "min": 3,
          "max": 15,
          "dimensionClass": "state",
          "sourceConstruct": "Impulse control difficulties",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "state.ders16.nonacceptance",
          "method": "sum",
          "items": [
            "ders16.09",
            "ders16.10",
            "ders16.13"
          ],
          "reverseItems": [],
          "min": 3,
          "max": 15,
          "dimensionClass": "state",
          "sourceConstruct": "Nonacceptance of emotional responses",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "state.ders16.strategies",
          "method": "sum",
          "items": [
            "ders16.05",
            "ders16.06",
            "ders16.12",
            "ders16.14",
            "ders16.16"
          ],
          "reverseItems": [],
          "min": 5,
          "max": 25,
          "dimensionClass": "state",
          "sourceConstruct": "Limited access to emotion regulation strategies",
          "direction": "lower-reported-difficulty"
        }
      ]
    },
    "contentHash": "sha256:ffdb7c6d91329d53dc92ffc3980d5d5d404edbac95dc075ed235b9757e829b9f"
  },
  {
    "id": "43888da3-ea33-5bef-bacd-b4ad2ff78d6d",
    "key": "ders-16",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-editorial-20261214-v1-unvalidated",
    "timeframe": "usual-frequency-no-fixed-period",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Шкала трудностей эмоциональной регуляции — DERS-16",
    "source": {
      "title": "DERS-16: Bjureberg et al. (2016); English item text and item-to-factor map reproduced in Visted et al. (2023), Table 2, under CC BY 4.0",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4882111/",
      "questionnaireUrl": "https://link.springer.com/content/pdf/10.1007/s10433-023-00775-w.pdf#page=5",
      "scoringUrl": "https://link.springer.com/content/pdf/10.1007/s10433-023-00775-w.pdf#page=5",
      "permissionUrl": "https://link.springer.com/article/10.1007/s10433-023-00775-w#rightslink",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "sourceFileHash": "sha256:10c82fbf608e2d64413ca8704431ae234ca97a4c533fa1c5d39e705daae9638c",
      "permission": "This implementation reproduces the complete English item table in Visted et al. (2023), Table 2 (PDF p5). The article CC BY 4.0 statement (PDF p8) explicitly includes third-party material unless excluded in a credit line. Table 2 carries no separate exclusion. Adaptation and reproduction are permitted with attribution, licence link and an indication of changes.",
      "rightsDecision": "eligible-under-cc-by-4.0-for-this-published-item-table",
      "rightsScope": "CC BY 4.0 does not impose a noncommercial-only condition. This decision covers the attributed published Table 2 item text and the editorial translation from it, not the wholesale reproduction of a separate proprietary manual or an unpublished official Russian translation.",
      "additionalRightsEvidence": [
        {
          "url": "https://www.nctsn.org/measures/difficulties-emotion-regulation-scale",
          "note": "The original 36-item DERS is listed as free and not copyrighted. This is corroborating evidence for the source item family, not a direct DERS-16 edition licence."
        },
        {
          "url": "https://connect.ichom.org/wp-content/uploads/2022/02/36-Personality_Disorders_Reference_Guide_V4.0_24.01.2022.pdf",
          "note": "Official indexed ICHOM 2022 reference guide identifies DERS-16 as Free to use; direct link now redirects to membership. Not the sole rights basis."
        }
      ],
      "citation": "Bjureberg, J., Ljótsson, B., Tull, M. T., et al. (2016). Development and validation of a brief version of the Difficulties in Emotion Regulation Scale: The DERS-16. Journal of Psychopathology and Behavioral Assessment, 38, 284–296. https://doi.org/10.1007/s10862-015-9514-x. Original DERS: Gratz & Roemer (2004). Item table source: Visted, E., Solbakken, O. A., Mæland, S., et al. (2023). Validation of a brief version of the Difficulties in Emotion Regulation Scale (DERS-16) with an older Norwegian population. European Journal of Ageing, 20, 26. https://doi.org/10.1007/s10433-023-00775-w. Licensed under CC BY 4.0.",
      "reviewedAt": "2026-12-14",
      "formVersion": "16-item English wording printed in Visted et al. 2023 Table 2, restored to original item-number order, 1–5 frequency anchors",
      "modifications": "Пункты таблицы 2 восстановлены в порядке номеров 1–16; подготовлены редакционный русский перевод и инструкция для онлайн-формы. Авторское одобрение перевода не заявляется.",
      "nonDiagnostic": true,
      "languageNote": "Редакционный перевод Holistic House с английского текста таблицы Visted и соавт. (2023). Эта русская форма не проходила психометрическую валидизацию.",
      "translationStatus": "editorial-forward-translation-not-psychometrically-validated",
      "missingResponsePolicy": "All 16 integer responses required. No imputation or prorating. Missing is not zero; zero is outside this answer range.",
      "interpretation": "Total 16–80; higher scores describe greater reported difficulties in emotion regulation. Five component sums are descriptive areas, not diagnoses or independently normed tests. No population percentile or clinical cutoff is assigned.",
      "validationLimitations": "The original 2016 study primarily supports the overall total. Five-factor structure and reliability vary across populations. In Visted et al. 2023, Norwegian adults aged 70–95 (n=2525), clarity alpha was 0.66; those group statistics are not local Russian norms. No Awareness subscale is included.",
      "administrationNote": "Assess usual frequency without adding a seven-day, two-week or thirty-day recall period. Domain labels are scoring metadata and are not shown after each question.",
      "translationSourceDefinitionId": "a56ffad9-707f-5c70-955e-928be7059b1d",
      "translationSourceContentHash": "sha256:ffdb7c6d91329d53dc92ffc3980d5d5d404edbac95dc075ed235b9757e829b9f"
    },
    "instructions": "Укажите, как часто каждое утверждение в целом соответствует вашему опыту. Для каждого утверждения выберите один ответ.",
    "optionalContext": [],
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Почти никогда (0–10%)",
      "Иногда (11–35%)",
      "Примерно в половине случаев (36–65%)",
      "Большую часть времени (66–90%)",
      "Почти всегда (91–100%)"
    ],
    "questions": [
      {
        "id": "ders16.01",
        "text": "Мне трудно разобраться в своих чувствах",
        "required": true
      },
      {
        "id": "ders16.02",
        "text": "Я не понимаю, что именно чувствую",
        "required": true
      },
      {
        "id": "ders16.03",
        "text": "Когда я расстроен(а), мне трудно выполнять работу",
        "required": true
      },
      {
        "id": "ders16.04",
        "text": "Когда я расстроен(а), я теряю контроль над собой",
        "required": true
      },
      {
        "id": "ders16.05",
        "text": "Когда я расстроен(а), мне кажется, что это состояние будет длиться долго",
        "required": true
      },
      {
        "id": "ders16.06",
        "text": "Когда я расстроен(а), мне кажется, что в итоге я буду чувствовать себя очень подавленно",
        "required": true
      },
      {
        "id": "ders16.07",
        "text": "Когда я расстроен(а), мне трудно сосредоточиться на других вещах",
        "required": true
      },
      {
        "id": "ders16.08",
        "text": "Когда я расстроен(а), я чувствую, что не контролирую себя",
        "required": true
      },
      {
        "id": "ders16.09",
        "text": "Когда я расстроен(а), мне стыдно за то, что я так себя чувствую",
        "required": true
      },
      {
        "id": "ders16.10",
        "text": "Когда я расстроен(а), я чувствую себя слабым человеком",
        "required": true
      },
      {
        "id": "ders16.11",
        "text": "Когда я расстроен(а), мне трудно контролировать своё поведение",
        "required": true
      },
      {
        "id": "ders16.12",
        "text": "Когда я расстроен(а), мне кажется, что я ничего не могу сделать, чтобы почувствовать себя лучше",
        "required": true
      },
      {
        "id": "ders16.13",
        "text": "Когда я расстроен(а), я раздражаюсь на себя за то, что так себя чувствую",
        "required": true
      },
      {
        "id": "ders16.14",
        "text": "Когда я расстроен(а), я начинаю очень плохо думать о себе",
        "required": true
      },
      {
        "id": "ders16.15",
        "text": "Когда я расстроен(а), мне трудно думать о чём-либо другом",
        "required": true
      },
      {
        "id": "ders16.16",
        "text": "Когда я расстроен(а), мне кажется, что эмоции захлёстывают меня",
        "required": true
      }
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "state.ders16.total",
          "method": "sum",
          "items": [
            "ders16.01",
            "ders16.02",
            "ders16.03",
            "ders16.04",
            "ders16.05",
            "ders16.06",
            "ders16.07",
            "ders16.08",
            "ders16.09",
            "ders16.10",
            "ders16.11",
            "ders16.12",
            "ders16.13",
            "ders16.14",
            "ders16.15",
            "ders16.16"
          ],
          "reverseItems": [],
          "min": 16,
          "max": 80,
          "dimensionClass": "state",
          "sourceConstruct": "Overall difficulties in emotion regulation",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "state.ders16.clarity",
          "method": "sum",
          "items": [
            "ders16.01",
            "ders16.02"
          ],
          "reverseItems": [],
          "min": 2,
          "max": 10,
          "dimensionClass": "state",
          "sourceConstruct": "Lack of emotional clarity",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "state.ders16.goals",
          "method": "sum",
          "items": [
            "ders16.03",
            "ders16.07",
            "ders16.15"
          ],
          "reverseItems": [],
          "min": 3,
          "max": 15,
          "dimensionClass": "state",
          "sourceConstruct": "Difficulties engaging in goal-directed behavior",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "state.ders16.impulse",
          "method": "sum",
          "items": [
            "ders16.04",
            "ders16.08",
            "ders16.11"
          ],
          "reverseItems": [],
          "min": 3,
          "max": 15,
          "dimensionClass": "state",
          "sourceConstruct": "Impulse control difficulties",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "state.ders16.nonacceptance",
          "method": "sum",
          "items": [
            "ders16.09",
            "ders16.10",
            "ders16.13"
          ],
          "reverseItems": [],
          "min": 3,
          "max": 15,
          "dimensionClass": "state",
          "sourceConstruct": "Nonacceptance of emotional responses",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "state.ders16.strategies",
          "method": "sum",
          "items": [
            "ders16.05",
            "ders16.06",
            "ders16.12",
            "ders16.14",
            "ders16.16"
          ],
          "reverseItems": [],
          "min": 5,
          "max": 25,
          "dimensionClass": "state",
          "sourceConstruct": "Limited access to emotion regulation strategies",
          "direction": "lower-reported-difficulty"
        }
      ]
    },
    "contentHash": "sha256:60a4d6d567f7de66475a86ad26ea49b304511cf70cd64e89eeb80ef4d0efb944"
  }
])
export const NATIVE_DERS_SIXTEEN_CATALOG=deepFreeze([{
 key:'ders-16',version:'v1',instrumentLocale:'en',axis:'state',
 topics:['emotions','stress','self-support'],moodAffinities:[],categoryAffinities:['emotions'],
 questionCount:16,durationMinutes:4,testStyle:'professional',testLength:'medium',
 suggestedRepeatDays:30,cooldownDays:14,startable:true,access:'account',rightsStatus:'cleared',
 registrationRequired:true,guestEligible:false,starterEligible:false,free:true,explicitOptIn:true,analysisAxes:[],
 title:{en:'Emotion regulation difficulties — DERS-16',ru:'Трудности эмоциональной регуляции — DERS-16 · EN',es:'Dificultades de regulación emocional — DERS-16 · EN'},
 description:{
  en:'Sixteen questions about usual difficulties with emotions. Total 16–80 and five descriptive component sums; no diagnostic threshold or fixed recall period.',
  ru:'Шестнадцать вопросов о привычных трудностях с эмоциями. Общая сумма 16–80 и пять описательных компонентов; без диагностического порога и заданного срока воспоминаний.',
  es:'Dieciséis preguntas sobre dificultades habituales con las emociones. Total 16–80 y cinco componentes descriptivos, sin umbral diagnóstico ni periodo fijo.',
 },
}])
export const NATIVE_DERS_SIXTEEN_INTERPRETATION_ROWS=deepFreeze([
 ['ders-16','general',
  'Notice situations in which emotions make daily activities harder and identify one supportive response you could try.',
  'Отметьте ситуации, в которых эмоции затрудняют повседневные дела, и один доступный способ поддержать себя.'],
])
export const NATIVE_DERS_SIXTEEN_DIMENSION_ROWS=deepFreeze([
 ['ders-16','state.ders16.total','emotional_regulation','Overall emotion regulation difficulties','Общие трудности эмоциональной регуляции','Consider the circumstances behind these responses and the support that would be useful.','Подумайте о контексте ответов и поддержке, которая была бы полезна.'],
 ['ders-16','state.ders16.clarity','emotional_regulation','Lack of emotional clarity','Трудности понимания своих эмоций','Try naming a feeling without requiring an immediate explanation or judgment.','Попробуйте назвать чувство, не требуя немедленного объяснения или оценки.'],
 ['ders-16','state.ders16.goals','emotional_regulation','Difficulty continuing tasks when upset','Трудности с делами в расстроенном состоянии','Choose a smaller manageable task or pause when emotional demands make concentration difficult.','Выберите небольшую посильную задачу или паузу, если из-за эмоций трудно сосредоточиться.'],
 ['ders-16','state.ders16.impulse','emotional_regulation','Difficulty controlling behaviour when upset','Трудности контроля поведения при сильных эмоциях','Notice moments when a pause or support could make your next action more deliberate.','Отметьте моменты, когда пауза или поддержка помогут действовать обдуманнее.'],
 ['ders-16','state.ders16.nonacceptance','emotional_regulation','Difficulty accepting emotional responses','Трудности принятия своих эмоциональных реакций','Distinguish the emotion from self-criticism about having it.','Отделяйте переживаемую эмоцию от самокритики по поводу того, что она появилась.'],
 ['ders-16','state.ders16.strategies','emotional_regulation','Limited access to emotion regulation strategies','Трудности поиска способов справляться с эмоциями','Identify one previously helpful way of coping and whether trusted support is available.','Вспомните один способ справляться с эмоциями, который уже помогал, и доступную поддержку.'],
])
