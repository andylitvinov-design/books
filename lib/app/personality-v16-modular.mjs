// V16 independent curriculum/constructor core. Candidate only: not an admission or deployment.
function deepFreeze(v){if(v&&typeof v==="object"){Object.values(v).forEach(deepFreeze);Object.freeze(v)}return v}
function need(ok,code){if(!ok)throw Error(code)}
export const V16_CATALOG=deepFreeze({
  "schema": "hh.self-discovery.v16.catalog.v1",
  "sourceBase": "a458c59c05b1d48df69d84883124165a344b3542",
  "modules": [
    {
      "id": "stress",
      "title": {
        "ru": "Стресс, энергия и самочувствие",
        "en": "Stress, energy and wellbeing",
        "es": "Estrés, energía y bienestar"
      },
      "lessons": [
        {
          "id": "sd16-l01",
          "number": 1,
          "title": {
            "ru": "Тревога и напряжение",
            "en": "Anxiety and tension",
            "es": "Ansiedad y tensión"
          }
        },
        {
          "id": "sd16-l02",
          "number": 2,
          "title": {
            "ru": "Усталость и бессилие",
            "en": "Fatigue and exhaustion",
            "es": "Fatiga y agotamiento"
          }
        },
        {
          "id": "sd16-l03",
          "number": 3,
          "title": {
            "ru": "Настроение и потеря интереса",
            "en": "Mood and loss of interest",
            "es": "Estado de ánimo y pérdida de interés"
          }
        },
        {
          "id": "sd16-l04",
          "number": 4,
          "title": {
            "ru": "Тело и самочувствие",
            "en": "Body and wellbeing",
            "es": "Cuerpo y bienestar"
          }
        }
      ]
    },
    {
      "id": "relationships",
      "title": {
        "ru": "Любовь и отношения",
        "en": "Love and relationships",
        "es": "Amor y relaciones"
      },
      "lessons": [
        {
          "id": "sd16-l05",
          "number": 5,
          "title": {
            "ru": "Любовь и близость",
            "en": "Love and closeness",
            "es": "Amor y cercanía"
          }
        },
        {
          "id": "sd16-l06",
          "number": 6,
          "title": {
            "ru": "Одиночество и контакт",
            "en": "Loneliness and connection",
            "es": "Soledad y conexión"
          }
        },
        {
          "id": "sd16-l07",
          "number": 7,
          "title": {
            "ru": "Конфликты и взаимопонимание",
            "en": "Conflict and mutual understanding",
            "es": "Conflictos y comprensión mutua"
          }
        },
        {
          "id": "sd16-l08",
          "number": 8,
          "title": {
            "ru": "Границы и самовыражение",
            "en": "Boundaries and self-expression",
            "es": "Límites y autoexpresión"
          }
        }
      ]
    },
    {
      "id": "confidence",
      "title": {
        "ru": "Уверенность в себе и личная опора",
        "en": "Confidence and inner support",
        "es": "Confianza y apoyo interior"
      },
      "lessons": [
        {
          "id": "sd16-l09",
          "number": 9,
          "title": {
            "ru": "Самооценка и критика",
            "en": "Self-esteem and criticism",
            "es": "Autoestima y crítica"
          }
        },
        {
          "id": "sd16-l10",
          "number": 10,
          "title": {
            "ru": "Желания и понимание себя",
            "en": "Wishes and self-understanding",
            "es": "Deseos y autoconocimiento"
          }
        },
        {
          "id": "sd16-l11",
          "number": 11,
          "title": {
            "ru": "Смелость и самостоятельность",
            "en": "Courage and independence",
            "es": "Valentía e independencia"
          }
        },
        {
          "id": "sd16-l12",
          "number": 12,
          "title": {
            "ru": "Внутренняя опора и ценности",
            "en": "Inner support and values",
            "es": "Apoyo interior y valores"
          }
        }
      ]
    },
    {
      "id": "goals",
      "title": {
        "ru": "Цели, работа и самореализация",
        "en": "Goals, work and fulfilment",
        "es": "Metas, trabajo y realización"
      },
      "lessons": [
        {
          "id": "sd16-l13",
          "number": 13,
          "title": {
            "ru": "Цели и мотивация",
            "en": "Goals and motivation",
            "es": "Metas y motivación"
          }
        },
        {
          "id": "sd16-l14",
          "number": 14,
          "title": {
            "ru": "Прокрастинация и настойчивость",
            "en": "Procrastination and perseverance",
            "es": "Procrastinación y perseverancia"
          }
        },
        {
          "id": "sd16-l15",
          "number": 15,
          "title": {
            "ru": "Работа, время и ответственность",
            "en": "Work, time and responsibility",
            "es": "Trabajo, tiempo y responsabilidad"
          }
        },
        {
          "id": "sd16-l16",
          "number": 16,
          "title": {
            "ru": "Новые возможности и адаптация",
            "en": "New possibilities and adaptation",
            "es": "Nuevas posibilidades y adaptación"
          }
        }
      ]
    }
  ],
  "methods": [
    {
      "key": "gad-7",
      "title": "Anxiety Deep Dive",
      "questionCount": 7,
      "role": "state-context",
      "dimensions": [
        {
          "key": "symptoms.gad7.total",
          "max": 21,
          "min": 0,
          "class": "symptoms",
          "construct": "Anxiety symptom burden",
          "direction": null
        }
      ],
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
      ]
    },
    {
      "key": "erq",
      "title": "Emotion Regulation Style",
      "questionCount": 10,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "resources.erq.reappraisal",
          "max": 7,
          "min": 1,
          "class": "resources",
          "construct": "Cognitive reappraisal",
          "direction": "non-normative"
        },
        {
          "key": "resources.erq.suppression",
          "max": 7,
          "min": 1,
          "class": "resources",
          "construct": "Expressive suppression",
          "direction": "non-normative"
        }
      ],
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
      ]
    },
    {
      "key": "ipip-attending-to-emotions-10",
      "title": "IPIP — Attending to Emotions",
      "questionCount": 10,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.ipip.attending_to_emotions",
          "max": 50,
          "min": 10,
          "class": "trait",
          "construct": "Attending to Emotions",
          "direction": "non-normative"
        }
      ],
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
      ]
    },
    {
      "key": "cbi-personal",
      "title": "Copenhagen Burnout Inventory — Personal Burnout",
      "questionCount": 6,
      "role": "state-context",
      "dimensions": [
        {
          "key": "symptoms.cbi_personal.total",
          "max": 100,
          "min": 0,
          "class": "symptoms",
          "construct": "Copenhagen Burnout Inventory (CBI): Personal Burnout",
          "direction": "lower-reported-difficulty"
        }
      ],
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
      ]
    },
    {
      "key": "cdc-healthy-days-symptoms",
      "title": "CDC Healthy Days — Symptoms Module",
      "questionCount": 5,
      "role": "state-context",
      "dimensions": [
        {
          "key": "symptoms.cdc_healthy_days.pain_days",
          "max": 30,
          "min": 0,
          "class": "symptoms",
          "construct": "Days pain limited activities",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "symptoms.cdc_healthy_days.sad_days",
          "max": 30,
          "min": 0,
          "class": "symptoms",
          "construct": "Days feeling sad or depressed",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "symptoms.cdc_healthy_days.anxiety_days",
          "max": 30,
          "min": 0,
          "class": "symptoms",
          "construct": "Days worried/tense/anxious",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "symptoms.cdc_healthy_days.sleep_days",
          "max": 30,
          "min": 0,
          "class": "symptoms",
          "construct": "Days with insufficient rest/sleep",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "resources.cdc_healthy_days.vitality_days",
          "max": 30,
          "min": 0,
          "class": "resources",
          "construct": "Days with high energy and vitality",
          "direction": "higher-reported-resource"
        }
      ],
      "pins": [
        {
          "id": "96b0c77e-6431-5bac-a999-0e5ec4fa2250",
          "locale": "en",
          "version": "v1",
          "translationVersion": "official-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:75a7f10c0322d8092b4ed88d68d71c7c5da711b6cd53dcd4ef724eca2c003e70",
          "questionCount": 5
        }
      ]
    },
    {
      "key": "brcs",
      "title": "Resilient Coping",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "resources.brcs.total",
          "max": 20,
          "min": 4,
          "class": "resources",
          "construct": "Resilient coping",
          "direction": "higher-reported-resource"
        }
      ],
      "pins": [
        {
          "id": "f6a8cc1b-7f05-5034-985c-139e4b91fb64",
          "locale": "en",
          "version": "v1",
          "translationVersion": "official-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:36909454f6d0151efeb26e7e253194548dc1683e2db579f68ba1b186a7739a44",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "phq-9",
      "title": "Mood Deep Dive",
      "questionCount": 9,
      "role": "state-context",
      "dimensions": [
        {
          "key": "symptoms.phq9.total",
          "max": 27,
          "min": 0,
          "class": "symptoms",
          "construct": "Depressive symptom burden",
          "direction": null
        }
      ],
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
      ]
    },
    {
      "key": "mhc-sf",
      "title": "Mental Health Continuum Short Form (MHC-SF) — Adult",
      "questionCount": 14,
      "role": "state-context",
      "dimensions": [
        {
          "key": "resources.mhc_sf.total",
          "max": 70,
          "min": 0,
          "class": "resources",
          "construct": "Positive mental wellbeing — total sum",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.mhc_sf.emotional",
          "max": 15,
          "min": 0,
          "class": "resources",
          "construct": "Emotional wellbeing",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.mhc_sf.social",
          "max": 25,
          "min": 0,
          "class": "resources",
          "construct": "Social wellbeing",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.mhc_sf.psychological",
          "max": 30,
          "min": 0,
          "class": "resources",
          "construct": "Psychological wellbeing",
          "direction": "higher-reported-resource"
        }
      ],
      "pins": [
        {
          "id": "fe2feb75-6428-52a1-a9a6-ea45f0e43242",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-adult-dec2011-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:c70b5b61ad92d2daad15dbaf4e145d27262abe94cc9f2a64eda275c257b6a853",
          "questionCount": 14
        }
      ]
    },
    {
      "key": "scs-sf",
      "title": "Self-Compassion Scale Short Form (SCS-SF)",
      "questionCount": 12,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "resources.scs_sf.total",
          "max": 5,
          "min": 1,
          "class": "resources",
          "construct": "Self-compassion — total mean",
          "direction": "higher-reported-resource"
        }
      ],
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
      ]
    },
    {
      "key": "phq-15",
      "title": "Body Symptom Profile",
      "questionCount": 15,
      "role": "state-context",
      "dimensions": [
        {
          "key": "symptoms.phq15.total",
          "max": 30,
          "min": 0,
          "class": "symptoms",
          "construct": "Physical symptom burden",
          "direction": "lower-reported-difficulty"
        }
      ],
      "pins": [
        {
          "id": "20f3b56b-262e-5712-a0e3-62c365aab031",
          "locale": "en",
          "version": "v1",
          "translationVersion": "official-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:6f1a2bbd823baffceebc8016985fa13f823686440b1b6433a16a58de38a4b4bf",
          "questionCount": 15
        }
      ]
    },
    {
      "key": "brief-maia-2",
      "title": "Brief Multidimensional Assessment of Interoceptive Awareness, version 2 (24 items)",
      "questionCount": 24,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.brief_maia2.noticing",
          "max": 15,
          "min": 0,
          "class": "trait",
          "construct": "Noticing",
          "direction": "non-normative"
        },
        {
          "key": "trait.brief_maia2.not_distracting",
          "max": 15,
          "min": 0,
          "class": "trait",
          "construct": "Not-Distracting",
          "direction": "non-normative"
        },
        {
          "key": "trait.brief_maia2.not_worrying",
          "max": 15,
          "min": 0,
          "class": "trait",
          "construct": "Not-Worrying",
          "direction": "non-normative"
        },
        {
          "key": "trait.brief_maia2.attention_regulation",
          "max": 15,
          "min": 0,
          "class": "trait",
          "construct": "Attention Regulation",
          "direction": "non-normative"
        },
        {
          "key": "trait.brief_maia2.emotional_awareness",
          "max": 15,
          "min": 0,
          "class": "trait",
          "construct": "Emotional Awareness",
          "direction": "non-normative"
        },
        {
          "key": "trait.brief_maia2.self_regulation",
          "max": 15,
          "min": 0,
          "class": "trait",
          "construct": "Self-Regulation",
          "direction": "non-normative"
        },
        {
          "key": "trait.brief_maia2.body_listening",
          "max": 15,
          "min": 0,
          "class": "trait",
          "construct": "Body Listening",
          "direction": "non-normative"
        },
        {
          "key": "trait.brief_maia2.trusting",
          "max": 15,
          "min": 0,
          "class": "trait",
          "construct": "Trusting",
          "direction": "non-normative"
        }
      ],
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
      ]
    },
    {
      "key": "cdc-hrqol-4",
      "title": "CDC Healthy Days — Core HRQOL-4",
      "questionCount": 4,
      "role": "state-context",
      "dimensions": [
        {
          "key": "function.hrqol4.general_health",
          "max": 5,
          "min": 1,
          "class": "function",
          "construct": "Self-rated general health (1 excellent; 5 poor)",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "symptoms.hrqol4.physically_unhealthy_days",
          "max": 30,
          "min": 0,
          "class": "symptoms",
          "construct": "Physically unhealthy days in past 30 days",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "symptoms.hrqol4.mentally_unhealthy_days",
          "max": 30,
          "min": 0,
          "class": "symptoms",
          "construct": "Mentally unhealthy days in past 30 days",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "function.hrqol4.activity_limitation_days",
          "max": 30,
          "min": 0,
          "class": "function",
          "construct": "Days health limited usual activities",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "symptoms.hrqol4.unhealthy_days_index",
          "max": 30,
          "min": 0,
          "class": "symptoms",
          "construct": "CDC unhealthy days summary (capped at 30)",
          "direction": "lower-reported-difficulty"
        },
        {
          "key": "resources.hrqol4.healthy_days_index",
          "max": 30,
          "min": 0,
          "class": "resources",
          "construct": "CDC healthy days summary (30 minus unhealthy days)",
          "direction": "higher-reported-resource"
        }
      ],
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
      ]
    },
    {
      "key": "ipip-via-r-capacity-for-love-4",
      "title": "IPIP-VIA-R — Capacity for love",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.capacity_for_love",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Capacity for love",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "ac69dd83-0fa4-5ffd-ae46-f86e48edd369",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:666d2327041564f4036e9f47475f4c15b904894de3db7ad7a5b20f21e965ace7",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-neo120-a1-trust-4",
      "title": "IPIP-NEO-120 — Trust",
      "questionCount": 4,
      "role": "descriptive",
      "dimensions": [
        {
          "key": "trait.ipipneo120.trust",
          "max": 20,
          "min": 4,
          "class": "trait",
          "construct": "Trust",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "dafc0315-5356-4f91-b3a7-10242929e588",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:015d95f0fd7e1a7657913c6b29db98823ae954d47c61dbd5002d37e259f0c5be",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-positive-expressivity-9",
      "title": "IPIP — Positive Expressivity",
      "questionCount": 9,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.ipip.positive_expressivity",
          "max": 45,
          "min": 9,
          "class": "trait",
          "construct": "Positive Expressivity",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "894265db-986a-5181-aaf5-ec3b8a9d08b3",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:0bc1fa7a3633aac901eebbd7546cfd719b4198545a51dac433ba1a63e458999d",
          "questionCount": 9
        }
      ]
    },
    {
      "key": "mspss",
      "title": "Social Support Profile",
      "questionCount": 12,
      "role": "state-context",
      "dimensions": [
        {
          "key": "resources.mspss.significant_other",
          "max": 7,
          "min": 1,
          "class": "resources",
          "construct": "Significant-other support",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.mspss.family",
          "max": 7,
          "min": 1,
          "class": "resources",
          "construct": "Family support",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.mspss.friends",
          "max": 7,
          "min": 1,
          "class": "resources",
          "construct": "Friends support",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.mspss.overall",
          "max": 7,
          "min": 1,
          "class": "resources",
          "construct": "Overall perceived social support",
          "direction": "higher-reported-resource"
        }
      ],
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
      ]
    },
    {
      "key": "ipip-ipc-32",
      "title": "IPIP Interpersonal Circumplex — full 32-item profile",
      "questionCount": 32,
      "role": "descriptive",
      "dimensions": [
        {
          "key": "trait.ipipipc.pa",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Assured-Dominant (PA)",
          "direction": "non-normative"
        },
        {
          "key": "trait.ipipipc.bc",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Arrogant-Calculating (BC)",
          "direction": "non-normative"
        },
        {
          "key": "trait.ipipipc.de",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Cold-Hearted (DE)",
          "direction": "non-normative"
        },
        {
          "key": "trait.ipipipc.fg",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Aloof-Introverted (FG)",
          "direction": "non-normative"
        },
        {
          "key": "trait.ipipipc.hi",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Unassured-Submissive (HI)",
          "direction": "non-normative"
        },
        {
          "key": "trait.ipipipc.jk",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Unassuming-Ingenuous (JK)",
          "direction": "non-normative"
        },
        {
          "key": "trait.ipipipc.lm",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Warm-Agreeable (LM)",
          "direction": "non-normative"
        },
        {
          "key": "trait.ipipipc.no",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Gregarious-Extraverted (NO)",
          "direction": "non-normative"
        }
      ],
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
      ]
    },
    {
      "key": "ipip-via-r-social-intelligence-4",
      "title": "IPIP-VIA-R — Social / emotional awareness",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.social_intelligence",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Social / emotional awareness",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "c1d1b8f4-7e06-53e2-a5f8-539874959f6d",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:c8287dd0a258e65d78008fe4a8750e2a9bb15f106b7e1fb97a486c3004dc2afc",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-empathic-concern-10",
      "title": "IPIP — Empathic concern",
      "questionCount": 10,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.ipip.empathic_concern",
          "max": 50,
          "min": 10,
          "class": "trait",
          "construct": "Empathic concern",
          "direction": "non-normative"
        }
      ],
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
      ]
    },
    {
      "key": "ipip-via-r-teamwork-4",
      "title": "IPIP-VIA-R — Teamwork and loyalty",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.teamwork",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Teamwork and loyalty",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "2aab919b-5283-586d-a2e5-380c8267812c",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:b850792cb8635c46151e3dd808f74412c60fb7446425a22c459ba47a52c3d44e",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-fairness-4",
      "title": "IPIP-VIA-R — Fairness",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.fairness",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Fairness",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "25d4624c-2830-5180-adfc-a35c3215c638",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:22a111567e40a9aad6f40562fc4a9c993d262274d845933f72e960ddfe8d1b41",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-aspect-assertiveness-10",
      "title": "BFAS — Assertiveness (10-item aspect)",
      "questionCount": 10,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.bfas.assertiveness",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Assertiveness",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "8be9c7c3-f82b-440c-b3fb-073075fc5d08",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:0670dba0d23a348ff0b7d66dd5312c3a41ffcc2ed6ffeae42bab182432808b9b",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "ipip-negative-expressivity-10",
      "title": "IPIP — Negative Expressivity",
      "questionCount": 10,
      "role": "descriptive",
      "dimensions": [
        {
          "key": "trait.ipip.negative_expressivity",
          "max": 50,
          "min": 10,
          "class": "trait",
          "construct": "Negative Expressivity",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "15a996b5-1b78-5b97-afb2-b1c9ef2078b1",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:67982ec12cbd3608b12a25f900cda30916824da0f06b40e547ed4d7a22377021",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "ipip-via-r-forgiveness-4",
      "title": "IPIP-VIA-R — Forgiveness / mercy",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.forgiveness",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Forgiveness / mercy",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "4599d220-c3c1-5a32-acbb-3fce95d4bb4c",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:8e7c130cd2eebf63ed2f63a1a618649c62023b61295be76928ae6d5fbf329828",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "rses-10",
      "title": "Rosenberg Self-Esteem Scale",
      "questionCount": 10,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "resources.rses_10.total",
          "max": 30,
          "min": 0,
          "class": "resources",
          "construct": "Rosenberg Self-Esteem Scale (RSES)",
          "direction": "higher-reported-resource"
        }
      ],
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
      ]
    },
    {
      "key": "gse-10",
      "title": "General Self-Efficacy Scale (GSE)",
      "questionCount": 10,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "resources.gse.self_efficacy",
          "max": 40,
          "min": 10,
          "class": "resources",
          "construct": "General self-efficacy",
          "direction": "higher-reported-resource"
        }
      ],
      "pins": [
        {
          "id": "6b3e1ac6-397d-48a9-bfcd-29afec6f0410",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:77ecb7aa044ba29f753c1feb59a1792d9286007cccbcc0baede46413b0842406",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "ipip-aspect-withdrawal-10",
      "title": "IPIP Big Five Aspect — Tendency toward withdrawal",
      "questionCount": 10,
      "role": "state-context",
      "dimensions": [
        {
          "key": "trait.bfas.withdrawal",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Tendency toward withdrawal",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "47f0cced-c738-560f-a260-f5c93c17042c",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:fd781447ecae0ac836db3c84281ce92fa880f1a9bf9954769de0a8876def884d",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "mini-ipip-20",
      "title": "Personality tendencies",
      "questionCount": 20,
      "role": "descriptive",
      "dimensions": [],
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
      ]
    },
    {
      "key": "ipip-via-r-curiosity-4",
      "title": "IPIP-VIA-R — Curiosity",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.curiosity",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Curiosity",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "a73591ea-aa21-5dbd-a524-ed04ecbe688f",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:164ea9630780cbf614116351683339437b5c28cd7076117b0c7478eca37a1b13",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-emotion-decision-making-9",
      "title": "IPIP — Emotion-based decision-making",
      "questionCount": 9,
      "role": "descriptive",
      "dimensions": [
        {
          "key": "trait.ipip.emotion_based_decision_making",
          "max": 45,
          "min": 9,
          "class": "trait",
          "construct": "Emotion-based decision-making",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "13deba1e-e350-5593-85c7-30f2c9815cbd",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:85ba815ae4a2a57da10a5fbf0136fc0bbfbe0e5a32fc3011fe8ef0a34003d35b",
          "questionCount": 9
        }
      ]
    },
    {
      "key": "ipip-via-r-bravery-4",
      "title": "IPIP-VIA-R — Bravery and courage",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.bravery",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Bravery and courage",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "c239828d-da4c-5de2-9e50-aa38fad4ad32",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:bc7261e9a3b92dcb97e1d89384f5246f1b692cf426dacaf6250bee772da4620b",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-locus-of-control-internality-10",
      "title": "IPIP — Locus of Control: Internality",
      "questionCount": 10,
      "role": "descriptive",
      "dimensions": [
        {
          "key": "trait.ipip.locus_of_control_internality",
          "max": 50,
          "min": 10,
          "class": "trait",
          "construct": "Locus of Control: Internality",
          "direction": "non-normative"
        }
      ],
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
      ]
    },
    {
      "key": "ipip-locus-of-control-powerful-others-10",
      "title": "IPIP — Locus of Control: Powerful Others",
      "questionCount": 10,
      "role": "descriptive",
      "dimensions": [
        {
          "key": "trait.ipip.locus_of_control_powerful_others",
          "max": 50,
          "min": 10,
          "class": "trait",
          "construct": "Locus of Control: Powerful Others",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "60840db2-d128-5f62-82e5-3639499a218d",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:135162d59843a20ff512275d38966b8eac8f1bd3ded4e8ceb2a72103933bd2c8",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "ipip-via-r-honesty-4",
      "title": "IPIP-VIA-R — Honesty and integrity",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.honesty",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Honesty and integrity",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "706d25e1-bab7-564c-8807-f11bd01d0dca",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:556d8c7ab1afd8fe270f86ba3e0cf07c45478775ee81ad6d123e11318d28463f",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-perspective-4",
      "title": "IPIP-VIA-R — Perspective and wisdom",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.perspective",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Perspective and wisdom",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "11ebb81e-c150-5168-a235-c8d6ac948a0f",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:ad4652676d0ce2e1890ff30917656e529fcfef800cf1269702c9e6e92dfdad3e",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-judgment-4",
      "title": "IPIP-VIA-R — Judgment and open-mindedness",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.judgment",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Judgment and open-mindedness",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "ac939bcb-bfb1-51ba-bd84-ba22f6e45aa1",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:b17a253ce9f86ea60d57eaf24c3aafa71278536ab171ee3a4a2410291cecd638",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-neo120-c4-achievement-striving-4",
      "title": "IPIP-NEO-120 — Achievement striving",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.ipipneo120.achievement_striving",
          "max": 20,
          "min": 4,
          "class": "trait",
          "construct": "Achievement striving",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "d9cc6c57-7d74-4bd2-a6b0-fdf60bcb8854",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:ab068520ca055925759af636cd40039cafed6004b2891cf67a18cb9f3ae92a08",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-aspect-industriousness-10",
      "title": "IPIP Big Five Aspect — Industriousness",
      "questionCount": 10,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.bfas.industriousness",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Industriousness",
          "direction": "non-normative"
        }
      ],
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
      ]
    },
    {
      "key": "ipip-optimism-10",
      "title": "IPIP — Optimism",
      "questionCount": 10,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.ipip.optimism",
          "max": 50,
          "min": 10,
          "class": "trait",
          "construct": "Optimism",
          "direction": "non-normative"
        }
      ],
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
      ]
    },
    {
      "key": "ipip-via-r-perseverance-4",
      "title": "IPIP-VIA-R — Perseverance",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.perseverance",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Perseverance",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "39bc7056-3b0e-5377-aac8-34f30bb26676",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:7fdef804146664b189154653d856946b7d275b192b4b5832442418c2a41fda9d",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-neo120-c5-self-discipline-4",
      "title": "IPIP-NEO-120 — Self-discipline",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.ipipneo120.self_discipline",
          "max": 20,
          "min": 4,
          "class": "trait",
          "construct": "Self-discipline",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "fb005b63-652d-4ac2-bf42-a83315431eb2",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:66dc3e501b6ef9a8024a3e8c36418b3bcb62b7223221e2c0d0140643b937f8bc",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-self-regulation-4",
      "title": "IPIP-VIA-R — Self-regulation",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.self_regulation",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Self-regulation",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "01939380-b360-5430-956d-bb2a198621cd",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:d0d166e71c1e2cf196e680b9d97a6e113bb59541d1ddedd214e993c6a1ebddf4",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-aspect-orderliness-10",
      "title": "IPIP Big Five Aspect — Orderliness",
      "questionCount": 10,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.bfas.orderliness",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Orderliness",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "918240af-eb81-514b-ad1f-a7d9d6f60bff",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:93f411874648fb1734db5bf18b0721a8341067635284f22c34f9c160a7b18e55",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "ipip-neo120-c3-dutifulness-4",
      "title": "IPIP-NEO-120 — Dutifulness",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.ipipneo120.dutifulness",
          "max": 20,
          "min": 4,
          "class": "trait",
          "construct": "Dutifulness",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "3c9c7617-f08c-4d9b-ba77-f7620826834f",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:1b0e49db6307ec09da7972fadafe079296a46e012949ea70d3ba2a64baf683ce",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-neo120-c6-cautiousness-4",
      "title": "IPIP-NEO-120 — Cautiousness",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.ipipneo120.cautiousness",
          "max": 20,
          "min": 4,
          "class": "trait",
          "construct": "Cautiousness",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "529b9a96-f759-4e7c-8b2f-8a3b9c9323d0",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:b92897c2cde20a06bc0d2866ff957c8d1b0d2f5570094a7d6c6eb32c2c611f06",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-creativity-4",
      "title": "IPIP-VIA-R — Originality / creativity",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.creativity",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Originality / creativity",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "1833e942-2887-54cf-a1db-270e6c566b05",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:0abdbd7e8b1432dea5ad37eea960d71251284dcd59a0f25a702de0ec80687fef",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-love-of-learning-4",
      "title": "IPIP-VIA-R — Love of learning",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.love_of_learning",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Love of learning",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "e374c379-af17-5668-a535-2b0c5b0800a7",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:8bebcb8c5cfc649029a153f8818eb70f1bab039bb7daf51ce79d673eec4f3bb9",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-aspect-openness-10",
      "title": "IPIP Big Five Aspect — Openness to experience",
      "questionCount": 10,
      "role": "descriptive",
      "dimensions": [
        {
          "key": "trait.bfas.openness",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Openness to experience",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "0934a6ef-65e8-58ff-a897-ff021e4a863d",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:d5564f06da9690f2dbeb676a4b8aa2c19e4c2300a3930716d314f29975430838",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "ipip-aspect-volatility-10",
      "title": "IPIP Big Five Aspect — Emotional volatility",
      "questionCount": 10,
      "role": "state-context",
      "dimensions": [
        {
          "key": "trait.bfas.volatility",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Emotional volatility",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "d6277cc3-f343-5576-afc4-2a4717387448",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:ae14c686ba6291bbe82550dfc4d2936ac7897d389439b9a5c654bb7f9d097154",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "ipip-via-r-hope-4",
      "title": "IPIP-VIA-R — Hope / optimism",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.hope",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Hope / optimism",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "6b803c55-e713-5110-a125-b8bb7e613914",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:81ace526b975bdc6178023cded42686939c21314b44b600944b5278d5e3889e3",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-zest-4",
      "title": "IPIP-VIA-R — Vitality / zest",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.zest",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Vitality / zest",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "c7da129b-23b9-5b9d-a92b-b8b13e6cf482",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:1e54753d89c37efd782cc28eb2b70862c83417daf08d1af419a07a1f007f32ee",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-gratitude-4",
      "title": "IPIP-VIA-R — Gratitude",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.gratitude",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Gratitude",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "7d57d976-9ac3-5f0f-a1c0-dc6c6ff4cde9",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:14393dab628bd5effafac43818528c5a088f6eb83336da4ab03d1d7eec6d555b",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-appreciation-beauty-4",
      "title": "IPIP-VIA-R — Appreciation of beauty",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.appreciation_beauty",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Appreciation of beauty",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "4282c169-808a-5a23-9c3e-bac9d2696a8d",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:803f2b30412509f8a40861ce8cb34adb04285a78c17668f1438902e84cd4bb31",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-responsive-joy-10",
      "title": "IPIP — Responsive joy",
      "questionCount": 10,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.ipip.responsive_joy",
          "max": 50,
          "min": 10,
          "class": "trait",
          "construct": "Responsive joy",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "00089afb-3905-5e84-8efb-f0566342aff5",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:191b04f9610931d98dab5270fc733c687a8bd05c5cc21cf052ce5e952397538c",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "ipip-via-r-kindness-4",
      "title": "IPIP-VIA-R — Kindness and generosity",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.kindness",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Kindness and generosity",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "bebfef64-55f3-5bc7-81b9-058149ceb837",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:887836e3284a7f0ada34a5b13a03211baf47e4080ff8ca32d045062f6c1fd461",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "compassion-scale",
      "title": "Compassion Scale (CS)",
      "questionCount": 16,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "resources.cs.total",
          "max": 5,
          "min": 1,
          "class": "resources",
          "construct": "Compassion toward others — total mean",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.cs.kindness",
          "max": 5,
          "min": 1,
          "class": "resources",
          "construct": "Kindness toward others",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.cs.common_humanity",
          "max": 5,
          "min": 1,
          "class": "resources",
          "construct": "Common humanity",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.cs.mindfulness",
          "max": 5,
          "min": 1,
          "class": "resources",
          "construct": "Mindful attention to others",
          "direction": "higher-reported-resource"
        },
        {
          "key": "resources.cs.indifference_reversed",
          "max": 5,
          "min": 1,
          "class": "resources",
          "construct": "Indifference (reverse-scored: higher means less indifference)",
          "direction": "higher-reported-resource"
        }
      ],
      "pins": [
        {
          "id": "a5cb84ed-75bd-59e0-adba-64bfa1626cca",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:0b77d1eb4e39a6a91eb461447dbec57c4b879ecff2c20e80eec36dd2e04578bb",
          "questionCount": 16
        }
      ]
    },
    {
      "key": "ipip-responsive-distress-10",
      "title": "IPIP — Responsive distress",
      "questionCount": 10,
      "role": "descriptive",
      "dimensions": [
        {
          "key": "trait.ipip.responsive_distress",
          "max": 50,
          "min": 10,
          "class": "trait",
          "construct": "Responsive distress",
          "direction": "non-normative"
        }
      ],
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
      ]
    },
    {
      "key": "ipip-neo120-e3-assertiveness-4",
      "title": "IPIP-NEO-120 — Assertiveness",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.ipipneo120.assertiveness",
          "max": 20,
          "min": 4,
          "class": "trait",
          "construct": "Assertiveness",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "8c947960-add8-48c8-bc52-6fb11bd65875",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:777caa38c85752e262ca368b11a1991a312658dad938b28ba8b64b61e8ba6b74",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-locus-of-control-chance-10",
      "title": "IPIP — Locus of Control: Chance",
      "questionCount": 10,
      "role": "descriptive",
      "dimensions": [
        {
          "key": "trait.ipip.locus_of_control_chance",
          "max": 50,
          "min": 10,
          "class": "trait",
          "construct": "Locus of Control: Chance",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "8dc8c30d-7a4c-59eb-aab8-6ff7eaac9bf0",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:512a1d975a5293c2ae3d62d9249d2ba7d9fb405ed9ecb214b79d7000654ecbb3",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "ipip-via-r-humility-4",
      "title": "IPIP-VIA-R — Modesty and humility",
      "questionCount": 4,
      "role": "descriptive",
      "dimensions": [
        {
          "key": "trait.via.humility",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Modesty and humility",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "8a90f626-0a76-5f05-833f-8bf0ce92e104",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:5bcff404b1883a8b73d564787302bc08688c24aac171d8be81f87965723a8522",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-leadership-4",
      "title": "IPIP-VIA-R — Leadership",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.leadership",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Leadership",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "cff96f74-e0b3-5ccb-a648-cb004d993ec7",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:0e35d422e46f0067da10b8cfd2be5e799f89c772b923887e304976118df54171",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-via-r-prudence-4",
      "title": "IPIP-VIA-R — Prudence",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.prudence",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Prudence",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "b0911a40-a3fc-5312-b6ab-d367fd5d40fc",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:378ce5934077db88064204f68071acfee97b893c1a0244ec1371b2c2d6033041",
          "questionCount": 4
        }
      ]
    },
    {
      "key": "ipip-cognitive-failures-10",
      "title": "IPIP — Cognitive Failures",
      "questionCount": 10,
      "role": "state-context",
      "dimensions": [
        {
          "key": "trait.ipip.cognitive_failures",
          "max": 50,
          "min": 10,
          "class": "trait",
          "construct": "Cognitive Failures",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "4b0e396a-4d7d-577e-87a6-0010a0511f26",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:afec7759133dd9096a976ea765f6ddb1b1b8f56f1427585bd78a41120cb49257",
          "questionCount": 10
        }
      ]
    },
    {
      "key": "ipip-via-r-humor-4",
      "title": "IPIP-VIA-R — Humor / playfulness",
      "questionCount": 4,
      "role": "quality-resource",
      "dimensions": [
        {
          "key": "trait.via.humor",
          "max": 5,
          "min": 1,
          "class": "trait",
          "construct": "Humor / playfulness",
          "direction": "non-normative"
        }
      ],
      "pins": [
        {
          "id": "972393f1-2f84-510b-aeac-b97fe99dd69c",
          "locale": "en",
          "version": "v1",
          "translationVersion": "original-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:65c42bba797dac55a98d47c5e5e28877259ad71283a106e15888565807d8e081",
          "questionCount": 4
        }
      ]
    }
  ],
  "defaultRevision": {
    "schema": "hh.self-discovery.v16.revision.v1",
    "number": 1,
    "placements": [
      {
        "id": "sd16:gad-7",
        "key": "gad-7",
        "lesson": 1,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:erq",
        "key": "erq",
        "lesson": 1,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-attending-to-emotions-10",
        "key": "ipip-attending-to-emotions-10",
        "lesson": 1,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:cbi-personal",
        "key": "cbi-personal",
        "lesson": 2,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:cdc-healthy-days-symptoms",
        "key": "cdc-healthy-days-symptoms",
        "lesson": 2,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:brcs",
        "key": "brcs",
        "lesson": 2,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:phq-9",
        "key": "phq-9",
        "lesson": 3,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:mhc-sf",
        "key": "mhc-sf",
        "lesson": 3,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:scs-sf",
        "key": "scs-sf",
        "lesson": 3,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:phq-15",
        "key": "phq-15",
        "lesson": 4,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:brief-maia-2",
        "key": "brief-maia-2",
        "lesson": 4,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:cdc-hrqol-4",
        "key": "cdc-hrqol-4",
        "lesson": 4,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-capacity-for-love-4",
        "key": "ipip-via-r-capacity-for-love-4",
        "lesson": 5,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-neo120-a1-trust-4",
        "key": "ipip-neo120-a1-trust-4",
        "lesson": 5,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-positive-expressivity-9",
        "key": "ipip-positive-expressivity-9",
        "lesson": 5,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:mspss",
        "key": "mspss",
        "lesson": 6,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-ipc-32",
        "key": "ipip-ipc-32",
        "lesson": 6,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-social-intelligence-4",
        "key": "ipip-via-r-social-intelligence-4",
        "lesson": 6,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-empathic-concern-10",
        "key": "ipip-empathic-concern-10",
        "lesson": 7,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-teamwork-4",
        "key": "ipip-via-r-teamwork-4",
        "lesson": 7,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-fairness-4",
        "key": "ipip-via-r-fairness-4",
        "lesson": 7,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-aspect-assertiveness-10",
        "key": "ipip-aspect-assertiveness-10",
        "lesson": 8,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-negative-expressivity-10",
        "key": "ipip-negative-expressivity-10",
        "lesson": 8,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-forgiveness-4",
        "key": "ipip-via-r-forgiveness-4",
        "lesson": 8,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:rses-10",
        "key": "rses-10",
        "lesson": 9,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:gse-10",
        "key": "gse-10",
        "lesson": 9,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-aspect-withdrawal-10",
        "key": "ipip-aspect-withdrawal-10",
        "lesson": 9,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:mini-ipip-20",
        "key": "mini-ipip-20",
        "lesson": 10,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-curiosity-4",
        "key": "ipip-via-r-curiosity-4",
        "lesson": 10,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-emotion-decision-making-9",
        "key": "ipip-emotion-decision-making-9",
        "lesson": 10,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-bravery-4",
        "key": "ipip-via-r-bravery-4",
        "lesson": 11,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-locus-of-control-internality-10",
        "key": "ipip-locus-of-control-internality-10",
        "lesson": 11,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-locus-of-control-powerful-others-10",
        "key": "ipip-locus-of-control-powerful-others-10",
        "lesson": 11,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-honesty-4",
        "key": "ipip-via-r-honesty-4",
        "lesson": 12,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-perspective-4",
        "key": "ipip-via-r-perspective-4",
        "lesson": 12,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-judgment-4",
        "key": "ipip-via-r-judgment-4",
        "lesson": 12,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-neo120-c4-achievement-striving-4",
        "key": "ipip-neo120-c4-achievement-striving-4",
        "lesson": 13,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-aspect-industriousness-10",
        "key": "ipip-aspect-industriousness-10",
        "lesson": 13,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-optimism-10",
        "key": "ipip-optimism-10",
        "lesson": 13,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-perseverance-4",
        "key": "ipip-via-r-perseverance-4",
        "lesson": 14,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-neo120-c5-self-discipline-4",
        "key": "ipip-neo120-c5-self-discipline-4",
        "lesson": 14,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-self-regulation-4",
        "key": "ipip-via-r-self-regulation-4",
        "lesson": 14,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-aspect-orderliness-10",
        "key": "ipip-aspect-orderliness-10",
        "lesson": 15,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-neo120-c3-dutifulness-4",
        "key": "ipip-neo120-c3-dutifulness-4",
        "lesson": 15,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-neo120-c6-cautiousness-4",
        "key": "ipip-neo120-c6-cautiousness-4",
        "lesson": 15,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-creativity-4",
        "key": "ipip-via-r-creativity-4",
        "lesson": 16,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-via-r-love-of-learning-4",
        "key": "ipip-via-r-love-of-learning-4",
        "lesson": 16,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-aspect-openness-10",
        "key": "ipip-aspect-openness-10",
        "lesson": 16,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "sd16:ipip-aspect-volatility-10",
        "key": "ipip-aspect-volatility-10",
        "lesson": 1,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-via-r-hope-4",
        "key": "ipip-via-r-hope-4",
        "lesson": 2,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-via-r-zest-4",
        "key": "ipip-via-r-zest-4",
        "lesson": 3,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-via-r-gratitude-4",
        "key": "ipip-via-r-gratitude-4",
        "lesson": 3,
        "order": 5,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-via-r-appreciation-beauty-4",
        "key": "ipip-via-r-appreciation-beauty-4",
        "lesson": 4,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-responsive-joy-10",
        "key": "ipip-responsive-joy-10",
        "lesson": 5,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-via-r-kindness-4",
        "key": "ipip-via-r-kindness-4",
        "lesson": 7,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:compassion-scale",
        "key": "compassion-scale",
        "lesson": 7,
        "order": 5,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-responsive-distress-10",
        "key": "ipip-responsive-distress-10",
        "lesson": 7,
        "order": 6,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-neo120-e3-assertiveness-4",
        "key": "ipip-neo120-e3-assertiveness-4",
        "lesson": 8,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-locus-of-control-chance-10",
        "key": "ipip-locus-of-control-chance-10",
        "lesson": 11,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-via-r-humility-4",
        "key": "ipip-via-r-humility-4",
        "lesson": 12,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-via-r-leadership-4",
        "key": "ipip-via-r-leadership-4",
        "lesson": 13,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-via-r-prudence-4",
        "key": "ipip-via-r-prudence-4",
        "lesson": 15,
        "order": 4,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-cognitive-failures-10",
        "key": "ipip-cognitive-failures-10",
        "lesson": 15,
        "order": 5,
        "enabled": false,
        "tier": "B"
      },
      {
        "id": "sd16:ipip-via-r-humor-4",
        "key": "ipip-via-r-humor-4",
        "lesson": 16,
        "order": 4,
        "enabled": false,
        "tier": "B"
      }
    ]
  }
});
export function compileV16Course(revision,catalog=V16_CATALOG){
 need(revision?.schema==="hh.self-discovery.v16.revision.v1"&&Number.isSafeInteger(revision.number)&&revision.number>=1&&Array.isArray(revision.placements),"V16_INVALID_REVISION");
 const methods=new Map(catalog.methods.map(m=>[m.key,m]));
 need(revision.placements.length===methods.size,"V16_RETAIN_CATALOG");
 const ids=new Set(),order=new Set();
 const all=revision.placements.map(p=>{
  need(p&&Object.keys(p).sort().join(",")==="enabled,id,key,lesson,order,tier","V16_INVALID_PLACEMENT");
  const m=methods.get(p.key);
  need(m&&p.id==="sd16:"+p.key&&!ids.has(p.id),"V16_UNKNOWN_OR_DUPLICATE_METHOD");
  need(Number.isInteger(p.lesson)&&p.lesson>=1&&p.lesson<=16&&Number.isInteger(p.order)&&p.order>=1&&p.order<=1000&&typeof p.enabled==="boolean"&&["A","B"].includes(p.tier),"V16_INVALID_PLACEMENT");
  const position=p.lesson+":"+p.order;
  need(!order.has(position),"V16_DUPLICATE_ORDER");
  ids.add(p.id);order.add(position);
  return {...p,method:m};
 });
 const active=all.filter(p=>p.enabled);
 const modules=catalog.modules.map(m=>({...m,lessons:m.lessons.map(l=>({...l,tests:active.filter(p=>p.lesson===l.number).sort((a,b)=>a.order-b.order)}))}));
 return deepFreeze({number:revision.number,modules,all,active,totals:{tests:active.length,questions:active.reduce((s,p)=>s+p.method.questionCount,0)}});
}

