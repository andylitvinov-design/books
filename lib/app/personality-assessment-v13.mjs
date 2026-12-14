import {BRS_NATIVE_PINS} from '../../data/assessments/brs-native-v1.mjs'
// Shared V13.1 editorial plan, extracted unchanged from merged #6240.
// Registered references are inventory evidence, NOT approval to start a clinical instrument.
// Question text and scoring keys stay in the immutable assessment registry.
export const PERSONALITY_ASSESSMENT_V13_RELEASE = 'personality-assessment-v13.1'
export const PERSONALITY_ASSESSMENT_V13_MODULES = [
  {
    "title": {
      "ru": "Тело и энергия",
      "en": "Body and energy",
      "es": "Cuerpo y energía"
    },
    "lessons": [
      {
        "title": {
          "ru": "Моё самочувствие",
          "en": "My well-being",
          "es": "Mi bienestar"
        },
        "tests": [
          {
            "name": "PHQ-9",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Выраженность депрессивных симптомов",
              "en": "Depressive symptom severity",
              "es": "Intensidad de síntomas depresivos"
            },
            "slotId": "v13.1-l01:phq-9",
            "definitionKey": "phq-9",
            "expectedQuestionCount": 9,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "a251ab33-c65a-4eaf-a74c-43e4cb219c4c",
                "locale": "en",
                "version": "v1",
                "translationVersion": "official-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:04e213b6b64ccc7534d493d3c567d3adc7ca7a5e606c8ef2990449c4ee812b58",
                "questionCount": 9
              }
            ],
            "sourceUrl": "https://cde.nlm.nih.gov/formView?tinyId=mJsGoMU1m",
            "reviewNote": null
          },
          {
            "name": "GAD-7",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Выраженность тревожных симптомов",
              "en": "Anxiety symptom severity",
              "es": "Intensidad de síntomas de ansiedad"
            },
            "slotId": "v13.1-l01:gad-7",
            "definitionKey": "gad-7",
            "expectedQuestionCount": 7,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "b60ae0a9-7cf6-44d8-9e18-3e8d9cbcdd29",
                "locale": "en",
                "version": "v1",
                "translationVersion": "official-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:e94b48a147790054e4b114402e855e56e732238a67a18b2f74945d80244f6db1",
                "questionCount": 7
              },
              {
                "id": "0ebde4b1-0309-5470-be00-3c79a9fb85e1",
                "locale": "ru",
                "version": "v1",
                "translationVersion": "hh-original-ru-v1-unvalidated",
                "scoringVersion": "v1",
                "contentHash": "sha256:428caeaa35b9fd1f3a6c4495ee1e8596fe1fce6ce30cb7b65bc33a03f5680233",
                "questionCount": 7
              }
            ],
            "sourceUrl": "https://www.nih.gov/node/19876",
            "reviewNote": null
          },
          {
            "name": "WHO-5",
            "min": 1,
            "max": 2,
            "scales": {
              "ru": "Субъективное благополучие",
              "en": "Subjective well-being",
              "es": "Bienestar subjetivo"
            },
            "slotId": "v13.1-l01:who-5",
            "definitionKey": "who-5",
            "expectedQuestionCount": 5,
            "registryStatus": "external-review",
            "admission": "review-required",
            "pins": [],
            "sourceUrl": "https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01",
            "reviewNote": "NC-SA; official form link, separate external score; no native copy until scope cleared"
          }
        ],
        "provisional": false,
        "id": "v13.1-l01"
      },
      {
        "title": {
          "ru": "Стресс и восстановление",
          "en": "Stress and recovery",
          "es": "Estrés y recuperación"
        },
        "tests": [
          {
            "name": "K6",
            "min": 1,
            "max": 2,
            "scales": {
              "ru": "Неспецифический психологический дистресс",
              "en": "Nonspecific psychological distress",
              "es": "Malestar psicológico inespecífico"
            },
            "slotId": "v13.1-l02:k6",
            "definitionKey": "k6",
            "expectedQuestionCount": 6,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "531f52bf-39df-4149-a0e1-03b89f90aa85",
                "locale": "en",
                "version": "v1",
                "translationVersion": "official-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:1cdfc9c4f7b67fa0218062a1393b51aa89154f1ef50e3bd02b44336379445f46",
                "questionCount": 6
              }
            ],
            "sourceUrl": "https://rckessler.scholars.harvard.edu/k10-and-k6-scales",
            "reviewNote": null
          },
          {
            "name": "CBI · Personal burnout",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Личное истощение",
              "en": "Personal exhaustion",
              "es": "Agotamiento personal"
            },
            "slotId": "v13.1-l02:cbi-personal",
            "definitionKey": "cbi-personal",
            "expectedQuestionCount": 6,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "1dc07474-20bf-55ac-a3f4-5259a798e915",
                "locale": "en",
                "version": "v1",
                "translationVersion": "official-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:5df7220051a06a926e17cd9544522e91fb7f10ba945afaad18d68bc8e6abd427",
                "questionCount": 6
              }
            ],
            "sourceUrl": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
            "reviewNote": null
          },
          {
            "name": "BRS",
            "min": 1,
            "max": 2,
            "scales": {
              "ru": "Способность восстанавливаться после стресса",
              "en": "Ability to recover from stress",
              "es": "Capacidad de recuperación tras el estrés"
            },
            "slotId": "v13.1-l02:brs",
            "definitionKey": "brs",
            "expectedQuestionCount": 6,
            "registryStatus": BRS_NATIVE_PINS.en ? "registered-reference" : "source-review",
            "admission": "review-required",
            "pins": BRS_NATIVE_PINS.en ? [BRS_NATIVE_PINS.en] : [],
            "sourceUrl": "https://www.phenxtoolkit.org/protocols/view/251401",
            "reviewNote": BRS_NATIVE_PINS.en ? null : "Native BRS candidate prepared; commercial digital-use rights and exact publication still required; not BRCS"
          }
        ],
        "provisional": false,
        "id": "v13.1-l02"
      },
      {
        "title": {
          "ru": "Мои эмоции",
          "en": "My emotions",
          "es": "Mis emociones"
        },
        "tests": [
          {
            "name": "ERQ",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Когнитивная переоценка; подавление выражения эмоций",
              "en": "Cognitive reappraisal; expressive suppression",
              "es": "Reevaluación cognitiva; supresión expresiva"
            },
            "slotId": "v13.1-l03:erq",
            "definitionKey": "erq",
            "expectedQuestionCount": 10,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "b3cb9fb1-0626-52c6-a678-fc71b1ae34b3",
                "locale": "en",
                "version": "v1",
                "translationVersion": "official-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:86b3c6a2fc11462c66620b6835de10fc8beac4f568d756c7783b0fcdb6609181",
                "questionCount": 10
              }
            ],
            "sourceUrl": "https://www.cmu.edu/common-cold-project/measures-by-study/psychological-and-social-constructs/other-psychological-measures/emotion-regulation.html",
            "reviewNote": null
          },
          {
            "name": "IPIP · Attention to Emotions",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Внимание к собственным эмоциям",
              "en": "Attention to emotions",
              "es": "Atención a las emociones"
            },
            "slotId": "v13.1-l03:ipip-attending-to-emotions-10",
            "definitionKey": "ipip-attending-to-emotions-10",
            "expectedQuestionCount": 10,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "16f2f3e7-2462-5e62-b94b-ff452b51819a",
                "locale": "en",
                "version": "v1",
                "translationVersion": "original-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:5a5a80f4a3f0ad4ec20e52a4ca9e8745f5e646dd08e181d44aff9caef260334a",
                "questionCount": 10
              }
            ],
            "sourceUrl": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
            "reviewNote": null
          },
          {
            "name": "DERS-16",
            "min": 3,
            "max": 6,
            "scales": {
              "ru": "Ясность эмоций; принятие; цели; импульсы; доступ к стратегиям регуляции",
              "en": "Emotional clarity; acceptance; goals; impulses; access to regulation strategies",
              "es": "Claridad emocional; aceptación; metas; impulsos; acceso a estrategias de regulación"
            },
            "slotId": "v13.1-l03:ders-16",
            "definitionKey": "ders-16",
            "expectedQuestionCount": 16,
            "registryStatus": "source-review",
            "admission": "review-required",
            "pins": [],
            "sourceUrl": null,
            "reviewNote": null
          }
        ],
        "provisional": false,
        "id": "v13.1-l03"
      },
      {
        "title": {
          "ru": "Контакт с телом",
          "en": "Connection with my body",
          "es": "Conexión con mi cuerpo"
        },
        "tests": [
          {
            "name": "Brief MAIA-2",
            "min": 6,
            "max": 8,
            "scales": {
              "ru": "Замечание ощущений; отсутствие отвлечения и беспокойства; регуляция внимания; эмоциональная осознанность; саморегуляция; слушание тела; доверие телу. Краткая форма исследована на польском; английский набор не имеет подтверждённой эквивалентности.",
              "en": "Noticing; not distracting; not worrying; attention regulation; emotional awareness; self-regulation; body listening; trusting. Short form studied in Polish; English equivalence not established.",
              "es": "Percepción; no distracción; no preocupación; regulación de la atención; conciencia emocional; autorregulación; escucha corporal; confianza. Forma breve estudiada en polaco; equivalencia en inglés no establecida."
            },
            "slotId": "v13.1-l04:brief-maia-2",
            "definitionKey": "brief-maia-2",
            "expectedQuestionCount": 24,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "a4b6a1c9-78de-4c57-a98b-52dd2e9f8190",
                "locale": "en",
                "version": "v1",
                "translationVersion": "original-en-2018-items-2023-selection-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:d71fbd1aa17fb30ec4481dd81b51114255931f1618c9c4a5e7887b9cec0d0e22",
                "questionCount": 24
              }
            ],
            "sourceUrl": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10693589/",
            "reviewNote": "Original English items selected by the 2023 Brief MAIA-2 paper; eight sums; Polish study, no independent short EN validation. Exact registry release required."
          },
          {
            "name": "CDC Healthy Days",
            "min": 1,
            "max": 3,
            "scales": {
              "ru": "Самооценка здоровья; дни физического и психического неблагополучия; ограничения активности",
              "en": "Self-rated health; physically and mentally unhealthy days; activity limitation",
              "es": "Salud autopercibida; días de malestar físico y mental; limitación de actividad"
            },
            "slotId": "v13.1-l04:cdc-hrqol-4",
            "definitionKey": "cdc-hrqol-4",
            "expectedQuestionCount": 4,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "806b0b4d-3bf2-56bd-ad80-d3f6e4fb7341",
                "locale": "en",
                "version": "v1",
                "translationVersion": "official-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:b628fbdf99ec2869b353c7098bd600f90ad31c3cd8d23a079936bb23d804b875",
                "questionCount": 4
              }
            ],
            "sourceUrl": "https://archive.cdc.gov/www_cdc_gov/hrqol/hrqol14_measure.htm",
            "reviewNote": null
          }
        ],
        "provisional": false,
        "id": "v13.1-l04"
      }
    ],
    "id": "v13.1-m1"
  },
  {
    "title": {
      "ru": "Любовь и отношения",
      "en": "Love and relationships",
      "es": "Amor y relaciones"
    },
    "lessons": [
      {
        "title": {
          "ru": "Связь с людьми",
          "en": "Connection with others",
          "es": "Conexión con los demás"
        },
        "tests": [
          {
            "name": "MSPSS",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Поддержка семьи, друзей и значимого человека",
              "en": "Support from family, friends and significant other",
              "es": "Apoyo de familia, amigos y persona significativa"
            },
            "slotId": "v13.1-l05:mspss",
            "definitionKey": "mspss",
            "expectedQuestionCount": 12,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "dad93d2a-d4b3-570c-baa1-f509e854a542",
                "locale": "en",
                "version": "v1",
                "translationVersion": "official-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:8be799e2ccc49824968be3f56cd9200cd881a2c19276754b4bc7c85c025a8fbc",
                "questionCount": 12
              }
            ],
            "sourceUrl": "https://gzimet.wixsite.com/mspss",
            "reviewNote": null
          },
          {
            "name": "Three-Item Loneliness",
            "min": 1,
            "max": 2,
            "scales": {
              "ru": "Субъективное одиночество",
              "en": "Perceived loneliness",
              "es": "Soledad percibida"
            },
            "slotId": "v13.1-l05:three-item-loneliness",
            "definitionKey": "three-item-loneliness",
            "expectedQuestionCount": 3,
            "registryStatus": "source-review",
            "admission": "review-required",
            "pins": [],
            "sourceUrl": null,
            "reviewNote": null
          }
        ],
        "provisional": false,
        "id": "v13.1-l05"
      },
      {
        "title": {
          "ru": "Близость и доверие",
          "en": "Closeness and trust",
          "es": "Cercanía y confianza"
        },
        "tests": [
          {
            "name": "ECR-RS",
            "min": 2,
            "max": 4,
            "scales": {
              "ru": "Тревога и избегание в выбранных отношениях",
              "en": "Attachment anxiety and avoidance in the selected relationship",
              "es": "Ansiedad y evitación del apego en la relación elegida"
            },
            "slotId": "v13.1-l06:ecr-rs",
            "definitionKey": "ecr-rs",
            "expectedQuestionCount": 9,
            "registryStatus": "source-review",
            "admission": "review-required",
            "pins": [],
            "sourceUrl": null,
            "reviewNote": "9 items per relationship target; never pool across targets"
          },
          {
            "name": "CSI-4",
            "min": 1,
            "max": 2,
            "scales": {
              "ru": "Удовлетворённость отношениями в паре",
              "en": "Couple relationship satisfaction",
              "es": "Satisfacción con la relación de pareja"
            },
            "slotId": "v13.1-l06:csi-4",
            "definitionKey": "csi-4",
            "expectedQuestionCount": 4,
            "registryStatus": "source-review",
            "admission": "review-required",
            "pins": [],
            "sourceUrl": null,
            "reviewNote": "Couples only; per-item anchors and range"
          }
        ],
        "provisional": false,
        "id": "v13.1-l06"
      },
      {
        "title": {
          "ru": "Эмоциональный контакт",
          "en": "Emotional connection",
          "es": "Conexión emocional"
        },
        "tests": [
          {
            "name": "IPIP · Empathic Concern",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Эмпатическая забота",
              "en": "Empathic concern",
              "es": "Preocupación empática"
            },
            "slotId": "v13.1-l07:ipip-empathic-concern-10",
            "definitionKey": "ipip-empathic-concern-10",
            "expectedQuestionCount": 10,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "608dce45-8984-51bc-9f1d-5dc8aa9eac8e",
                "locale": "en",
                "version": "v1",
                "translationVersion": "original-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:e8661dad68762e77e466943ab40231675c2447a6872176063c3a74165067558f",
                "questionCount": 10
              }
            ],
            "sourceUrl": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
            "reviewNote": null
          },
          {
            "name": "IPIP · Responsive Distress",
            "min": 3,
            "max": 4,
            "scales": {
              "ru": "Эмоциональный отклик на чужое страдание",
              "en": "Responsive distress",
              "es": "Malestar en respuesta al sufrimiento ajeno"
            },
            "slotId": "v13.1-l07:ipip-responsive-distress-10",
            "definitionKey": "ipip-responsive-distress-10",
            "expectedQuestionCount": 10,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "eea5bd21-9620-5fd6-bc2a-9809e590fbd2",
                "locale": "en",
                "version": "v1",
                "translationVersion": "original-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:3f6e099c8027c79bc1fe1d8d46910d0f56c63ed08989714e984d04addde8b282",
                "questionCount": 10
              }
            ],
            "sourceUrl": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
            "reviewNote": null
          }
        ],
        "provisional": false,
        "id": "v13.1-l07"
      },
      {
        "title": {
          "ru": "Мой стиль общения",
          "en": "My interpersonal style",
          "es": "Mi estilo interpersonal"
        },
        "tests": [
          {
            "name": "IPIP-IPC-32",
            "min": 7,
            "max": 11,
            "scales": {
              "ru": "Восемь межличностных стилей в координатах доминирования и аффилиации",
              "en": "Eight interpersonal styles along dominance and affiliation",
              "es": "Ocho estilos interpersonales según dominancia y afiliación"
            },
            "slotId": "v13.1-l08:ipip-ipc-32",
            "definitionKey": "ipip-ipc-32",
            "expectedQuestionCount": 32,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "7b4be9f3-7473-59e1-9d82-39aff2d669ac",
                "locale": "en",
                "version": "v1",
                "translationVersion": "original-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:a26750f12dabfba9f5b74ea815c56b75982e8cfac3c11d49d288b670935cb68a",
                "questionCount": 32
              }
            ],
            "sourceUrl": "https://ipip.ori.org/newIPIP-IPCScoringKey.htm",
            "reviewNote": "Original public-domain IPIP items; EN only. Exact registry release required."
          }
        ],
        "provisional": false,
        "id": "v13.1-l08"
      }
    ],
    "id": "v13.1-m2"
  },
  {
    "title": {
      "ru": "Личность и развитие",
      "en": "Personality and growth",
      "es": "Personalidad y desarrollo"
    },
    "lessons": [
      {
        "title": {
          "ru": "Отношение к себе",
          "en": "My relationship with myself",
          "es": "Mi relación conmigo"
        },
        "tests": [
          {
            "name": "RSES",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Глобальная самооценка",
              "en": "Global self-esteem",
              "es": "Autoestima global"
            },
            "slotId": "v13.1-l09:rses-10",
            "definitionKey": "rses-10",
            "expectedQuestionCount": 10,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "cd9f2026-0005-5bc1-8e42-7a912a620005",
                "locale": "en",
                "version": "v1",
                "translationVersion": "official-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:12b7cf0a24a21f2b89eec5456fa46fc277ba800ffb3e14a0d51aa9d82212be7a",
                "questionCount": 10
              }
            ],
            "sourceUrl": "https://socy.umd.edu/about-us/using-rosenberg-self-esteem-scale",
            "reviewNote": null
          },
          {
            "name": "SCS-SF",
            "min": 3,
            "max": 5,
            "scales": {
              "ru": "Общий показатель самосострадания",
              "en": "Overall self-compassion",
              "es": "Autocompasión global"
            },
            "slotId": "v13.1-l09:scs-sf",
            "definitionKey": "scs-sf",
            "expectedQuestionCount": 12,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "c2506513-5f3c-599f-a790-506411bc2c05",
                "locale": "en",
                "version": "v1",
                "translationVersion": "original-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:3275b6aaaa19c8f52a2f892ac94384626984d50f561f404fda9cbee3d912503f",
                "questionCount": 12
              }
            ],
            "sourceUrl": "https://self-compassion.org/wp-content/uploads/2021/03/SCS-SF-information.pdf",
            "reviewNote": null
          }
        ],
        "provisional": false,
        "id": "v13.1-l09"
      },
      {
        "title": {
          "ru": "Мой характер",
          "en": "My personality",
          "es": "Mi personalidad"
        },
        "tests": [
          {
            "name": "Mini-IPIP",
            "min": 5,
            "max": 7,
            "scales": {
              "ru": "Экстраверсия; доброжелательность; добросовестность; нейротизм; открытость опыту",
              "en": "Extraversion; agreeableness; conscientiousness; neuroticism; openness",
              "es": "Extraversión; amabilidad; responsabilidad; neuroticismo; apertura"
            },
            "slotId": "v13.1-l10:mini-ipip-20",
            "definitionKey": "mini-ipip-20",
            "expectedQuestionCount": 20,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "921c3ba9-2c20-5763-867f-29553cd491cd",
                "locale": "en",
                "version": "v1",
                "translationVersion": "original-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:90b6a606ad9ff09a80379e983caf58be69d8a70072fde24c7172bb43aa0240eb",
                "questionCount": 20
              }
            ],
            "sourceUrl": "https://www.ipip.ori.org/MiniIPIPKey.htm",
            "reviewNote": null
          }
        ],
        "provisional": false,
        "id": "v13.1-l10"
      },
      {
        "title": {
          "ru": "Внутренняя опора",
          "en": "Inner support",
          "es": "Apoyo interior"
        },
        "tests": [
          {
            "name": "SAPS",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Высокие стандарты; расхождение между ожиданиями и результатом",
              "en": "Standards; discrepancy between expectations and performance",
              "es": "Estándares; discrepancia entre expectativas y rendimiento"
            },
            "slotId": "v13.1-l11:saps",
            "definitionKey": "saps",
            "expectedQuestionCount": 8,
            "registryStatus": "source-review",
            "admission": "review-required",
            "pins": [],
            "sourceUrl": "https://sites.gsu.edu/cpyricelab/almost-perfect-scale-revised-aps-r-and-short-almost-perfect-scale-saps/",
            "reviewNote": "Author permits use/translation with citation; original item order and official anchors need review"
          },
          {
            "name": "IPIP · Internality",
            "min": 2,
            "max": 4,
            "scales": {
              "ru": "Внутренний локус контроля",
              "en": "Internal locus of control",
              "es": "Locus de control interno"
            },
            "slotId": "v13.1-l11:ipip-locus-of-control-internality-10",
            "definitionKey": "ipip-locus-of-control-internality-10",
            "expectedQuestionCount": 10,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "3cd0d016-d40e-5837-a90c-36fb9c794ace",
                "locale": "en",
                "version": "v1",
                "translationVersion": "original-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:4bab4e91124abd7a1034e4221dadbd2794f4ecf39a1192924c6a72e1e9b2f65c",
                "questionCount": 10
              }
            ],
            "sourceUrl": "https://ipip.ori.org/newSingleConstructsKey.htm",
            "reviewNote": null
          }
        ],
        "provisional": false,
        "id": "v13.1-l11"
      },
      {
        "title": {
          "ru": "Ценности и смысл",
          "en": "Values and meaning",
          "es": "Valores y sentido"
        },
        "tests": [
          {
            "name": "PVQ-21",
            "min": 5,
            "max": 7,
            "scales": {
              "ru": "Базовые ценности по модели Шварца",
              "en": "Basic values in Schwartz’s model",
              "es": "Valores básicos del modelo de Schwartz"
            },
            "slotId": "v13.1-l12:pvq-21",
            "definitionKey": "pvq-21",
            "expectedQuestionCount": 21,
            "registryStatus": "source-review",
            "admission": "review-required",
            "pins": [],
            "sourceUrl": null,
            "reviewNote": "Exact version, value-centering and translation review"
          },
          {
            "name": "MLQ",
            "min": 4,
            "max": 6,
            "scales": {
              "ru": "Наличие смысла; поиск смысла",
              "en": "Presence of meaning; search for meaning",
              "es": "Presencia de sentido; búsqueda de sentido"
            },
            "slotId": "v13.1-l12:mlq",
            "definitionKey": "mlq",
            "expectedQuestionCount": 10,
            "registryStatus": "source-review",
            "admission": "review-required",
            "pins": [],
            "sourceUrl": null,
            "reviewNote": null
          }
        ],
        "provisional": false,
        "id": "v13.1-l12"
      }
    ],
    "id": "v13.1-m3"
  },
  {
    "title": {
      "ru": "Работа и самореализация",
      "en": "Work and fulfilment",
      "es": "Trabajo y realización"
    },
    "lessons": [
      {
        "title": {
          "ru": "Способность действовать",
          "en": "Ability to act",
          "es": "Capacidad de actuar"
        },
        "tests": [
          {
            "name": "IPIP · Industriousness",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Трудолюбие и настойчивость",
              "en": "Industriousness",
              "es": "Laboriosidad"
            },
            "slotId": "v13.1-l13:ipip-aspect-industriousness-10",
            "definitionKey": "ipip-aspect-industriousness-10",
            "expectedQuestionCount": 10,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "674407f4-04f2-5cfc-a9a1-2ba8702fe8a4",
                "locale": "en",
                "version": "v1",
                "translationVersion": "original-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:04e6c71c699c983908c11b88dcb752c7482c30774b8a9978936b12a4b398071d",
                "questionCount": 10
              }
            ],
            "sourceUrl": "https://ipip.ori.org/BFASKeys.htm",
            "reviewNote": null
          },
          {
            "name": "GSE",
            "min": 3,
            "max": 5,
            "scales": {
              "ru": "Общая самоэффективность",
              "en": "General self-efficacy",
              "es": "Autoeficacia general"
            },
            "slotId": "v13.1-l13:gse",
            "definitionKey": "gse-10",
            "expectedQuestionCount": 10,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [{"id":"6b3e1ac6-397d-48a9-bfcd-29afec6f0410","locale":"en","version":"v1","translationVersion":"original-en-v1","scoringVersion":"v1","contentHash":"sha256:77ecb7aa044ba29f753c1feb59a1792d9286007cccbcc0baede46413b0842406","questionCount":10}],
            "sourceUrl": "https://userpage.fu-berlin.de/~health/engscal.htm",
            "reviewNote": "Original English 1995 form; explicit manual account-only selection, no clinical cutoff."
          }
        ],
        "provisional": false,
        "id": "v13.1-l13"
      },
      {
        "title": {
          "ru": "Оптимизм и ресурсы",
          "en": "Optimism and resources",
          "es": "Optimismo y recursos"
        },
        "tests": [
          {
            "name": "IPIP · Optimism",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Оптимистичные ожидания",
              "en": "Optimistic expectations",
              "es": "Expectativas optimistas"
            },
            "slotId": "v13.1-l14:ipip-optimism-10",
            "definitionKey": "ipip-optimism-10",
            "expectedQuestionCount": 10,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "3bcd58c5-07d2-522a-ade3-ee97081c7915",
                "locale": "en",
                "version": "v1",
                "translationVersion": "original-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:9aad38d04d3e172962eb97080d8257bc94f23d1648e7e6d7eb1963e4fa3aaa32",
                "questionCount": 10
              }
            ],
            "sourceUrl": "https://ipip.ori.org/newSingleConstructsKey.htm",
            "reviewNote": null
          },
          {
            "name": "Flourishing Scale",
            "min": 2,
            "max": 4,
            "scales": {
              "ru": "Общее психологическое процветание",
              "en": "Overall psychological flourishing",
              "es": "Prosperidad psicológica general"
            },
            "slotId": "v13.1-l14:flourishing-scale",
            "definitionKey": "flourishing-scale",
            "expectedQuestionCount": 8,
            "registryStatus": "external-review",
            "admission": "review-required",
            "pins": [],
            "sourceUrl": "https://eddiener.com/flourishing-scale-fs/",
            "reviewNote": "Non-commercial permission only"
          }
        ],
        "provisional": false,
        "id": "v13.1-l14"
      },
      {
        "title": {
          "ru": "Работа и деньги",
          "en": "Work and money",
          "es": "Trabajo y dinero"
        },
        "tests": [
          {
            "name": "CFPB-5",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Финансовое благополучие · оригинальная шкала США",
              "en": "Financial well-being · original US scale",
              "es": "Bienestar financiero · escala original de EE. UU."
            },
            "slotId": "v13.1-l15:cfpb-financial-wellbeing-5",
            "definitionKey": "cfpb-financial-wellbeing-5",
            "expectedQuestionCount": 7,
            "registryStatus": "registered-reference",
            "admission": "review-required",
            "pins": [
              {
                "id": "2b0e07c9-a9ba-5a39-a111-16927b32299b",
                "locale": "en",
                "version": "v1",
                "translationVersion": "official-en-v1",
                "scoringVersion": "v1",
                "contentHash": "sha256:10b19f9ba9ab5910365d4e41122ee809875b6a9ff55fd664b399c3a99f7a0ed7",
                "questionCount": 7
              }
            ],
            "sourceUrl": "https://www.consumerfinance.gov/data-research/research-reports/financial-well-being-scale/",
            "reviewNote": "Official English five scored statements plus two mandatory age/mode inputs; US reference, not a local norm or diagnosis. Existing cleared free canonical runner and official scoring."
          }
        ],
        "provisional": false,
        "id": "v13.1-l15"
      },
      {
        "title": {
          "ru": "Качество жизни",
          "en": "Quality of life",
          "es": "Calidad de vida"
        },
        "tests": [
          {
            "name": "SWLS",
            "min": 2,
            "max": 3,
            "scales": {
              "ru": "Удовлетворённость жизнью (кандидат на включение)",
              "en": "Life satisfaction (candidate instrument)",
              "es": "Satisfacción con la vida (instrumento candidato)"
            },
            "slotId": "v13.1-l16:swls",
            "definitionKey": "swls",
            "expectedQuestionCount": 5,
            "registryStatus": "candidate-external",
            "admission": "review-required",
            "pins": [],
            "sourceUrl": "https://eddiener.com/satisfaction-with-life-scale-swls/",
            "reviewNote": "Non-commercial permission only"
          }
        ],
        "provisional": true,
        "id": "v13.1-l16"
      }
    ],
    "id": "v13.1-m4"
  }
]
export const PERSONALITY_ASSESSMENT_V13_SLOTS = Object.freeze(PERSONALITY_ASSESSMENT_V13_MODULES.flatMap(m=>m.lessons.flatMap(l=>l.tests)))
export function getV13Slot(slotId) { return PERSONALITY_ASSESSMENT_V13_SLOTS.find(slot=>slot.slotId===slotId)||null }
