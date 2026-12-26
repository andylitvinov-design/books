import {deepFreeze} from '../../lib/assessments/contracts.js'

// Original English edition stays immutable. Source is Gosling et al., not another Russian adaptation.
export const TIPI_10_RU_V1=deepFreeze({
  "id": "78154a2c-4192-48d0-867e-02255baef3b6",
  "key": "tipi-10",
  "version": "v1",
  "instrumentLocale": "ru",
  "translationVersion": "hh-tipi-ru-v1-unvalidated",
  "timeframe": "general-self-description",
  "scoringKey": "configured",
  "scoringVersion": "v1",
  "resultVersion": "v1",
  "title": "Краткий десятипунктовый личностный опросник (TIPI)",
  "source": {
    "title": "Ten-Item Personality Inventory (TIPI)",
    "url": "https://gosling.psy.utexas.edu/scales-weve-developed/ten-item-personality-measure-tipi/ten-item-personality-inventory-tipi/",
    "scoringUrl": "https://gosling.psy.utexas.edu/scales-weve-developed/ten-item-personality-measure-tipi/ten-item-personality-inventory-tipi/",
    "permissionUrl": "https://gosling.psy.utexas.edu/scales-weve-developed/ten-item-personality-measure-tipi/",
    "permission": "Author explicitly permits reproduction for any purpose without asking permission.",
    "citation": "Gosling, S. D., Rentfrow, P. J., & Swann, W. B. Jr. (2003). A very brief measure of the Big-Five personality domains. Journal of Research in Personality, 37, 504–528.",
    "reviewedAt": "2026-12-15",
    "interpretation": "Пять отдельных шкал по 1–7; без общего балла. Независимая валидация этого перевода не подтверждена. Нормы, выводы для кадровых решений и сопоставление с EN не предусмотрены.",
    "translationSourceDefinitionId": "6fa6fd5a-0e86-5164-a898-3674a54435e1",
    "translationSourceContentHash": "sha256:6f06f6388d14f825d708dff59421e36645198ad2aca4f4e53dba9153c39af834",
    "translationStatus": "hh-forward-translation-unvalidated",
    "languageNote": "Перевод Holistic House. Пять кратких самоописаний; без норм и оценки пригодности."
  },
  "answerScale": {
    "min": 1,
    "max": 7
  },
  "responseAnchors": [
    "Категорически не согласен (не согласна)",
    "В основном не согласен (не согласна)",
    "Скорее не согласен (не согласна)",
    "Ни согласен (согласна), ни не согласен (не согласна)",
    "Скорее согласен (согласна)",
    "В основном согласен (согласна)",
    "Полностью согласен (согласна)"
  ],
  "scoring": {
    "dimensions": [
      {
        "key": "trait.tipi.extraversion",
        "method": "mean",
        "items": [
          "tipi.tipi_10.01",
          "tipi.tipi_10.06"
        ],
        "min": 1,
        "max": 7,
        "dimensionClass": "trait",
        "sourceConstruct": "Extraversion",
        "direction": "non-normative",
        "reverseItems": [
          "tipi.tipi_10.06"
        ]
      },
      {
        "key": "trait.tipi.agreeableness",
        "method": "mean",
        "items": [
          "tipi.tipi_10.02",
          "tipi.tipi_10.07"
        ],
        "min": 1,
        "max": 7,
        "dimensionClass": "trait",
        "sourceConstruct": "Agreeableness",
        "direction": "non-normative",
        "reverseItems": [
          "tipi.tipi_10.02"
        ]
      },
      {
        "key": "trait.tipi.conscientiousness",
        "method": "mean",
        "items": [
          "tipi.tipi_10.03",
          "tipi.tipi_10.08"
        ],
        "min": 1,
        "max": 7,
        "dimensionClass": "trait",
        "sourceConstruct": "Conscientiousness",
        "direction": "non-normative",
        "reverseItems": [
          "tipi.tipi_10.08"
        ]
      },
      {
        "key": "trait.tipi.emotional_stability",
        "method": "mean",
        "items": [
          "tipi.tipi_10.04",
          "tipi.tipi_10.09"
        ],
        "min": 1,
        "max": 7,
        "dimensionClass": "trait",
        "sourceConstruct": "Emotional stability",
        "direction": "non-normative",
        "reverseItems": [
          "tipi.tipi_10.04"
        ]
      },
      {
        "key": "trait.tipi.openness",
        "method": "mean",
        "items": [
          "tipi.tipi_10.05",
          "tipi.tipi_10.10"
        ],
        "min": 1,
        "max": 7,
        "dimensionClass": "trait",
        "sourceConstruct": "Openness to experience",
        "direction": "non-normative",
        "reverseItems": [
          "tipi.tipi_10.10"
        ]
      }
    ]
  },
  "questions": [
    {
      "id": "tipi.tipi_10.01",
      "text": "Экстравертный(ая), полный (полная) энтузиазма.",
      "required": true
    },
    {
      "id": "tipi.tipi_10.02",
      "text": "Критичный(ая), склонный(ая) к спорам.",
      "required": true
    },
    {
      "id": "tipi.tipi_10.03",
      "text": "Надёжный(ая), дисциплинированный(ая).",
      "required": true
    },
    {
      "id": "tipi.tipi_10.04",
      "text": "Тревожный(ая), легко расстраивающийся (расстраивающаяся).",
      "required": true
    },
    {
      "id": "tipi.tipi_10.05",
      "text": "Открытый(ая) новому опыту, с разносторонними интересами.",
      "required": true
    },
    {
      "id": "tipi.tipi_10.06",
      "text": "Сдержанный(ая), тихий(ая).",
      "required": true
    },
    {
      "id": "tipi.tipi_10.07",
      "text": "Сочувствующий(ая), сердечный(ая).",
      "required": true
    },
    {
      "id": "tipi.tipi_10.08",
      "text": "Неорганизованный(ая), небрежный(ая).",
      "required": true
    },
    {
      "id": "tipi.tipi_10.09",
      "text": "Спокойный(ая), эмоционально устойчивый(ая).",
      "required": true
    },
    {
      "id": "tipi.tipi_10.10",
      "text": "Придерживающийся (придерживающаяся) традиционных взглядов, не склонный (не склонная) к творчеству.",
      "required": true
    }
  ],
  "optionalContext": [],
  "suggestedRepeatDays": null,
  "instructions": "Оцените, насколько каждая пара качеств описывает вас. Выберите ответ, даже если одно из двух качеств подходит вам лучше, чем другое.",
  "contentHash": "sha256:3783c90f2eda55e1e129bc013f77bb3494d9395394fed9db5b2b5455faece04a"
})
