// Russian editorial translation of the exact CFPB 2017 abbreviated form.
import { deepFreeze } from '../../lib/assessments/contracts.js'

export const CFPB_FINANCIAL_WELLBEING_RU = deepFreeze({
  "id": "f7ab6729-9d7c-8e6f-ba64-30888c18bc0b",
  "key": "cfpb-financial-wellbeing-5",
  "version": "v1",
  "instrumentLocale": "ru",
  "translationVersion": "hh-ru-20261212-v1-unvalidated",
  "timeframe": "current-financial-wellbeing",
  "scoringKey": "cfpb-short-2017",
  "scoringVersion": "v1",
  "resultVersion": "v1",
  "title": "Финансовое благополучие (CFPB), краткая форма",
  "source": {
    "title": "Consumer Financial Protection Bureau — Abbreviated Financial Well-Being Scale (2017)",
    "url": "https://www.consumerfinance.gov/data-research/research-reports/financial-well-being-scale/",
    "scoringUrl": "https://files.consumerfinance.gov/f/documents/bcfp_fin-well-being_short-scorecard.pdf",
    "permissionUrl": "https://www.consumerfinance.gov/consumer-tools/financial-well-being/about/",
    "permission": "CFPB states anyone may reproduce, publish or use the questionnaire without permission, including commercial contexts; no CFPB endorsement or logo.",
    "citation": "Consumer Financial Protection Bureau (2017). CFPB Financial Well-Being Scale: Scale development technical report and Abbreviated scoring worksheet.",
    "reviewedAt": "2026-10-15",
    "interpretation": "Official five-item scale plus mandatory age-band and administration-mode questions; scored from the published age/mode-specific short-form lookup, not a raw sum or diagnosis. US population reference context must be clear outside the US.",
    "permissionEvidenceUrl": "https://github.com/cfpb/consumerfinance.gov/blob/18aa1dba9b57c9c41b2cf052d1deb686f3f29913/cfgov/wellbeing/jinja2/wellbeing/about.html",
    "translationSourceDefinitionId": "2b0e07c9-a9ba-5a39-a111-16927b32299b",
    "translationSourceContentHash": "sha256:10b19f9ba9ab5910365d4e41122ee809875b6a9ff55fd664b399c3a99f7a0ed7",
    "languageNote": "Редакционный перевод Holistic House. Калибровка шкалы относится к выборке США. Независимая проверка русской версии не проведена.",
    "translationStatus": "hh-forward-translation-unvalidated"
  },
  "answerScale": {
    "min": 0,
    "max": 4
  },
  "scoring": {
    "dimensions": [
      {
        "key": "resources.financial_wellbeing.cfpb_short",
        "method": "official-age-mode-lookup",
        "items": [
          "cfpb5.01",
          "cfpb5.02",
          "cfpb5.03",
          "cfpb5.04",
          "cfpb5.05"
        ],
        "ageGroupItem": "cfpb5.06",
        "modeItem": "cfpb5.07",
        "min": 0,
        "max": 100,
        "dimensionClass": "resources",
        "sourceConstruct": "CFPB Financial Well-Being Scale — 5-item calibrated score",
        "direction": "higher-reported-resource"
      }
    ]
  },
  "questions": [
    {
      "id": "cfpb5.01",
      "text": "Из-за моего финансового положения мне кажется, что я никогда не смогу иметь то, чего хочу в жизни.",
      "required": true,
      "min": 0,
      "max": 4,
      "responseAnchors": [
        "Полностью описывает",
        "Очень хорошо описывает",
        "Отчасти описывает",
        "Почти не описывает",
        "Совсем не описывает"
      ]
    },
    {
      "id": "cfpb5.02",
      "text": "Я едва свожу концы с концами.",
      "required": true,
      "min": 0,
      "max": 4,
      "responseAnchors": [
        "Полностью описывает",
        "Очень хорошо описывает",
        "Отчасти описывает",
        "Почти не описывает",
        "Совсем не описывает"
      ]
    },
    {
      "id": "cfpb5.03",
      "text": "Меня беспокоит, что имеющихся или будущих накоплений надолго не хватит.",
      "required": true,
      "min": 0,
      "max": 4,
      "responseAnchors": [
        "Полностью описывает",
        "Очень хорошо описывает",
        "Отчасти описывает",
        "Почти не описывает",
        "Совсем не описывает"
      ]
    },
    {
      "id": "cfpb5.04",
      "text": "В конце месяца у меня остаются деньги.",
      "required": true,
      "min": 0,
      "max": 4,
      "responseAnchors": [
        "Всегда",
        "Часто",
        "Иногда",
        "Редко",
        "Никогда"
      ]
    },
    {
      "id": "cfpb5.05",
      "text": "Мои финансы управляют моей жизнью.",
      "required": true,
      "min": 0,
      "max": 4,
      "responseAnchors": [
        "Всегда",
        "Часто",
        "Иногда",
        "Редко",
        "Никогда"
      ]
    },
    {
      "id": "cfpb5.06",
      "text": "Сколько вам лет?",
      "required": true,
      "min": 0,
      "max": 1,
      "responseAnchors": [
        "18–61",
        "62+"
      ]
    },
    {
      "id": "cfpb5.07",
      "text": "Как вы проходили этот опросник?",
      "required": true,
      "min": 0,
      "max": 1,
      "responseAnchors": [
        "Я читал(а) вопросы самостоятельно",
        "Мне читали вопросы"
      ]
    }
  ],
  "optionalContext": [],
  "suggestedRepeatDays": 30,
  "contentHash": "sha256:8646d90750ce8a33ce9086d569fdef1a4c522cc9d58dcaae40485e8d0b3ddf95"
})
