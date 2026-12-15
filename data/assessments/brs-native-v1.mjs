// Immutable candidate versions; see docs/assessments/brs-native-admission-20261214.md.
import {deepFreeze} from '../../lib/assessments/contracts.js'
export const BRS_NATIVE_CANDIDATES=deepFreeze([
  {
    "id": "2a7b2c76-7b35-51e3-8f5b-bfb29489d0af",
    "key": "brs",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Brief Resilience Scale (BRS)",
    "source": {
      "title": "PhenX protocol 251401 — Psychological Resilience; Smith et al. (2008)",
      "url": "https://www.phenxtoolkit.org/protocols/view/251401",
      "scoringUrl": "https://www.phenxtoolkit.org/protocols/view/251401",
      "permissionUrl": "https://www.phenxtoolkit.org/help/guidance",
      "permission": "PhenX lists the protocol as freely available without permission for use; its database and documentation use CC BY 4.0. Commercial online reproduction and translation of the instrument itself remain subject to explicit rights review before admission. No direct author commercial grant is asserted.",
      "citation": "Smith, B. W., Dalen, J., Wiggins, K., Tooley, E., Christopher, P., & Bernard, J. (2008). The brief resilience scale: Assessing the ability to bounce back. International Journal of Behavioral Medicine, 15(3), 194–200. doi:10.1080/10705500802222972.",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "encodingAttribution": "PhenX Toolkit, protocol 251401, DOI 10.82568/phenx_toolkit/251401; NIH-funded, official versions at https://www.phenxtoolkit.org/. Wording checked against the author translation guide hosted by Duke University. HH digital encoding.",
      "reviewedAt": "2026-12-14",
      "interpretation": "Mean of six keyed 1–5 responses, reverse items 2, 4 and 6. Self-reported ability to recover after stress; not a diagnosis or a population norm."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Strongly Disagree",
      "Disagree",
      "Neutral",
      "Agree",
      "Strongly Agree"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.brs.resilience",
          "method": "mean",
          "items": [
            "brs1",
            "brs2",
            "brs3",
            "brs4",
            "brs5",
            "brs6"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "resources",
          "sourceConstruct": "Recovery from stress",
          "direction": "higher-reported-resource",
          "reverseItems": [
            "brs2",
            "brs4",
            "brs6"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "brs1",
        "text": "I tend to bounce back quickly after hard times.",
        "required": true
      },
      {
        "id": "brs2",
        "text": "I have a hard time making it through stressful events.",
        "required": true
      },
      {
        "id": "brs3",
        "text": "It does not take me long to recover from a stressful event.",
        "required": true
      },
      {
        "id": "brs4",
        "text": "It is hard for me to snap back when something bad happens.",
        "required": true
      },
      {
        "id": "brs5",
        "text": "I usually come through difficult times with little trouble.",
        "required": true
      },
      {
        "id": "brs6",
        "text": "I tend to take a long time to get over setbacks in my life.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:9c5fc6191e5ee624665a51e1c9b8faf10fabc638f9cf6d6666bb060140d2837f"
  },
  {
    "id": "63255559-19b7-5d1a-9630-40adb03835c9",
    "key": "brs",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-v1-unvalidated",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Краткая шкала психологической устойчивости (BRS)",
    "source": {
      "title": "PhenX protocol 251401 — Psychological Resilience; Smith et al. (2008)",
      "url": "https://www.phenxtoolkit.org/protocols/view/251401",
      "scoringUrl": "https://www.phenxtoolkit.org/protocols/view/251401",
      "permissionUrl": "https://www.phenxtoolkit.org/help/guidance",
      "permission": "PhenX lists the protocol as freely available without permission for use; its database and documentation use CC BY 4.0. Commercial online reproduction and translation of the instrument itself remain subject to explicit rights review before admission. No direct author commercial grant is asserted.",
      "citation": "Smith, B. W., Dalen, J., Wiggins, K., Tooley, E., Christopher, P., & Bernard, J. (2008). The brief resilience scale: Assessing the ability to bounce back. International Journal of Behavioral Medicine, 15(3), 194–200. doi:10.1080/10705500802222972.",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "encodingAttribution": "PhenX Toolkit, protocol 251401, DOI 10.82568/phenx_toolkit/251401; NIH-funded, official versions at https://www.phenxtoolkit.org/. Wording checked against the author translation guide hosted by Duke University. HH digital encoding.",
      "reviewedAt": "2026-12-14",
      "interpretation": "Mean of six keyed 1–5 responses, reverse items 2, 4 and 6. Self-reported ability to recover after stress; not a diagnosis or a population norm.",
      "translationSourceContentHash": "sha256:9c5fc6191e5ee624665a51e1c9b8faf10fabc638f9cf6d6666bb060140d2837f",
      "languageNote": "Перевод Holistic House; независимая валидация данной версии не подтверждена.",
      "translationSourceUrl": "https://www.phenxtoolkit.org/protocols/view/251401"
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Совершенно не согласен",
      "Не согласен",
      "Нейтрально",
      "Согласен",
      "Полностью согласен"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.brs.resilience",
          "method": "mean",
          "items": [
            "brs1",
            "brs2",
            "brs3",
            "brs4",
            "brs5",
            "brs6"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "resources",
          "sourceConstruct": "Recovery from stress",
          "direction": "higher-reported-resource",
          "reverseItems": [
            "brs2",
            "brs4",
            "brs6"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "brs1",
        "text": "Я обычно быстро восстанавливаюсь после трудных периодов.",
        "required": true
      },
      {
        "id": "brs2",
        "text": "Мне трудно переживать стрессовые события.",
        "required": true
      },
      {
        "id": "brs3",
        "text": "Мне не требуется много времени, чтобы восстановиться после стрессового события.",
        "required": true
      },
      {
        "id": "brs4",
        "text": "Мне трудно быстро прийти в себя, когда случается что-то плохое.",
        "required": true
      },
      {
        "id": "brs5",
        "text": "Обычно я переживаю трудные времена без особых затруднений.",
        "required": true
      },
      {
        "id": "brs6",
        "text": "Мне обычно требуется много времени, чтобы оправиться от неудач в жизни.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:e9f7e266ee679b1c6a9fcb70a87f86b6a0b5519cdd0c580ea5d0e7c6b7c4dd1c"
  },
  {
    "id": "f9500707-641b-5bf0-bfbe-734df32471d5",
    "key": "brs",
    "version": "v1",
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Escala breve de resiliencia (BRS)",
    "source": {
      "title": "PhenX protocol 251401 — Psychological Resilience; Smith et al. (2008)",
      "url": "https://www.phenxtoolkit.org/protocols/view/251401",
      "scoringUrl": "https://www.phenxtoolkit.org/protocols/view/251401",
      "permissionUrl": "https://www.phenxtoolkit.org/help/guidance",
      "permission": "PhenX lists the protocol as freely available without permission for use; its database and documentation use CC BY 4.0. Commercial online reproduction and translation of the instrument itself remain subject to explicit rights review before admission. No direct author commercial grant is asserted.",
      "citation": "Smith, B. W., Dalen, J., Wiggins, K., Tooley, E., Christopher, P., & Bernard, J. (2008). The brief resilience scale: Assessing the ability to bounce back. International Journal of Behavioral Medicine, 15(3), 194–200. doi:10.1080/10705500802222972.",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "encodingAttribution": "PhenX Toolkit, protocol 251401, DOI 10.82568/phenx_toolkit/251401; NIH-funded, official versions at https://www.phenxtoolkit.org/. Wording checked against the author translation guide hosted by Duke University. HH digital encoding.",
      "reviewedAt": "2026-12-14",
      "interpretation": "Mean of six keyed 1–5 responses, reverse items 2, 4 and 6. Self-reported ability to recover after stress; not a diagnosis or a population norm.",
      "translationSourceContentHash": "sha256:9c5fc6191e5ee624665a51e1c9b8faf10fabc638f9cf6d6666bb060140d2837f",
      "languageNote": "Traducción de Holistic House; esta edición no cuenta con validación independiente.",
      "translationSourceUrl": "https://www.phenxtoolkit.org/protocols/view/251401"
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Totalmente en desacuerdo",
      "En desacuerdo",
      "Neutral",
      "De acuerdo",
      "Totalmente de acuerdo"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.brs.resilience",
          "method": "mean",
          "items": [
            "brs1",
            "brs2",
            "brs3",
            "brs4",
            "brs5",
            "brs6"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "resources",
          "sourceConstruct": "Recovery from stress",
          "direction": "higher-reported-resource",
          "reverseItems": [
            "brs2",
            "brs4",
            "brs6"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "brs1",
        "text": "Suelo recuperarme rápidamente después de momentos difíciles.",
        "required": true
      },
      {
        "id": "brs2",
        "text": "Me cuesta superar los acontecimientos estresantes.",
        "required": true
      },
      {
        "id": "brs3",
        "text": "No tardo mucho en recuperarme de un acontecimiento estresante.",
        "required": true
      },
      {
        "id": "brs4",
        "text": "Me cuesta recuperarme rápidamente cuando sucede algo malo.",
        "required": true
      },
      {
        "id": "brs5",
        "text": "Normalmente supero los momentos difíciles sin grandes dificultades.",
        "required": true
      },
      {
        "id": "brs6",
        "text": "Suelo tardar mucho en recuperarme de los contratiempos de mi vida.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:874411f09318fce3db24819f81dbea503cf0aaca62c64f88bf21b69abce45dbc"
  }
])
// Do not activate from a generic freely-available label: require documented scope
// for commercial web administration, exact edition and translation, and verified DB support.
// ES remains a candidate until the existing ES assessment storage route is verified.
const BRS_RELEASE_APPROVAL=deepFreeze({en:null,ru:null,es:null})
const admitted=locale=>Boolean(BRS_RELEASE_APPROVAL[locale]?.permissionUrl&&BRS_RELEASE_APPROVAL[locale]?.contentHash===BRS_NATIVE_CANDIDATES.find(d=>d.instrumentLocale===locale)?.contentHash)
export const BRS_NATIVE_DEFINITIONS=deepFreeze(BRS_NATIVE_CANDIDATES.filter(d=>admitted('en')&&admitted(d.instrumentLocale)))
export const BRS_NATIVE_PINS=deepFreeze(Object.fromEntries(BRS_NATIVE_DEFINITIONS.map(d=>[d.instrumentLocale,{id:d.id,locale:d.instrumentLocale,version:d.version,translationVersion:d.translationVersion,scoringVersion:d.scoringVersion,contentHash:d.contentHash,questionCount:d.questions.length}])))
export const BRS_NATIVE_CATALOG=deepFreeze(BRS_NATIVE_PINS.en?[{
 key:'brs',version:'v1',instrumentLocale:'en',axis:'resources',resultAxes:['resources'],topics:['resources','emotions','personality'],moodAffinities:[],categoryAffinities:['other'],
 questionCount:6,durationMinutes:2,testStyle:'professional',testLength:'short',suggestedRepeatDays:30,cooldownDays:7,
 startable:true,access:'account',rightsStatus:'cleared',registrationRequired:true,publishedDefinitionId:BRS_NATIVE_PINS.en.id,
 guestEligible:false,starterEligible:false,free:true,explicitOptIn:true,analysisAxes:[],
 title:{en:'Brief Resilience Scale (BRS)',ru:'Способность восстанавливаться после стресса (BRS)',es:'Capacidad de recuperación tras el estrés (BRS)'},
 description:{en:'Six statements about recovery after stress. Mean score 1–5; not a diagnosis.',ru:'Шесть утверждений о восстановлении после стресса. Средний балл 1–5; не диагноз.',es:'Seis afirmaciones sobre la recuperación tras el estrés. Media 1–5; no es un diagnóstico.'}
}]:[])
export const BRS_NATIVE_REPORT_ROWS=deepFreeze(BRS_NATIVE_PINS.en?[['brs','resources','Notice a recent stressful situation, your recovery time and one kind of support that might help.','Вспомните недавнюю стрессовую ситуацию, время восстановления и один вид поддержки, который может помочь.']]:[])
export const BRS_NATIVE_DIMENSION_ROWS=deepFreeze(BRS_NATIVE_PINS.en?[['brs','resources.brs.resilience','resources','Recovery from stress','Восстановление после стресса','Higher scores indicate greater self-reported ability to recover from stress; allow yourself time and support.','Более высокий балл отражает большую субъективную способность восстанавливаться после стресса; учитывайте время и необходимую поддержку.']]:[])