export function editV16Revision(current,expectedNumber,changes,catalog=V16_CATALOG){
 compileV16Course(current,catalog);
 need(current.number===expectedNumber&&current.number<Number.MAX_SAFE_INTEGER,"V16_STALE_REVISION");
 need(Array.isArray(changes)&&changes.length>0&&changes.length<=catalog.methods.length,"V16_INVALID_CHANGES");
 const next=current.placements.map(p=>({...p})),byId=new Map(next.map(p=>[p.id,p])),seen=new Set();
 for(const change of changes){
  need(change&&typeof change==="object"&&Object.keys(change).every(k=>["id","enabled","lesson","order","tier"].includes(k))&&Object.keys(change).length>1,"V16_INVALID_CHANGE");
  const p=byId.get(change.id);need(p&&!seen.has(p.id),"V16_UNKNOWN_OR_DUPLICATE_CHANGE");seen.add(p.id);
  Object.assign(p,change);
 }
 need(next.some((p,i)=>["enabled","lesson","order","tier"].some(k=>p[k]!==current.placements[i][k])),"V16_NO_CHANGE");
 const revision={schema:current.schema,number:current.number+1,placements:next};
 compileV16Course(revision,catalog);return deepFreeze(revision);
}

function exactV16Pin(pin,definition){
 return Boolean(pin&&definition&&definition.id===pin.id&&definition.version===pin.version&&definition.instrumentLocale===pin.locale&&definition.translationVersion===pin.translationVersion&&definition.scoringVersion===pin.scoringVersion&&definition.contentHash===pin.contentHash&&definition.questions?.length===pin.questionCount);
}

