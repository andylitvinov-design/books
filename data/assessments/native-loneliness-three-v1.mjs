// Separate immutable ONS English and editorial Russian editions; exact DB admission is required.
import { deepFreeze } from '../../lib/assessments/contracts.js'

export const NATIVE_LONELINESS_THREE_DEFINITIONS = deepFreeze([
  {
    "id": "484ccb83-00f1-5c5e-b6f9-b8da0f77e605",
    "key": "three-item-loneliness",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "ons-adult-en-2018-v1",
    "timeframe": "general-frequency-unspecified-period",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Three-Item Loneliness Scale",
    "source": {
      "title": "Hughes et al. (2004) Three-Item Loneliness Scale; ONS adult wording and three-point response edition (2018)",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC2394670/",
      "scoringUrl": "https://www.ons.gov.uk/peoplepopulationandcommunity/wellbeing/methodologies/measuringlonelinessguidanceforuseofthenationalindicatorsonsurveys",
      "permissionUrl": "https://www.cmu.edu/common-cold-project/measures-by-study/psychological-and-social-constructs/social-relationships-loneliness-measures/loneliness.html",
      "additionalPermissionUrl": "https://www.ons.gov.uk/peoplepopulationandcommunity/wellbeing/methodologies/measuringlonelinessguidanceforuseofthenationalindicatorsonsurveys",
      "licenseUrl": "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
      "permission": "CMU Common Cold Project explicitly identifies the Hughes et al. Short Loneliness Scale as not copyrighted. ONS publishes this three-point adult wording under its Open Government Licence v3.0 notice. This entry uses ONS three-point anchors, not the different four-point PCS3 response edition on the CMU page. No author-specific approval prerequisite was identified.",
      "rightsDecision": "eligible-for-credited-reproduction-and-editorial-translation",
      "rightsScope": "No noncommercial-only restriction is stated for the CMU not-copyrighted scale. ONS guidance explicitly addresses private-sector use. This is not a claim that the Hughes journal article itself is public domain or that ONS endorses this product.",
      "attribution": "Hughes, M. E., Waite, L. J., Hawkley, L. C., & Cacioppo, J. T. (2004). A short scale for measuring loneliness in large surveys: Results from two population-based studies. Research on Aging, 26(6), 655–672. https://doi.org/10.1177/0164027504268574. Contains public sector information licensed under the Open Government Licence v3.0 (Office for National Statistics).",
      "reviewedAt": "2026-12-14",
      "formVersion": "Three items, adult ONS 2018 wording, response values 1–3. ONS 2025 naming correction applied.",
      "minimumAge": 16,
      "nonDiagnostic": true,
      "languageNote": "Exact ONS English items and response anchors; the introduction is editorial.",
      "translationStatus": "original-source-en-items",
      "missingResponsePolicy": "All three integer responses are required for a score. A respondent may stop or skip the whole instrument; omitted answers are never converted to zero. No imputation or prorating.",
      "interpretation": "Sum 3–9; higher scores describe more frequent feelings of lacking companionship, being left out, or isolation. No diagnosis, population percentile, or categorical cutoff is assigned. ONS says there is no standard accepted score that definitively identifies loneliness.",
      "validationLimitations": "The original studies support the English scale in their samples. This does not validate this product, mode, a Russian translation, or clinical diagnosis. No fixed recall period is added to the source wording.",
      "editionNotes": "The original 2004 telephone sheet says Hardly ever; the ONS self-report guidance expands that anchor to Hardly ever or never. This definition explicitly pins the ONS edition. The 2025 ONS notice corrects the misleading UCLA-3 name to Three-Item Loneliness Scale. The fourth direct loneliness question is not part of this score."
    },
    "instructions": "These questions concern your relationships with other people. Select how often you experience each feeling.",
    "answerScale": {
      "min": 1,
      "max": 3
    },
    "responseAnchors": [
      "Hardly ever or never",
      "Some of the time",
      "Often"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "state.loneliness.three_item_total",
          "method": "sum",
          "items": [
            "loneliness3.01",
            "loneliness3.02",
            "loneliness3.03"
          ],
          "reverseItems": [],
          "min": 3,
          "max": 9,
          "dimensionClass": "state",
          "sourceConstruct": "Frequency of subjective loneliness — three-item total",
          "direction": "lower-reported-difficulty"
        }
      ]
    },
    "questions": [
      {
        "id": "loneliness3.01",
        "text": "How often do you feel that you lack companionship?",
        "required": true
      },
      {
        "id": "loneliness3.02",
        "text": "How often do you feel left out?",
        "required": true
      },
      {
        "id": "loneliness3.03",
        "text": "How often do you feel isolated from others?",
        "required": true
      }
    ],
    "optionalContext": [],
    "contentHash": "sha256:b4595cc9a90cd471d02965fff794c88226524d98082ec121ee866c5c1eccc18d"
  },
  {
    "id": "bbf22289-2a03-5d6c-84a7-3e571bd2cdc3",
    "key": "three-item-loneliness",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-editorial-20261214-v1-unvalidated",
    "timeframe": "general-frequency-unspecified-period",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Трёхпунктная шкала одиночества",
    "source": {
      "title": "Hughes et al. (2004) Three-Item Loneliness Scale; ONS adult wording and three-point response edition (2018)",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC2394670/",
      "scoringUrl": "https://www.ons.gov.uk/peoplepopulationandcommunity/wellbeing/methodologies/measuringlonelinessguidanceforuseofthenationalindicatorsonsurveys",
      "permissionUrl": "https://www.cmu.edu/common-cold-project/measures-by-study/psychological-and-social-constructs/social-relationships-loneliness-measures/loneliness.html",
      "additionalPermissionUrl": "https://www.ons.gov.uk/peoplepopulationandcommunity/wellbeing/methodologies/measuringlonelinessguidanceforuseofthenationalindicatorsonsurveys",
      "licenseUrl": "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
      "permission": "CMU Common Cold Project explicitly identifies the Hughes et al. Short Loneliness Scale as not copyrighted. ONS publishes this three-point adult wording under its Open Government Licence v3.0 notice. This entry uses ONS three-point anchors, not the different four-point PCS3 response edition on the CMU page. No author-specific approval prerequisite was identified.",
      "rightsDecision": "eligible-for-credited-reproduction-and-editorial-translation",
      "rightsScope": "No noncommercial-only restriction is stated for the CMU not-copyrighted scale. ONS guidance explicitly addresses private-sector use. This is not a claim that the Hughes journal article itself is public domain or that ONS endorses this product.",
      "attribution": "Hughes, M. E., Waite, L. J., Hawkley, L. C., & Cacioppo, J. T. (2004). A short scale for measuring loneliness in large surveys: Results from two population-based studies. Research on Aging, 26(6), 655–672. https://doi.org/10.1177/0164027504268574. Contains public sector information licensed under the Open Government Licence v3.0 (Office for National Statistics).",
      "reviewedAt": "2026-12-14",
      "formVersion": "Three items, adult ONS 2018 wording, response values 1–3. ONS 2025 naming correction applied.",
      "minimumAge": 16,
      "nonDiagnostic": true,
      "languageNote": "Редакционный перевод Holistic House с английской редакции ONS. Психометрическая валидизация этой русской формы не проводилась; это не опубликованная валидированная русская адаптация.",
      "translationStatus": "editorial-forward-translation-not-psychometrically-validated",
      "missingResponsePolicy": "All three integer responses are required for a score. A respondent may stop or skip the whole instrument; omitted answers are never converted to zero. No imputation or prorating.",
      "interpretation": "Sum 3–9; higher scores describe more frequent feelings of lacking companionship, being left out, or isolation. No diagnosis, population percentile, or categorical cutoff is assigned. ONS says there is no standard accepted score that definitively identifies loneliness.",
      "validationLimitations": "The original studies support the English scale in their samples. This does not validate this product, mode, a Russian translation, or clinical diagnosis. No fixed recall period is added to the source wording.",
      "editionNotes": "The original 2004 telephone sheet says Hardly ever; the ONS self-report guidance expands that anchor to Hardly ever or never. This definition explicitly pins the ONS edition. The 2025 ONS notice corrects the misleading UCLA-3 name to Three-Item Loneliness Scale. The fourth direct loneliness question is not part of this score.",
      "translationSourceDefinitionId": "484ccb83-00f1-5c5e-b6f9-b8da0f77e605",
      "translationSourceContentHash": "sha256:b4595cc9a90cd471d02965fff794c88226524d98082ec121ee866c5c1eccc18d"
    },
    "instructions": "Следующие вопросы касаются ваших отношений с другими людьми. Для каждого вопроса выберите, как часто у вас возникает такое чувство.",
    "answerScale": {
      "min": 1,
      "max": 3
    },
    "responseAnchors": [
      "Почти никогда или никогда",
      "Иногда",
      "Часто"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "state.loneliness.three_item_total",
          "method": "sum",
          "items": [
            "loneliness3.01",
            "loneliness3.02",
            "loneliness3.03"
          ],
          "reverseItems": [],
          "min": 3,
          "max": 9,
          "dimensionClass": "state",
          "sourceConstruct": "Frequency of subjective loneliness — three-item total",
          "direction": "lower-reported-difficulty"
        }
      ]
    },
    "questions": [
      {
        "id": "loneliness3.01",
        "text": "Как часто вы чувствуете, что вам не хватает общества других людей?",
        "required": true
      },
      {
        "id": "loneliness3.02",
        "text": "Как часто у вас возникает чувство, что вы остались в стороне?",
        "required": true
      },
      {
        "id": "loneliness3.03",
        "text": "Как часто вы чувствуете себя в изоляции от других людей?",
        "required": true
      }
    ],
    "optionalContext": [],
    "contentHash": "sha256:a2c5a495baa0e34a42c414e2407088d6c19953b7cf1b8a6b2777437674fa4e53"
  }
])
export const NATIVE_LONELINESS_THREE_CATALOG=deepFreeze([{
 key:'three-item-loneliness',version:'v1',instrumentLocale:'en',axis:'resources',
 topics:['relationships','support'],moodAffinities:[],categoryAffinities:['relationships'],
 questionCount:3,durationMinutes:1,testStyle:'professional',testLength:'short',
 suggestedRepeatDays:30,cooldownDays:14,startable:true,access:'account',rightsStatus:'cleared',
 registrationRequired:true,guestEligible:false,starterEligible:false,free:true,explicitOptIn:true,analysisAxes:[],
 title:{en:'Three-Item Loneliness Scale',ru:'Трёхпунктная шкала одиночества · EN',es:'Escala de soledad de tres ítems · EN'},
 description:{
  en:'Three source-English questions about lacking companionship, feeling left out and isolation. Sum 3–9, with no diagnostic cutoff or fixed recall period.',
  ru:'Три английских вопроса о нехватке общения, чувстве исключённости и изоляции. Сумма 3–9, без диагностического порога и заданного периода воспоминаний.',
  es:'Tres preguntas originales en inglés sobre compañía, exclusión y aislamiento. Suma 3–9, sin umbral diagnóstico ni periodo de recuerdo fijo.',
 },
}])
export const NATIVE_LONELINESS_THREE_INTERPRETATION_ROWS=deepFreeze([
 ['three-item-loneliness','relationship',
  'Notice which kinds of connection you miss and choose one comfortable way to seek companionship or support.',
  'Отметьте, какого общения вам не хватает, и выберите один комфортный способ получить контакт или поддержку.'],
])
export const NATIVE_LONELINESS_THREE_DIMENSION_ROWS=deepFreeze([
 ['three-item-loneliness','state.loneliness.three_item_total','relationships',
  'Frequency of feelings of loneliness','Частота чувства одиночества',
  'Distinguish unwanted isolation from chosen time alone and consider the kind of contact that would suit you.',
  'Отличайте нежелательную изоляцию от уединения по выбору и подумайте, какое общение вам подходит.'],
])
