// Source-reviewed immutable editions; exact DB publication is still checked at runtime.
// See docs/assessments/brs-native-admission-20261214.md.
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
      "permissionUrl": "https://www.phenxtoolkit.org/protocols/view/251401",
      "permission": "PhenX protocol 251401 explicitly states that this protocol is freely available and permission is not required for use. PhenX database and supporting documentation are CC BY 4.0 with attribution. This edition relies on that public protocol availability statement; it does not assert a separate personal author licence to Holistic House.",
      "citation": "Smith, B. W., Dalen, J., Wiggins, K., Tooley, E., Christopher, P., & Bernard, J. (2008). The brief resilience scale: Assessing the ability to bounce back. International Journal of Behavioral Medicine, 15(3), 194–200. doi:10.1080/10705500802222972.",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "encodingAttribution": "PhenX Toolkit, protocol 251401, DOI 10.82568/phenx_toolkit/251401; NIH-funded, official versions at https://www.phenxtoolkit.org/. Wording checked against the author translation guide hosted by Duke University. HH digital encoding.",
      "reviewedAt": "2026-12-14",
      "interpretation": "Mean of six keyed 1–5 responses, reverse items 2, 4 and 6. Higher scores indicate greater self-reported ability to recover after stress. Continuous descriptive score; no diagnostic cutoff, percentile or population norm is supplied.",
      "documentationLicenseUrl": "https://www.phenxtoolkit.org/help/guidance",
      "translationGuideUrl": "https://agingcenter.duke.edu/sites/default/files/2026-06/translation-guide-for-the-brs_2026.pdf",
      "rightsBasis": "phenx-protocol-free-use-with-attribution"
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
    "contentHash": "sha256:9eebcf14135b74abd5079968eea3565eef7678002598557057ed93eb993fae45"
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
      "permissionUrl": "https://www.phenxtoolkit.org/protocols/view/251401",
      "permission": "PhenX protocol 251401 explicitly states that this protocol is freely available and permission is not required for use. PhenX database and supporting documentation are CC BY 4.0 with attribution. This edition relies on that public protocol availability statement; it does not assert a separate personal author licence to Holistic House.",
      "citation": "Smith, B. W., Dalen, J., Wiggins, K., Tooley, E., Christopher, P., & Bernard, J. (2008). The brief resilience scale: Assessing the ability to bounce back. International Journal of Behavioral Medicine, 15(3), 194–200. doi:10.1080/10705500802222972.",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "encodingAttribution": "PhenX Toolkit, protocol 251401, DOI 10.82568/phenx_toolkit/251401; NIH-funded, official versions at https://www.phenxtoolkit.org/. Wording checked against the author translation guide hosted by Duke University. HH digital encoding.",
      "reviewedAt": "2026-12-14",
      "interpretation": "Mean of six keyed 1–5 responses, reverse items 2, 4 and 6. Higher scores indicate greater self-reported ability to recover after stress. Continuous descriptive score; no diagnostic cutoff, percentile or population norm is supplied.",
      "translationSourceContentHash": "sha256:9eebcf14135b74abd5079968eea3565eef7678002598557057ed93eb993fae45",
      "languageNote": "Перевод Holistic House; независимая валидация данной версии не подтверждена.",
      "translationSourceUrl": "https://www.phenxtoolkit.org/protocols/view/251401",
      "documentationLicenseUrl": "https://www.phenxtoolkit.org/help/guidance",
      "translationGuideUrl": "https://agingcenter.duke.edu/sites/default/files/2026-06/translation-guide-for-the-brs_2026.pdf",
      "rightsBasis": "phenx-protocol-free-use-with-attribution",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationSourceDefinitionId": "2a7b2c76-7b35-51e3-8f5b-bfb29489d0af",
      "translationBasis": "HH translation of the original six English items and five response anchors, preserving item order and numeric key; no claim of independent validation or equivalence to a published translation."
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
    "contentHash": "sha256:9aeaec1e5c2ca512786954fb190c7a87328c9a4150c71f29042cdf5ba2650721"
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
      "permissionUrl": "https://www.phenxtoolkit.org/protocols/view/251401",
      "permission": "PhenX protocol 251401 explicitly states that this protocol is freely available and permission is not required for use. PhenX database and supporting documentation are CC BY 4.0 with attribution. This edition relies on that public protocol availability statement; it does not assert a separate personal author licence to Holistic House.",
      "citation": "Smith, B. W., Dalen, J., Wiggins, K., Tooley, E., Christopher, P., & Bernard, J. (2008). The brief resilience scale: Assessing the ability to bounce back. International Journal of Behavioral Medicine, 15(3), 194–200. doi:10.1080/10705500802222972.",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "encodingAttribution": "PhenX Toolkit, protocol 251401, DOI 10.82568/phenx_toolkit/251401; NIH-funded, official versions at https://www.phenxtoolkit.org/. Wording checked against the author translation guide hosted by Duke University. HH digital encoding.",
      "reviewedAt": "2026-12-14",
      "interpretation": "Mean of six keyed 1–5 responses, reverse items 2, 4 and 6. Higher scores indicate greater self-reported ability to recover after stress. Continuous descriptive score; no diagnostic cutoff, percentile or population norm is supplied.",
      "translationSourceContentHash": "sha256:9eebcf14135b74abd5079968eea3565eef7678002598557057ed93eb993fae45",
      "languageNote": "Traducción de Holistic House; esta edición no cuenta con validación independiente.",
      "translationSourceUrl": "https://www.phenxtoolkit.org/protocols/view/251401",
      "documentationLicenseUrl": "https://www.phenxtoolkit.org/help/guidance",
      "translationGuideUrl": "https://agingcenter.duke.edu/sites/default/files/2026-06/translation-guide-for-the-brs_2026.pdf",
      "rightsBasis": "phenx-protocol-free-use-with-attribution",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationSourceDefinitionId": "2a7b2c76-7b35-51e3-8f5b-bfb29489d0af",
      "translationBasis": "HH translation of the original six English items and five response anchors, preserving item order and numeric key; no claim of independent validation or equivalence to a published translation."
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
    "contentHash": "sha256:9a733bbdaebf380b4755604a5a5135f1c5706f805f08170891545472042c4b7d"
  }
])
// Protocol availability is affirmative. Publication is proven by exact DB row readback,
// not a manually toggled rights flag or an assumed personal author licence.
export const BRS_NATIVE_DEFINITIONS=BRS_NATIVE_CANDIDATES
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