export function canLaunchV16(placement,pin,entry,dbRow,canonicalGate){
 if(!placement?.enabled||!pin||!placement.method?.pins.some(p=>Object.keys(pin).length===Object.keys(p).length&&Object.keys(p).every(k=>p[k]===pin[k]))||typeof canonicalGate!=="function")return false;
 const d=entry?.definition;
 if(entry?.key!==placement.key||!entry.selectable||entry.free!==true||entry.rightsStatus!=="cleared"||!d||d.key!==placement.key||!exactV16Pin(pin,d))return false;
 if(!dbRow||dbRow.status!=="published"||dbRow.definition_key!==placement.key||dbRow.id!==pin.id||dbRow.definition_version!==pin.version||dbRow.instrument_locale!==pin.locale||dbRow.translation_version!==pin.translationVersion||dbRow.scoring_version!==pin.scoringVersion||dbRow.content_hash!==pin.contentHash||!Array.isArray(dbRow.questions)||dbRow.questions.length!==pin.questionCount)return false;
 // This is an additional gate; existing canonical permission, managed safety, explicit opt-in and owner authorization must succeed.
 return canonicalGate(placement,pin,entry,dbRow)===true;
}

export function matchesV16Measurement(placement,row,owner,verify){
 if(!owner||!row||!row.id||row.accountId!==owner||row.definitionKey!==placement?.key||typeof verify!=="function")return false;
 return placement.method.pins.some(p=>row.definitionId===p.id&&row.definitionVersion===p.version&&row.instrumentLocale===p.locale&&row.translationVersion===p.translationVersion&&row.scoringVersion===p.scoringVersion&&row.contentHash===p.contentHash)&&verify(row)===true;
}

export function lessonV16Coverage(lesson,measuredIds,availableIds){
 const configured=lesson.tests.map(p=>p.id),measured=new Set(measuredIds),available=new Set(availableIds);
 const covered=configured.filter(id=>measured.has(id)).length;
 const outstanding=configured.filter(id=>!measured.has(id)&&available.has(id)).length;
 const unavailable=configured.length-covered-outstanding;
 return {configured:configured.length,covered,outstanding,unavailable,complete:configured.length>0&&covered===configured.length,canAdvance:outstanding===0};
}
