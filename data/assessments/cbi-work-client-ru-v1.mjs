import { deepFreeze } from '../../lib/assessments/contracts.js'

// Editorial Russian editions of the registered work and client CBI subscales.
export const CBI_WORK_CLIENT_RU_DEFINITIONS = deepFreeze([
  {
    "id": "cf828fa2-2ff6-4399-8c33-47861eb26a08",
    "key": "cbi-work",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-20261212-v1-unvalidated",
    "timeframe": "general",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Выгорание, связанное с работой (CBI Work)",
    "source": {
      "title": "Copenhagen Burnout Inventory (CBI): Work-Related Burnout",
      "url": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
      "permission": "free-commercial-and-noncommercial-with-clear-attribution-nfa",
      "citation": "Borritz M et al. Burnout among employees in human service work: design and baseline findings of the PUMA study. Scand J Public Health. 2006;34:49–58.",
      "reviewedAt": "2026-10-08",
      "interpretation": "Self-reported symptoms; not a diagnosis. Interpretation requires context.",
      "scoringUrl": "https://nfa.dk/media/a4wheblj/cbi-scales.pdf",
      "permissionUrl": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
      "originalCitation": "Kristensen, T. S., Borritz, M., Villadsen, E., & Christensen, K. B. (2005). The Copenhagen Burnout Inventory: A new tool for the assessment of burnout. Work & Stress, 19(3), 192–207. https://doi.org/10.1080/02678370500297720",
      "permissionEvidenceUrl": "https://github.com/stmueller/OpenScales/blob/3b312c572ac2f43d9c36be02db394b7b3a051e81/scales/openscales/CBI/CBI.osd",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация данной редакции не подтверждена. Результат описывает самоотчёт в указанном рабочем контексте.",
      "translationBasis": "Exact registered English item order, degree/frequency response groups, and numeric scoring. Existing Holistic House editorial draft reviewed against each corresponding item.",
      "translationSourceDefinitionId": "8126f9c4-3930-5618-a7ad-4d07a14081ce",
      "translationSourceContentHash": "sha256:a24afa8d64328d749f6402c59c29422f5149b0f757404e9f1dd8841cf89b897e"
    },
    "answerScale": {
      "min": 0,
      "max": 4
    },
    "responseAnchors": [
      "Никогда или почти никогда",
      "Редко",
      "Иногда",
      "Часто",
      "Всегда"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.cbi_work.total",
          "method": "mean",
          "items": [
            "cbiw.01",
            "cbiw.02",
            "cbiw.03",
            "cbiw.04",
            "cbiw.05",
            "cbiw.06",
            "cbiw.07"
          ],
          "min": 0,
          "max": 100,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Copenhagen Burnout Inventory (CBI): Work-Related Burnout",
          "direction": "lower-reported-difficulty",
          "multiplier": 25,
          "reverseItems": [
            "cbiw.07"
          ]
        }
      ]
    },
    "questions": [
      {
        "id": "cbiw.01",
        "text": "Истощает ли вас работа эмоционально?",
        "required": true,
        "responseAnchors": [
          "В очень малой степени",
          "В малой степени",
          "В некоторой степени",
          "В высокой степени",
          "В очень высокой степени"
        ]
      },
      {
        "id": "cbiw.02",
        "text": "Чувствуете ли вы выгорание из-за своей работы?",
        "required": true,
        "responseAnchors": [
          "В очень малой степени",
          "В малой степени",
          "В некоторой степени",
          "В высокой степени",
          "В очень высокой степени"
        ]
      },
      {
        "id": "cbiw.03",
        "text": "Вызывает ли ваша работа у вас разочарование?",
        "required": true,
        "responseAnchors": [
          "В очень малой степени",
          "В малой степени",
          "В некоторой степени",
          "В высокой степени",
          "В очень высокой степени"
        ]
      },
      {
        "id": "cbiw.04",
        "text": "Чувствуете ли вы себя без сил к концу рабочего дня?",
        "required": true
      },
      {
        "id": "cbiw.05",
        "text": "Чувствуете ли вы по утрам истощение при мысли о предстоящем рабочем дне?",
        "required": true
      },
      {
        "id": "cbiw.06",
        "text": "Чувствуете ли вы, что каждый час работы утомляет вас?",
        "required": true
      },
      {
        "id": "cbiw.07",
        "text": "Хватает ли вам сил на семью и друзей в свободное время?",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:0a24f97a00c53b61d733602a1dc216bed19fe44e85ae50964e2b48b9abd2a870"
  },
  {
    "id": "9d2130f7-638c-48a8-8eb9-b0baa07526b4",
    "key": "cbi-client",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-20261212-v1-unvalidated",
    "timeframe": "general",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Выгорание при работе с клиентами (CBI Client)",
    "source": {
      "title": "Copenhagen Burnout Inventory (CBI): Client-Related Burnout",
      "url": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
      "permission": "free-commercial-and-noncommercial-with-clear-attribution-nfa",
      "citation": "Borritz M et al. Burnout among employees in human service work: design and baseline findings of the PUMA study. Scand J Public Health. 2006;34:49–58.",
      "reviewedAt": "2026-10-08",
      "interpretation": "Self-reported symptoms; not a diagnosis. Interpretation requires context.",
      "scoringUrl": "https://nfa.dk/media/a4wheblj/cbi-scales.pdf",
      "permissionUrl": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
      "originalCitation": "Kristensen, T. S., Borritz, M., Villadsen, E., & Christensen, K. B. (2005). The Copenhagen Burnout Inventory: A new tool for the assessment of burnout. Work & Stress, 19(3), 192–207. https://doi.org/10.1080/02678370500297720",
      "permissionEvidenceUrl": "https://github.com/stmueller/OpenScales/blob/3b312c572ac2f43d9c36be02db394b7b3a051e81/scales/openscales/CBI/CBI.osd",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Русский редакционный перевод Holistic House. Независимая психометрическая валидация данной редакции не подтверждена. Результат описывает самоотчёт в указанном рабочем контексте.",
      "translationBasis": "Exact registered English item order, degree/frequency response groups, and numeric scoring. Existing Holistic House editorial draft reviewed against each corresponding item.",
      "translationSourceDefinitionId": "a5cf2148-cec2-5f6a-a91b-0e1427e7cb17",
      "translationSourceContentHash": "sha256:0365a10d247c864ade245ed1b2a34f0ac545156eb514d13b5bad66566ce6e616"
    },
    "answerScale": {
      "min": 0,
      "max": 4
    },
    "responseAnchors": [
      "Никогда или почти никогда",
      "Редко",
      "Иногда",
      "Часто",
      "Всегда"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.cbi_client.total",
          "method": "mean",
          "items": [
            "cbic.01",
            "cbic.02",
            "cbic.03",
            "cbic.04",
            "cbic.05",
            "cbic.06"
          ],
          "min": 0,
          "max": 100,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Copenhagen Burnout Inventory (CBI): Client-Related Burnout",
          "direction": "lower-reported-difficulty",
          "multiplier": 25
        }
      ]
    },
    "questions": [
      {
        "id": "cbic.01",
        "text": "Трудно ли вам работать с клиентами?",
        "required": true,
        "responseAnchors": [
          "В очень малой степени",
          "В малой степени",
          "В некоторой степени",
          "В высокой степени",
          "В очень высокой степени"
        ]
      },
      {
        "id": "cbic.02",
        "text": "Вызывает ли работа с клиентами у вас разочарование?",
        "required": true,
        "responseAnchors": [
          "В очень малой степени",
          "В малой степени",
          "В некоторой степени",
          "В высокой степени",
          "В очень высокой степени"
        ]
      },
      {
        "id": "cbic.03",
        "text": "Истощает ли работа с клиентами ваши силы?",
        "required": true,
        "responseAnchors": [
          "В очень малой степени",
          "В малой степени",
          "В некоторой степени",
          "В высокой степени",
          "В очень высокой степени"
        ]
      },
      {
        "id": "cbic.04",
        "text": "Чувствуете ли вы, что отдаёте больше, чем получаете взамен, когда работаете с клиентами?",
        "required": true,
        "responseAnchors": [
          "В очень малой степени",
          "В малой степени",
          "В некоторой степени",
          "В высокой степени",
          "В очень высокой степени"
        ]
      },
      {
        "id": "cbic.05",
        "text": "Устаёте ли вы от работы с клиентами?",
        "required": true
      },
      {
        "id": "cbic.06",
        "text": "Задумываетесь ли вы иногда, как долго сможете продолжать работать с клиентами?",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:b9080d7076d1d42bdfc020cc890ffdb17808990df1749c7a44d0fdad7d9a58f3"
  }
])
