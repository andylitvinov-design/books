// Source-reviewed forms: original public-domain IPC, and the published Brief MAIA-2 selection.
// Keep these versioned definitions immutable; no clinical cutoffs or total profile score.
import { deepFreeze } from '../../lib/assessments/contracts.js'
export const V13_ADDITIONAL_DEFINITIONS = deepFreeze([
  {
    "id": "7b4be9f3-7473-59e1-9d82-39aff2d669ac",
    "key": "ipip-ipc-32",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-v1",
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "IPIP Interpersonal Circumplex — full 32-item profile",
    "source": {
      "title": "Markey and Markey (2009) IPIP-IPC original survey and octant keys",
      "url": "https://ipip.ori.org/newIPIP-IPCScoringKey.htm",
      "scoringUrl": "https://ipip.ori.org/newIPIP-IPCScoringKey.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "permission": "Original IPIP source items and scoring keys are public domain and permit commercial website administration; third-party proprietary NEO-PI-R or copyrighted IIP instruments are NOT reproduced.",
      "citation": "Markey, P. M., & Markey, C. N. (2009). A brief assessment of the interpersonal circumplex: The IPIP-IPC. Assessment, 16, 352–361.",
      "reviewedAt": "2026-10-14",
      "interpretation": "Published IPIP-IPC original English interpersonal-behavior items; eight non-normative octant means. Not a clinical Inventory of Interpersonal Problems, therapy diagnosis or ranking."
    },
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Very Inaccurate",
      "Moderately Inaccurate",
      "Neither Accurate nor Inaccurate",
      "Moderately Accurate",
      "Very Accurate"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipipc.pa",
          "method": "mean",
          "items": [
            "ipc.06",
            "ipc.14",
            "ipc.22",
            "ipc.30"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "trait",
          "sourceConstruct": "Assured-Dominant (PA)",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.ipipipc.bc",
          "method": "mean",
          "items": [
            "ipc.07",
            "ipc.15",
            "ipc.23",
            "ipc.31"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "trait",
          "sourceConstruct": "Arrogant-Calculating (BC)",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.ipipipc.de",
          "method": "mean",
          "items": [
            "ipc.08",
            "ipc.16",
            "ipc.24",
            "ipc.32"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "trait",
          "sourceConstruct": "Cold-Hearted (DE)",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.ipipipc.fg",
          "method": "mean",
          "items": [
            "ipc.01",
            "ipc.09",
            "ipc.17",
            "ipc.25"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "trait",
          "sourceConstruct": "Aloof-Introverted (FG)",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.ipipipc.hi",
          "method": "mean",
          "items": [
            "ipc.02",
            "ipc.10",
            "ipc.18",
            "ipc.26"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "trait",
          "sourceConstruct": "Unassured-Submissive (HI)",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.ipipipc.jk",
          "method": "mean",
          "items": [
            "ipc.03",
            "ipc.11",
            "ipc.19",
            "ipc.27"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "trait",
          "sourceConstruct": "Unassuming-Ingenuous (JK)",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.ipipipc.lm",
          "method": "mean",
          "items": [
            "ipc.04",
            "ipc.12",
            "ipc.20",
            "ipc.28"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "trait",
          "sourceConstruct": "Warm-Agreeable (LM)",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.ipipipc.no",
          "method": "mean",
          "items": [
            "ipc.05",
            "ipc.13",
            "ipc.21",
            "ipc.29"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "trait",
          "sourceConstruct": "Gregarious-Extraverted (NO)",
          "direction": "non-normative",
          "reverseItems": []
        }
      ]
    },
    "questions": [
      {
        "id": "ipc.01",
        "text": "Am quiet around strangers",
        "required": true
      },
      {
        "id": "ipc.02",
        "text": "Speak softly",
        "required": true
      },
      {
        "id": "ipc.03",
        "text": "Tolerate a lot from others",
        "required": true
      },
      {
        "id": "ipc.04",
        "text": "Am interested in people",
        "required": true
      },
      {
        "id": "ipc.05",
        "text": "Feel comfortable around people",
        "required": true
      },
      {
        "id": "ipc.06",
        "text": "Demand to be the center of interest",
        "required": true
      },
      {
        "id": "ipc.07",
        "text": "Cut others to pieces",
        "required": true
      },
      {
        "id": "ipc.08",
        "text": "Believe people should fend for themselves",
        "required": true
      },
      {
        "id": "ipc.09",
        "text": "Am a very private person",
        "required": true
      },
      {
        "id": "ipc.10",
        "text": "Let others finish what they are saying",
        "required": true
      },
      {
        "id": "ipc.11",
        "text": "Take things as they come",
        "required": true
      },
      {
        "id": "ipc.12",
        "text": "Reassure others",
        "required": true
      },
      {
        "id": "ipc.13",
        "text": "Start conversations",
        "required": true
      },
      {
        "id": "ipc.14",
        "text": "Do most of the talking",
        "required": true
      },
      {
        "id": "ipc.15",
        "text": "Contradict others",
        "required": true
      },
      {
        "id": "ipc.16",
        "text": "Don't fall for sob-stories",
        "required": true
      },
      {
        "id": "ipc.17",
        "text": "Don't talk a lot",
        "required": true
      },
      {
        "id": "ipc.18",
        "text": "Seldom toot my own horn",
        "required": true
      },
      {
        "id": "ipc.19",
        "text": "Think of others first",
        "required": true
      },
      {
        "id": "ipc.20",
        "text": "Inquire about others' well-being",
        "required": true
      },
      {
        "id": "ipc.21",
        "text": "Talk to a lot of different people at parties",
        "required": true
      },
      {
        "id": "ipc.22",
        "text": "Speak loudly",
        "required": true
      },
      {
        "id": "ipc.23",
        "text": "Snap at people",
        "required": true
      },
      {
        "id": "ipc.24",
        "text": "Don't put a lot of thought into things",
        "required": true
      },
      {
        "id": "ipc.25",
        "text": "Have little to say",
        "required": true
      },
      {
        "id": "ipc.26",
        "text": "Dislike being the center of attention",
        "required": true
      },
      {
        "id": "ipc.27",
        "text": "Seldom stretch the truth",
        "required": true
      },
      {
        "id": "ipc.28",
        "text": "Get along well with others",
        "required": true
      },
      {
        "id": "ipc.29",
        "text": "Love large parties",
        "required": true
      },
      {
        "id": "ipc.30",
        "text": "Demand attention",
        "required": true
      },
      {
        "id": "ipc.31",
        "text": "Have a sharp tongue",
        "required": true
      },
      {
        "id": "ipc.32",
        "text": "Am not interested in other people's problems",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:a26750f12dabfba9f5b74ea815c56b75982e8cfac3c11d49d288b670935cb68a"
  },
  {
    "id": "a4b6a1c9-78de-4c57-a98b-52dd2e9f8190",
    "key": "brief-maia-2",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "original-en-2018-items-2023-selection-v1",
    "timeframe": "general-daily-life",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Brief Multidimensional Assessment of Interoceptive Awareness, version 2 (24 items)",
    "source": {
      "title": "Rogowska, Tataruch & Klimowska (2023), Brief MAIA-2; original English items from UCSF MAIA-2 (2018)",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10693589/",
      "scoringUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10693589/#Tab4",
      "permissionUrl": "https://osher.ucsf.edu/sites/osher.ucsf.edu/files/inline-files/MAIA2%202018.05.27.pdf",
      "permission": "MAIA ©2018 University of California San Francisco; official permission terms permit use without charge or written permission, require attribution and identify modifications. Published 2023 selection article CC BY 4.0. No new item modifications or translations. Reproduces the published selection from the original English MAIA-2; no claim of independently validated English short-form administration.",
      "citation": "Mehling WE et al. (2018). PLoS ONE 13(12): e0208034. doi:10.1371/journal.pone.0208034. Rogowska AM, Tataruch R, Klimowska K (2023). Scientific Reports 13:21270. doi:10.1038/s41598-023-48536-0.",
      "reviewedAt": "2026-12-05",
      "interpretation": "Eight separate descriptive subscale sums (0–15), following the ranges in Table 4 of the 2023 study; original item IDs per Table 3, reverse items 6,9,10,11,12,15 as in UCSF key. A sum is three times the corresponding three-item mean. No overall score, percentile, clinical cutoff, or objective interoception accuracy. Short form studied in a Polish nonclinical sample; Noticing reliability was below .70. English selected items are not a newly validated adaptation."
    },
    "answerScale": {
      "min": 0,
      "max": 5
    },
    "responseAnchors": [
      "Never",
      "1",
      "2",
      "3",
      "4",
      "Always"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "trait.brief_maia2.noticing",
          "method": "sum",
          "items": [
            "brief-maia2.02",
            "brief-maia2.03",
            "brief-maia2.04"
          ],
          "min": 0,
          "max": 15,
          "dimensionClass": "trait",
          "sourceConstruct": "Noticing",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.brief_maia2.not_distracting",
          "method": "sum",
          "items": [
            "brief-maia2.06",
            "brief-maia2.09",
            "brief-maia2.10"
          ],
          "min": 0,
          "max": 15,
          "dimensionClass": "trait",
          "sourceConstruct": "Not-Distracting",
          "direction": "non-normative",
          "reverseItems": [
            "brief-maia2.06",
            "brief-maia2.09",
            "brief-maia2.10"
          ]
        },
        {
          "key": "trait.brief_maia2.not_worrying",
          "method": "sum",
          "items": [
            "brief-maia2.11",
            "brief-maia2.12",
            "brief-maia2.15"
          ],
          "min": 0,
          "max": 15,
          "dimensionClass": "trait",
          "sourceConstruct": "Not-Worrying",
          "direction": "non-normative",
          "reverseItems": [
            "brief-maia2.11",
            "brief-maia2.12",
            "brief-maia2.15"
          ]
        },
        {
          "key": "trait.brief_maia2.attention_regulation",
          "method": "sum",
          "items": [
            "brief-maia2.17",
            "brief-maia2.19",
            "brief-maia2.20"
          ],
          "min": 0,
          "max": 15,
          "dimensionClass": "trait",
          "sourceConstruct": "Attention Regulation",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.brief_maia2.emotional_awareness",
          "method": "sum",
          "items": [
            "brief-maia2.25",
            "brief-maia2.26",
            "brief-maia2.27"
          ],
          "min": 0,
          "max": 15,
          "dimensionClass": "trait",
          "sourceConstruct": "Emotional Awareness",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.brief_maia2.self_regulation",
          "method": "sum",
          "items": [
            "brief-maia2.29",
            "brief-maia2.30",
            "brief-maia2.31"
          ],
          "min": 0,
          "max": 15,
          "dimensionClass": "trait",
          "sourceConstruct": "Self-Regulation",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.brief_maia2.body_listening",
          "method": "sum",
          "items": [
            "brief-maia2.32",
            "brief-maia2.33",
            "brief-maia2.34"
          ],
          "min": 0,
          "max": 15,
          "dimensionClass": "trait",
          "sourceConstruct": "Body Listening",
          "direction": "non-normative",
          "reverseItems": []
        },
        {
          "key": "trait.brief_maia2.trusting",
          "method": "sum",
          "items": [
            "brief-maia2.35",
            "brief-maia2.36",
            "brief-maia2.37"
          ],
          "min": 0,
          "max": 15,
          "dimensionClass": "trait",
          "sourceConstruct": "Trusting",
          "direction": "non-normative",
          "reverseItems": []
        }
      ]
    },
    "questions": [
      {
        "id": "brief-maia2.02",
        "text": "I notice when I am uncomfortable in my body.",
        "required": true
      },
      {
        "id": "brief-maia2.03",
        "text": "I notice where in my body I am comfortable.",
        "required": true
      },
      {
        "id": "brief-maia2.04",
        "text": "I notice changes in my breathing, such as whether it slows down or speeds up.",
        "required": true
      },
      {
        "id": "brief-maia2.06",
        "text": "I distract myself from sensations of discomfort.",
        "required": true
      },
      {
        "id": "brief-maia2.09",
        "text": "I push feelings of discomfort away by focusing on something",
        "required": true
      },
      {
        "id": "brief-maia2.10",
        "text": "When I feel unpleasant body sensations, I occupy myself with something else so I don’t have to feel them.",
        "required": true
      },
      {
        "id": "brief-maia2.11",
        "text": "When I feel physical pain, I become upset.",
        "required": true
      },
      {
        "id": "brief-maia2.12",
        "text": "I start to worry that something is wrong if I feel any discomfort.",
        "required": true
      },
      {
        "id": "brief-maia2.15",
        "text": "When I am in discomfort or pain I can’t get it out of my mind",
        "required": true
      },
      {
        "id": "brief-maia2.17",
        "text": "I can maintain awareness of my inner bodily sensations even when there is a lot going on around me.",
        "required": true
      },
      {
        "id": "brief-maia2.19",
        "text": "I can return awareness to my body if I am distracted.",
        "required": true
      },
      {
        "id": "brief-maia2.20",
        "text": "I can refocus my attention from thinking to sensing my body.",
        "required": true
      },
      {
        "id": "brief-maia2.25",
        "text": "I notice that my body feels different after a peaceful experience.",
        "required": true
      },
      {
        "id": "brief-maia2.26",
        "text": "I notice that my breathing becomes free and easy when I feel comfortable.",
        "required": true
      },
      {
        "id": "brief-maia2.27",
        "text": "I notice how my body changes when I feel happy / joyful.",
        "required": true
      },
      {
        "id": "brief-maia2.29",
        "text": "When I bring awareness to my body I feel a sense of calm.",
        "required": true
      },
      {
        "id": "brief-maia2.30",
        "text": "I can use my breath to reduce tension.",
        "required": true
      },
      {
        "id": "brief-maia2.31",
        "text": "When I am caught up in thoughts, I can calm my mind by focusing on my body/breathing.",
        "required": true
      },
      {
        "id": "brief-maia2.32",
        "text": "I listen for information from my body about my emotional state.",
        "required": true
      },
      {
        "id": "brief-maia2.33",
        "text": "When I am upset, I take time to explore how my body feels.",
        "required": true
      },
      {
        "id": "brief-maia2.34",
        "text": "I listen to my body to inform me about what to do.",
        "required": true
      },
      {
        "id": "brief-maia2.35",
        "text": "I am at home in my body.",
        "required": true
      },
      {
        "id": "brief-maia2.36",
        "text": "I feel my body is a safe place.",
        "required": true
      },
      {
        "id": "brief-maia2.37",
        "text": "I trust my body sensations.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:d71fbd1aa17fb30ec4481dd81b51114255931f1618c9c4a5e7887b9cec0d0e22"
  }
])
export const V13_ADDITIONAL_INTERPRETATION_ROWS = deepFreeze([
  [
    "ipip-ipc-32",
    "personality",
    "Compare the eight tendencies as a contextual profile; no octant is inherently healthy or pathological.",
    "Сравните восемь стилей общения с учётом ситуации; ни один не считается болезненным или идеальным."
  ],
  [
    "brief-maia-2",
    "personality",
    "Explore the eight aspects separately in ordinary situations. Do not use self-reported awareness to diagnose medical or psychological conditions.",
    "Исследуйте восемь аспектов отдельно в повседневных ситуациях. Самооценка не определяет медицинские или психологические диагнозы."
  ]
])
export const V13_ADDITIONAL_DIMENSION_ROWS = deepFreeze([
  [
    "ipip-ipc-32",
    "trait.ipipipc.pa",
    "personality",
    "Assertive-leading style",
    "Уверенно-ведущий стиль",
    "Notice when taking the lead supports collaboration and when shared decisions work better.",
    "Отметьте, когда инициатива помогает группе, а когда полезно разделить решения."
  ],
  [
    "ipip-ipc-32",
    "trait.ipipipc.bc",
    "personality",
    "Confrontational style",
    "Спорящий стиль общения",
    "Observe how disagreement is expressed and whether respect stays intact.",
    "Замечайте, как выражается несогласие и сохраняется ли уважение."
  ],
  [
    "ipip-ipc-32",
    "trait.ipipipc.de",
    "personality",
    "Interpersonal distance",
    "Межличностная дистанция",
    "Notice when emotional distance protects you and when it limits connection.",
    "Отметьте, когда дистанция помогает, а когда мешает общению."
  ],
  [
    "ipip-ipc-32",
    "trait.ipipipc.fg",
    "personality",
    "Reserved style",
    "Сдержанный стиль общения",
    "Compare settings where privacy feels natural with those that invite contact.",
    "Сравните условия комфортного уединения и открытого контакта."
  ],
  [
    "ipip-ipc-32",
    "trait.ipipipc.hi",
    "personality",
    "Yielding style",
    "Уступчивый стиль общения",
    "Notice when listening feels freely chosen and when your own voice deserves space.",
    "Замечайте, когда внимательное слушание добровольно и когда важно высказаться самому."
  ],
  [
    "ipip-ipc-32",
    "trait.ipipipc.jk",
    "personality",
    "Unassuming-supportive style",
    "Ненавязчиво-поддерживающий стиль",
    "Reflect on giving others space while making room for your own needs.",
    "Замечайте, как заботиться о других, сохраняя место своим потребностям."
  ],
  [
    "ipip-ipc-32",
    "trait.ipipipc.lm",
    "personality",
    "Warm and agreeable style",
    "Тёплый и доброжелательный стиль",
    "Notice the kinds of warmth that support mutuality without overextending.",
    "Отмечайте проявления тепла без необходимости угождать всем."
  ],
  [
    "ipip-ipc-32",
    "trait.ipipipc.no",
    "personality",
    "Sociable-engaging style",
    "Общительный инициативный стиль",
    "Observe when starting conversations energizes you and when you prefer quiet.",
    "Понаблюдайте, когда общение придаёт сил, а когда нужен покой."
  ],
  [
    "brief-maia-2",
    "trait.brief_maia2.noticing",
    "personality",
    "Noticing",
    "Замечание ощущений",
    "Notice how you recognize comfortable and uncomfortable sensations without forcing attention.",
    "Замечайте комфортные и неприятные ощущения без принуждения себя к концентрации."
  ],
  [
    "brief-maia-2",
    "trait.brief_maia2.not_distracting",
    "personality",
    "Not-Distracting",
    "Отсутствие отвлечения",
    "Observe when shifting attention helps and when it makes a bodily signal harder to notice.",
    "Отмечайте, когда отвлечение помогает, а когда мешает замечать телесный сигнал."
  ],
  [
    "brief-maia-2",
    "trait.brief_maia2.not_worrying",
    "personality",
    "Not-Worrying",
    "Отсутствие беспокойства",
    "Explore the difference between a sensation and worry about it; seek medical care for concerning symptoms.",
    "Различайте ощущение и тревогу о нём; при беспокоящих симптомах обращайтесь за медицинской помощью."
  ],
  [
    "brief-maia-2",
    "trait.brief_maia2.attention_regulation",
    "personality",
    "Attention Regulation",
    "Регуляция внимания",
    "Experiment with gentle choices about where to direct attention without requiring prolonged body focus.",
    "Исследуйте возможность мягко выбирать направление внимания, не заставляя себя долго сосредоточиваться на теле."
  ],
  [
    "brief-maia-2",
    "trait.brief_maia2.emotional_awareness",
    "personality",
    "Emotional Awareness",
    "Эмоциональная осознанность",
    "Compare everyday emotional situations and bodily experiences without inferring a cause of symptoms.",
    "Сопоставляйте повседневные эмоции и телесные ощущения, не выводя из этого причину симптомов."
  ],
  [
    "brief-maia-2",
    "trait.brief_maia2.self_regulation",
    "personality",
    "Self-Regulation",
    "Саморегуляция",
    "Choose a comfortable method of settling attention; stop any exercise that increases discomfort.",
    "Выбирайте комфортный способ успокоения внимания; прекращайте упражнение, если дискомфорт усиливается."
  ],
  [
    "brief-maia-2",
    "trait.brief_maia2.body_listening",
    "personality",
    "Body Listening",
    "Слушание тела",
    "Notice information from sensations while considering other evidence and practical needs.",
    "Учитывайте телесные ощущения вместе с другими сведениями и практическими потребностями."
  ],
  [
    "brief-maia-2",
    "trait.brief_maia2.trusting",
    "personality",
    "Trusting",
    "Доверие телу",
    "Explore situations where bodily experience feels safe; no score requires trusting a distressing sensation.",
    "Исследуйте ситуации, в которых телесный опыт воспринимается безопасно; балл не требует доверять тревожащему ощущению."
  ]
])

// Account-only opt-in; no starter recommendation or normative portrait aggregate.
export const V13_ADDITIONAL_CATALOG = deepFreeze([
  {
    "key": "ipip-ipc-32",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "baseline",
    "resultAxes": [
      "baseline"
    ],
    "topics": [
      "relationships",
      "personality"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "relationships"
    ],
    "questionCount": 32,
    "durationMinutes": 9,
    "testStyle": "professional",
    "testLength": "comprehensive",
    "suggestedRepeatDays": 90,
    "cooldownDays": 30,
    "startable": true,
    "access": "account",
    "rightsStatus": "cleared",
    "registrationRequired": true,
    "guestEligible": false,
    "starterEligible": false,
    "free": true,
    "explicitOptIn": true,
    "analysisAxes": [],
    "title": {
      "en": "IPIP-IPC — interpersonal styles",
      "ru": "IPIP-IPC — межличностные стили · EN",
      "es": "IPIP-IPC — estilos interpersonales · EN"
    },
    "description": {
      "en": "32 original English IPIP items; eight separate interpersonal-style means. Descriptive, not diagnostic.",
      "ru": "32 оригинальных английских вопроса; восемь отдельных шкал межличностного стиля. Не диагноз.",
      "es": "32 preguntas originales en inglés; ocho estilos interpersonales. No diagnóstico."
    }
  },
  {
    "key": "brief-maia-2",
    "version": "v1",
    "instrumentLocale": "en",
    "axis": "baseline",
    "resultAxes": [
      "baseline"
    ],
    "topics": [
      "body",
      "emotions",
      "personality"
    ],
    "moodAffinities": [],
    "categoryAffinities": [
      "emotions",
      "other"
    ],
    "questionCount": 24,
    "durationMinutes": 7,
    "testStyle": "professional",
    "testLength": "comprehensive",
    "suggestedRepeatDays": 90,
    "cooldownDays": 30,
    "startable": true,
    "access": "account",
    "rightsStatus": "cleared",
    "registrationRequired": true,
    "guestEligible": false,
    "starterEligible": false,
    "free": true,
    "explicitOptIn": true,
    "analysisAxes": [],
    "title": {
      "en": "Brief MAIA-2 — body awareness",
      "ru": "Brief MAIA-2 — телесная осознанность · EN",
      "es": "Brief MAIA-2 — conciencia corporal · EN"
    },
    "description": {
      "en": "24 original English MAIA-2 items selected in the 2023 study; eight descriptive subscales. The short selection was studied in Polish; English short-form equivalence is not established.",
      "ru": "24 оригинальных английских вопроса MAIA-2 по сокращённому набору 2023 года; восемь шкал. Исследование краткой формы проведено на польском языке; эквивалентность английской краткой формы не установлена.",
      "es": "24 preguntas originales en inglés de MAIA-2, selección de 2023; ocho escalas descriptivas. La forma breve se estudió en polaco; no se ha establecido equivalencia en inglés."
    }
  }
])
