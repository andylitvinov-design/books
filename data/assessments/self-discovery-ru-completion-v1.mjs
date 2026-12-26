// Separate immutable editorial Russian editions. English definitions and prior receipts stay unchanged.
import {deepFreeze} from '../../lib/assessments/contracts.js'

export const SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS=deepFreeze([
  {
    "id": "c41c2fff-d4d2-8101-a914-6d31669a5ffc",
    "key": "k6",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-20261214-v1-unvalidated",
    "timeframe": "past-30-days",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Психологический дистресс (K6)",
    "source": {
      "title": "Kessler Psychological Distress Scale (K6)",
      "url": "https://rckessler.scholars.harvard.edu/k10-and-k6-scales",
      "permission": "Author permits free use, unrestricted translations, and new translations without prior approval; cite original paper and retain copyright.",
      "retrievedAt": "2026-10-05",
      "copyright": "Copyright © Ronald C. Kessler, PhD. All rights reserved.",
      "citation": "Kessler RC et al. Screening for serious mental illness in the general population. Arch Gen Psychiatry. 2003;60(2):184–189.",
      "permissionEvidenceUrls": [
        "https://rckessler.scholars.harvard.edu/k10-and-k6-scales",
        "https://rckessler.scholars.harvard.edu/sites/g/files/omnuum8166/files/2026-03/Scoring_K6_K10.pdf"
      ],
      "translationSourceDefinitionId": "531f52bf-39df-4149-a0e1-03b89f90aa85",
      "translationSourceContentHash": "sha256:1cdfc9c4f7b67fa0218062a1393b51aa89154f1ef50e3bd02b44336379445f46",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Редакционный перевод Holistic House. Психометрическая валидация этой русской редакции не проведена. Результат описывает ответы и не является диагнозом.",
      "translationBasis": "Russian text from the existing project review, checked item by item against the exact registered English edition. Same timeframe, item order, response coding, reverse items, subscales and scoring. AI-assisted editorial review; no human cognitive interviews or psychometric validation claimed.",
      "translationReviewedAt": "2026-12-14"
    },
    "answerScale": {
      "min": 0,
      "max": 4
    },
    "responseAnchors": [
      "Ни разу",
      "Небольшую часть времени",
      "Некоторую часть времени",
      "Большую часть времени",
      "Всё время"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "symptoms.k6.total",
          "method": "sum",
          "items": [
            "k6.01",
            "k6.02",
            "k6.03",
            "k6.04",
            "k6.05",
            "k6.06"
          ],
          "min": 0,
          "max": 24,
          "dimensionClass": "symptoms",
          "sourceConstruct": "Non-specific psychological distress"
        }
      ]
    },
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
    "optionalContext": [],
    "suggestedRepeatDays": 30,
    "instructions": "Следующие вопросы относятся к последним 30 дням. Для каждого состояния укажите, как часто вы его испытывали.",
    "contentHash": "sha256:00c39192f6390c1cd1c617a9026226742b3aaf05620c964e5568c311a06d29ea"
  },
  {
    "id": "c3e7a18f-dc3e-82ed-adde-19315703f3f6",
    "key": "mspss",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-20261214-v1-unvalidated",
    "timeframe": "general",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Воспринимаемая социальная поддержка (MSPSS)",
    "source": {
      "title": "Multidimensional Scale of Perceived Social Support (MSPSS)",
      "url": "https://gzimet.wixsite.com/mspss",
      "permission": "Author website says free to use with citation, with no noncommercial limit or mandatory translation approval stated. This is an independent project translation, not the wording of a separately published Russian validation. Optional generic letter is research-specific and must not be misdescribed as a commercial letter.",
      "retrievedAt": "2026-10-06",
      "citation": "Zimet GD, Dahlem NW, Zimet SG, Farley GK. Journal of Personality Assessment. 1988;52:30-41.",
      "permissionEvidenceUrls": [
        "https://gzimet.wixsite.com/mspss",
        "https://gzimet.wixsite.com/mspss/about-us",
        "https://12fab08f-d2d3-ce70-6d1a-9d3fa0d8a67b.filesusr.com/ugd/5119f9_2f88fadcd382463daf5821e8af94a865.pdf"
      ],
      "translationSourceDefinitionId": "dad93d2a-d4b3-570c-baa1-f509e854a542",
      "translationSourceContentHash": "sha256:8be799e2ccc49824968be3f56cd9200cd881a2c19276754b4bc7c85c025a8fbc",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Редакционный перевод Holistic House. Психометрическая валидация этой русской редакции не проведена. Результат описывает ответы и не является диагнозом.",
      "translationBasis": "Russian text from the existing project review, checked item by item against the exact registered English edition. Same timeframe, item order, response coding, reverse items, subscales and scoring. AI-assisted editorial review; no human cognitive interviews or psychometric validation claimed.",
      "translationReviewedAt": "2026-12-14"
    },
    "answerScale": {
      "min": 1,
      "max": 7
    },
    "responseAnchors": [
      "Совершенно не согласен(-на)",
      "В значительной степени не согласен(-на)",
      "Скорее не согласен(-на)",
      "Ни согласен(-на), ни не согласен(-на)",
      "Скорее согласен(-на)",
      "В значительной степени согласен(-на)",
      "Полностью согласен(-на)"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.mspss.significant_other",
          "method": "mean",
          "items": [
            "mspss.01",
            "mspss.02",
            "mspss.05",
            "mspss.10"
          ],
          "min": 1,
          "max": 7,
          "dimensionClass": "resources",
          "sourceConstruct": "Significant-other support",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.mspss.family",
          "method": "mean",
          "items": [
            "mspss.03",
            "mspss.04",
            "mspss.08",
            "mspss.11"
          ],
          "min": 1,
          "max": 7,
          "dimensionClass": "resources",
          "sourceConstruct": "Family support",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.mspss.friends",
          "method": "mean",
          "items": [
            "mspss.06",
            "mspss.07",
            "mspss.09",
            "mspss.12"
          ],
          "min": 1,
          "max": 7,
          "dimensionClass": "resources",
          "sourceConstruct": "Friends support",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.mspss.overall",
          "method": "mean",
          "items": [
            "mspss.01",
            "mspss.02",
            "mspss.03",
            "mspss.04",
            "mspss.05",
            "mspss.06",
            "mspss.07",
            "mspss.08",
            "mspss.09",
            "mspss.10",
            "mspss.11",
            "mspss.12"
          ],
          "min": 1,
          "max": 7,
          "dimensionClass": "resources",
          "sourceConstruct": "Overall perceived social support",
          "direction": "higher-reported-resource"
        }
      ]
    },
    "questions": [
      {
        "id": "mspss.01",
        "text": "В моей жизни есть особенный для меня человек, который рядом, когда мне нужна помощь.",
        "required": true
      },
      {
        "id": "mspss.02",
        "text": "Есть особенный для меня человек, с которым я могу поделиться радостью и печалью.",
        "required": true
      },
      {
        "id": "mspss.03",
        "text": "Моя семья действительно старается мне помочь.",
        "required": true
      },
      {
        "id": "mspss.04",
        "text": "Я получаю от семьи эмоциональную помощь и поддержку, которые мне нужны.",
        "required": true
      },
      {
        "id": "mspss.05",
        "text": "В моей жизни есть особенный для меня человек, у которого я нахожу настоящее утешение.",
        "required": true
      },
      {
        "id": "mspss.06",
        "text": "Мои друзья действительно стараются мне помочь.",
        "required": true
      },
      {
        "id": "mspss.07",
        "text": "Я могу рассчитывать на друзей, когда что-то идёт не так.",
        "required": true
      },
      {
        "id": "mspss.08",
        "text": "Я могу обсуждать свои проблемы с семьёй.",
        "required": true
      },
      {
        "id": "mspss.09",
        "text": "У меня есть друзья, с которыми я могу поделиться радостью и печалью.",
        "required": true
      },
      {
        "id": "mspss.10",
        "text": "В моей жизни есть особенный для меня человек, которому небезразличны мои чувства.",
        "required": true
      },
      {
        "id": "mspss.11",
        "text": "Моя семья готова помочь мне принимать решения.",
        "required": true
      },
      {
        "id": "mspss.12",
        "text": "Я могу обсуждать свои проблемы с друзьями.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": 30,
    "instructions": "Прочитайте каждое утверждение и укажите, насколько вы с ним согласны.",
    "contentHash": "sha256:6ffeec3df755e2f9fd305306c51f3734ca8d626ce089e05ba7a23059127225ff"
  },
  {
    "id": "290e47bd-7a0e-84bb-a5ef-92cf2e87faf6",
    "key": "scs-sf",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-20261214-v1-unvalidated",
    "timeframe": "general",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Самосострадание (SCS-SF)",
    "source": {
      "title": "Self-Compassion Scale Short Form (SCS-SF)",
      "url": "https://self-compassion.org/wp-content/uploads/2021/03/SCS-SF-information.pdf",
      "scoringUrl": "https://self-compassion.org/wp-content/uploads/2021/03/SCS-SF-information.pdf#page=3",
      "permissionUrl": "https://self-compassion.org/wp-content/uploads/2021/03/SCS-SF-information.pdf#page=1",
      "permission": "Signed sheet grants any-purpose use and translation. Page 4 calls bifactor ESEM strongly recommended for validation; author FAQ makes the recommendation conditional on planned validation for publication. It is not prior approval or a new-study prerequisite for labelled editorial use.",
      "citation": "Raes, F., Pommier, E., Neff, K. D., & Van Gucht, D. (2011). Construction and factorial validation of a short form of the Self-Compassion Scale. Clinical Psychology & Psychotherapy, 18, 250–255.",
      "reviewedAt": "2026-10-12",
      "nonDiagnostic": true,
      "notes": "12-item short form. Total mean only; no unreliable short-form subscale reports, ad hoc clinical bands or claim of validated Russian norms.",
      "missingResponsePolicy": "All items required; incomplete forms have no score. This is a conservative product rule, not author-specified imputation.",
      "languageNote": "Редакционный перевод Holistic House. Психометрическая валидация этой русской редакции не проведена. Результат описывает ответы и не является диагнозом.",
      "permissionEvidenceUrls": [
        "https://self-compassion.org/wp-content/uploads/2021/03/SCS-SF-information.pdf",
        "https://self-compassion.org/faqs-for-researchers/"
      ],
      "translationSourceDefinitionId": "c2506513-5f3c-599f-a790-506411bc2c05",
      "translationSourceContentHash": "sha256:3275b6aaaa19c8f52a2f892ac94384626984d50f561f404fda9cbee3d912503f",
      "translationStatus": "hh-forward-translation-unvalidated",
      "translationBasis": "Russian text from the existing project review, checked item by item against the exact registered English edition. Same timeframe, item order, response coding, reverse items, subscales and scoring. AI-assisted editorial review; no human cognitive interviews or psychometric validation claimed.",
      "translationReviewedAt": "2026-12-14"
    },
    "instructions": "Как я обычно отношусь к себе в трудные моменты. Внимательно прочитайте каждое утверждение и укажите, как часто вы поступаете описанным образом.",
    "answerScale": {
      "min": 1,
      "max": 5
    },
    "responseAnchors": [
      "Почти никогда",
      "2",
      "3",
      "4",
      "Почти всегда"
    ],
    "scoring": {
      "dimensions": [
        {
          "key": "resources.scs_sf.total",
          "method": "mean",
          "items": [
            "scs_sf.01",
            "scs_sf.02",
            "scs_sf.03",
            "scs_sf.04",
            "scs_sf.05",
            "scs_sf.06",
            "scs_sf.07",
            "scs_sf.08",
            "scs_sf.09",
            "scs_sf.10",
            "scs_sf.11",
            "scs_sf.12"
          ],
          "reverseItems": [
            "scs_sf.01",
            "scs_sf.04",
            "scs_sf.08",
            "scs_sf.09",
            "scs_sf.11",
            "scs_sf.12"
          ],
          "min": 1,
          "max": 5,
          "dimensionClass": "resources",
          "sourceConstruct": "Self-compassion — total mean",
          "direction": "higher-reported-resource"
        }
      ]
    },
    "questions": [
      {
        "id": "scs_sf.01",
        "text": "Когда я терплю неудачу в чём-то важном для меня, меня целиком захватывает чувство собственной несостоятельности.",
        "required": true
      },
      {
        "id": "scs_sf.02",
        "text": "Я стараюсь с пониманием и терпением относиться к тем сторонам своей личности, которые мне не нравятся.",
        "required": true
      },
      {
        "id": "scs_sf.03",
        "text": "Когда происходит что-то болезненное для меня, я стараюсь взглянуть на ситуацию взвешенно.",
        "required": true
      },
      {
        "id": "scs_sf.04",
        "text": "Когда я подавлен(-а), мне обычно кажется, что большинство других людей, вероятно, счастливее меня.",
        "required": true
      },
      {
        "id": "scs_sf.05",
        "text": "Я стараюсь воспринимать свои неудачи как часть человеческого опыта.",
        "required": true
      },
      {
        "id": "scs_sf.06",
        "text": "Когда я переживаю очень трудный период, я проявляю к себе необходимую мне заботу и нежность.",
        "required": true
      },
      {
        "id": "scs_sf.07",
        "text": "Когда меня что-то расстраивает, я стараюсь сохранять эмоциональное равновесие.",
        "required": true
      },
      {
        "id": "scs_sf.08",
        "text": "Когда я терплю неудачу в чём-то важном для меня, мне обычно кажется, что я один(-на) в своей неудаче.",
        "required": true
      },
      {
        "id": "scs_sf.09",
        "text": "Когда я подавлен(-а), я склонен(-на) снова и снова думать обо всём, что не так, и зацикливаться на этом.",
        "required": true
      },
      {
        "id": "scs_sf.10",
        "text": "Когда я в чём-то чувствую свою несостоятельность, я стараюсь напомнить себе, что такое чувство знакомо большинству людей.",
        "required": true
      },
      {
        "id": "scs_sf.11",
        "text": "Я осуждаю собственные недостатки и проявления несостоятельности и отношусь к ним критически.",
        "required": true
      },
      {
        "id": "scs_sf.12",
        "text": "Я нетерпим(-а) и проявляю нетерпение к тем сторонам своей личности, которые мне не нравятся.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "contentHash": "sha256:c4afd69beee73dc40cd13fd8aab7883b5f328192fdffa62df760465e59347f62"
  },
  {
    "id": "33ea82c8-208f-8a09-a353-e43500ce1b61",
    "key": "brief-maia-2",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "hh-ru-20261214-v1-unvalidated",
    "timeframe": "general-daily-life",
    "scoringKey": "configured",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Осознавание телесных ощущений (Brief MAIA-2)",
    "source": {
      "title": "Rogowska, Tataruch & Klimowska (2023), Brief MAIA-2; original English items from UCSF MAIA-2 (2018)",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10693589/",
      "scoringUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10693589/#Tab4",
      "permissionUrl": "https://osher.ucsf.edu/sites/osher.ucsf.edu/files/inline-files/MAIA2%202018.05.27.pdf",
      "permission": "UCSF permits free use and modifications without written permission; attribution and modification disclosure apply. The text asks for a copy of new translations for its records, without requiring prior approval or a reply.",
      "citation": "Mehling WE et al. (2018). PLoS ONE 13(12): e0208034. doi:10.1371/journal.pone.0208034. Rogowska AM, Tataruch R, Klimowska K (2023). Scientific Reports 13:21270. doi:10.1038/s41598-023-48536-0.",
      "reviewedAt": "2026-12-05",
      "interpretation": "Eight separate descriptive sums (0–15) of the published 24-item selection. No overall score, percentile, clinical cutoff or objective interoception accuracy. Short form studied in a Polish nonclinical sample; the Russian editorial short form is not psychometrically validated.",
      "permissionEvidenceUrls": [
        "https://osher.ucsf.edu/research/maia",
        "https://osher.ucsf.edu/sites/osher.ucsf.edu/files/inline-files/MAIA2%202018.05.27.pdf",
        "https://www.nature.com/articles/s41598-023-48536-0"
      ],
      "translationSourceDefinitionId": "a4b6a1c9-78de-4c57-a98b-52dd2e9f8190",
      "translationSourceContentHash": "sha256:d71fbd1aa17fb30ec4481dd81b51114255931f1618c9c4a5e7887b9cec0d0e22",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Редакционный перевод Holistic House. Психометрическая валидация этой русской редакции не проведена. Результат описывает ответы и не является диагнозом.",
      "translationBasis": "Russian text from the existing project review, checked item by item against the exact registered English edition. Same timeframe, item order, response coding, reverse items, subscales and scoring. AI-assisted editorial review; no human cognitive interviews or psychometric validation claimed.",
      "translationReviewedAt": "2026-12-14",
      "copyright": "MAIA ©2018 University of California San Francisco.",
      "translationCopyForRecords": {
        "requested": true,
        "priorApprovalRequired": false,
        "sent": false,
        "contact": "Wolf.Mehling@ucsf.edu"
      }
    },
    "answerScale": {
      "min": 0,
      "max": 5
    },
    "responseAnchors": [
      "Никогда",
      "1",
      "2",
      "3",
      "4",
      "Всегда"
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
        "text": "Я замечаю, когда испытываю дискомфорт в своём теле.",
        "required": true
      },
      {
        "id": "brief-maia2.03",
        "text": "Я замечаю, в каких частях тела ощущаю комфорт.",
        "required": true
      },
      {
        "id": "brief-maia2.04",
        "text": "Я замечаю изменения своего дыхания, например когда оно замедляется или учащается.",
        "required": true
      },
      {
        "id": "brief-maia2.06",
        "text": "Я отвлекаю себя от ощущений дискомфорта.",
        "required": true
      },
      {
        "id": "brief-maia2.09",
        "text": "Я отстраняюсь от ощущений дискомфорта, сосредоточиваясь на чём-то.",
        "required": true
      },
      {
        "id": "brief-maia2.10",
        "text": "Когда я испытываю неприятные телесные ощущения, я занимаю себя чем-то другим, чтобы их не чувствовать.",
        "required": true
      },
      {
        "id": "brief-maia2.11",
        "text": "Когда я испытываю физическую боль, я расстраиваюсь.",
        "required": true
      },
      {
        "id": "brief-maia2.12",
        "text": "Если я ощущаю какой-либо дискомфорт, я начинаю тревожиться, что что-то не так.",
        "required": true
      },
      {
        "id": "brief-maia2.15",
        "text": "Когда я испытываю дискомфорт или боль, я не могу перестать об этом думать.",
        "required": true
      },
      {
        "id": "brief-maia2.17",
        "text": "Я могу сохранять осознанность внутренних телесных ощущений, даже когда вокруг многое происходит.",
        "required": true
      },
      {
        "id": "brief-maia2.19",
        "text": "Если я отвлекаюсь, я могу вернуть внимание к своему телу.",
        "required": true
      },
      {
        "id": "brief-maia2.20",
        "text": "Я могу переключить внимание с мыслей на ощущения своего тела.",
        "required": true
      },
      {
        "id": "brief-maia2.25",
        "text": "Я замечаю, что после спокойного переживания мои телесные ощущения меняются.",
        "required": true
      },
      {
        "id": "brief-maia2.26",
        "text": "Я замечаю, что, когда мне комфортно, дыхание становится свободным и лёгким.",
        "required": true
      },
      {
        "id": "brief-maia2.27",
        "text": "Я замечаю, как меняется моё тело, когда я испытываю счастье или радость.",
        "required": true
      },
      {
        "id": "brief-maia2.29",
        "text": "Когда я направляю внимание на своё тело, я ощущаю спокойствие.",
        "required": true
      },
      {
        "id": "brief-maia2.30",
        "text": "Я могу использовать дыхание, чтобы уменьшить напряжение.",
        "required": true
      },
      {
        "id": "brief-maia2.31",
        "text": "Когда меня захватывают мысли, я могу успокоить ум, сосредоточившись на теле или дыхании.",
        "required": true
      },
      {
        "id": "brief-maia2.32",
        "text": "Я прислушиваюсь к своему телу, чтобы понять своё эмоциональное состояние.",
        "required": true
      },
      {
        "id": "brief-maia2.33",
        "text": "Когда я расстроен(-а), я уделяю время исследованию своих телесных ощущений.",
        "required": true
      },
      {
        "id": "brief-maia2.34",
        "text": "Я прислушиваюсь к своему телу, чтобы понять, что мне делать.",
        "required": true
      },
      {
        "id": "brief-maia2.35",
        "text": "Я чувствую себя в своём теле как дома.",
        "required": true
      },
      {
        "id": "brief-maia2.36",
        "text": "Я ощущаю своё тело как безопасное место.",
        "required": true
      },
      {
        "id": "brief-maia2.37",
        "text": "Я доверяю своим телесным ощущениям.",
        "required": true
      }
    ],
    "optionalContext": [],
    "suggestedRepeatDays": null,
    "instructions": "Укажите, как часто каждое утверждение соответствует вашему опыту в обычной повседневной жизни.",
    "contentHash": "sha256:fea69ee69ce3c018e61f0f2db4d62af71dc436b833b53f047bcabede57511b43"
  }
])
