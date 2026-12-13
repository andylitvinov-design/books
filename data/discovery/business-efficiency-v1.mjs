// Immutable source-pinned curriculum. Candidate pins are not admission; held methods have no invented definitions.
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v}
export const BUSINESS_EFFICIENCY_CATALOG=freeze({
  "schema": "hh.discovery.catalog.v1",
  "courseId": "business-efficiency",
  "revisionSchema": "hh.discovery.business-efficiency.revision.v1",
  "release": "hh-business-efficiency-20261210-r1",
  "title": {
    "ru": "Бизнес-эффективность",
    "en": "Business Effectiveness",
    "es": "Eficacia empresarial"
  },
  "status": "review",
  "audience": "individual-development",
  "modules": [
    {
      "id": "resources",
      "title": {
        "ru": "Энергия и устойчивость",
        "en": "Energy and resilience",
        "es": "Energía y resiliencia"
      },
      "lessons": [
        {
          "id": "be1-l01",
          "number": 1,
          "title": {
            "ru": "Рабочая нагрузка и ресурс",
            "en": "Workload and energy",
            "es": "Carga laboral y energía"
          }
        },
        {
          "id": "be1-l02",
          "number": 2,
          "title": {
            "ru": "Восстановление и стрессоустойчивость",
            "en": "Recovery and resilience",
            "es": "Recuperación y resiliencia"
          }
        },
        {
          "id": "be1-l03",
          "number": 3,
          "title": {
            "ru": "Эмоции в рабочем контексте",
            "en": "Emotions at work",
            "es": "Emociones en el trabajo"
          }
        },
        {
          "id": "be1-l04",
          "number": 4,
          "title": {
            "ru": "Вовлечённость и мотивация",
            "en": "Engagement and motivation",
            "es": "Compromiso y motivación"
          }
        }
      ]
    },
    {
      "id": "execution",
      "title": {
        "ru": "Самоорганизация и результативность",
        "en": "Self-management and execution",
        "es": "Autogestión y ejecución"
      },
      "lessons": [
        {
          "id": "be1-l05",
          "number": 5,
          "title": {
            "ru": "Цели и уверенность в действиях",
            "en": "Goals and confidence",
            "es": "Metas y confianza"
          }
        },
        {
          "id": "be1-l06",
          "number": 6,
          "title": {
            "ru": "Фокус и выполнение задач",
            "en": "Focus and follow-through",
            "es": "Enfoque y cumplimiento"
          }
        },
        {
          "id": "be1-l07",
          "number": 7,
          "title": {
            "ru": "Организация и ответственность",
            "en": "Organization and responsibility",
            "es": "Organización y responsabilidad"
          }
        },
        {
          "id": "be1-l08",
          "number": 8,
          "title": {
            "ru": "Качество решений",
            "en": "Decision quality",
            "es": "Calidad de decisiones"
          }
        }
      ]
    },
    {
      "id": "teams",
      "title": {
        "ru": "Коммуникация и команда",
        "en": "Communication and teamwork",
        "es": "Comunicación y equipo"
      },
      "lessons": [
        {
          "id": "be1-l09",
          "number": 9,
          "title": {
            "ru": "Доверие и сотрудничество",
            "en": "Trust and collaboration",
            "es": "Confianza y colaboración"
          }
        },
        {
          "id": "be1-l10",
          "number": 10,
          "title": {
            "ru": "Границы и обратная связь",
            "en": "Boundaries and feedback",
            "es": "Límites y retroalimentación"
          }
        },
        {
          "id": "be1-l11",
          "number": 11,
          "title": {
            "ru": "Эмпатия и справедливость",
            "en": "Empathy and fairness",
            "es": "Empatía y equidad"
          }
        },
        {
          "id": "be1-l12",
          "number": 12,
          "title": {
            "ru": "Психологическая безопасность и среда",
            "en": "Psychological safety and work environment",
            "es": "Seguridad psicológica y entorno"
          }
        }
      ]
    },
    {
      "id": "growth",
      "title": {
        "ru": "Лидерство и профессиональное развитие",
        "en": "Leadership and professional growth",
        "es": "Liderazgo y desarrollo profesional"
      },
      "lessons": [
        {
          "id": "be1-l13",
          "number": 13,
          "title": {
            "ru": "Инициатива и влияние",
            "en": "Initiative and influence",
            "es": "Iniciativa e influencia"
          }
        },
        {
          "id": "be1-l14",
          "number": 14,
          "title": {
            "ru": "Креативность и адаптация",
            "en": "Creativity and adaptation",
            "es": "Creatividad y adaptación"
          }
        },
        {
          "id": "be1-l15",
          "number": 15,
          "title": {
            "ru": "Обучение и профессиональный рост",
            "en": "Learning and development",
            "es": "Aprendizaje y desarrollo"
          }
        },
        {
          "id": "be1-l16",
          "number": 16,
          "title": {
            "ru": "Профессиональные интересы и план действий",
            "en": "Career interests and action plan",
            "es": "Intereses profesionales y plan de acción"
          }
        }
      ]
    }
  ],
  "methods": [
    {
      "key": "cbi-work",
      "title": "Copenhagen Burnout Inventory — Work Burnout",
      "kind": "assessment",
      "labels": {
        "ru": "Рабочее выгорание (CBI)",
        "en": "Work-related burnout (CBI)",
        "es": "Agotamiento laboral (CBI)"
      },
      "questionCount": 7,
      "role": "state-context",
      "dimensions": [
        {
          "key": "symptoms.cbi_work.total",
          "max": 100,
          "min": 0,
          "class": "symptoms",
          "construct": "Copenhagen Burnout Inventory (CBI): Work-Related Burnout",
          "direction": "lower-reported-difficulty"
        }
      ],
      "pins": [
        {
          "id": "8126f9c4-3930-5618-a7ad-4d07a14081ce",
          "locale": "en",
          "version": "v1",
          "translationVersion": "official-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:a24afa8d64328d749f6402c59c29422f5149b0f757404e9f1dd8841cf89b897e",
          "questionCount": 7
        },
        {
          "id": "cf828fa2-2ff6-4399-8c33-47861eb26a08",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-20261212-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:0a24f97a00c53b61d733602a1dc216bed19fe44e85ae50964e2b48b9abd2a870",
          "questionCount": 7
        }
      ],
      "sourceReview": "candidate"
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
        },
        {
          "id": "bae35038-a0ad-874b-8c5a-137beeda1829",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v16-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:1b3ffdbd8ea69abb99b783b77fd9280c268b7ad26fea79c9626f06e7ae76e626",
          "questionCount": 6
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Личное выгорание (CBI)",
        "en": "Personal burnout (CBI)",
        "es": "Agotamiento personal (CBI)"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l01-activity",
      "title": "Workload map",
      "labels": {
        "ru": "Карта нагрузки",
        "en": "Workload map",
        "es": "Mapa de carga"
      },
      "kind": "practice",
      "questionCount": 0,
      "instructions": {
        "ru": "Выберите один источник нагрузки и один доступный способ восстановления. Запланируйте конкретную паузу на сегодня.",
        "en": "Identify one demand and one available recovery resource. Plan a concrete break today.",
        "es": "Identifica una demanda y un recurso de recuperación. Planifica una pausa concreta hoy."
      }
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
        },
        {
          "id": "d1ca04ed-56f1-8ad1-aa0a-9bf23d481c47",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v16-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:cc700bd27a4eba370e5ac9925bd3469b87fe929577be84849d20f48658c7b462",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Устойчивое совладание (BRCS)",
        "en": "Resilient coping (BRCS)",
        "es": "Afrontamiento resiliente (BRCS)"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "cbi-client",
      "title": "Copenhagen Burnout Inventory — Client Burnout",
      "kind": "assessment",
      "labels": {
        "ru": "Выгорание при работе с людьми (CBI)",
        "en": "Client-related burnout (CBI)",
        "es": "Agotamiento por trato con clientes (CBI)"
      },
      "questionCount": 6,
      "role": "state-context",
      "dimensions": [
        {
          "key": "symptoms.cbi_client.total",
          "max": 100,
          "min": 0,
          "class": "symptoms",
          "construct": "Copenhagen Burnout Inventory (CBI): Client-Related Burnout",
          "direction": "lower-reported-difficulty"
        }
      ],
      "pins": [
        {
          "id": "a5cf2148-cec2-5f6a-a91b-0e1427e7cb17",
          "locale": "en",
          "version": "v1",
          "translationVersion": "official-en-v1",
          "scoringVersion": "v1",
          "contentHash": "sha256:0365a10d247c864ade245ed1b2a34f0ac545156eb514d13b5bad66566ce6e616",
          "questionCount": 6
        },
        {
          "id": "9d2130f7-638c-48a8-8eb9-b0baa07526b4",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-20261212-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:b9080d7076d1d42bdfc020cc890ffdb17808990df1749c7a44d0fdad7d9a58f3",
          "questionCount": 6
        }
      ],
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l02-activity",
      "title": "Recovery pause",
      "labels": {
        "ru": "Пауза восстановления",
        "en": "Recovery pause",
        "es": "Pausa de recuperación"
      },
      "kind": "practice",
      "questionCount": 0,
      "instructions": {
        "ru": "Сделайте короткую спокойную паузу. Определите одну рабочую границу, которая поможет восстановлению.",
        "en": "Take a short calm pause. Identify one work boundary that supports recovery.",
        "es": "Haz una pausa tranquila. Identifica un límite laboral que favorezca la recuperación."
      }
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
        },
        {
          "id": "c27075a1-7746-8b10-9c70-9a027ad34960",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v16-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:48841ee318db5f4f1eed6cbe787da06706d68518c73a88454bee3ae0537617e0",
          "questionCount": 10
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Регуляция эмоций (ERQ)",
        "en": "Emotion regulation (ERQ)",
        "es": "Regulación emocional (ERQ)"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "6b7d9034-3af3-5422-aae0-cfc7a8b47944",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:12b6d2b60e762233571018678693a61b644ca9328f488f932a224e9928559e51",
          "questionCount": 10
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Внимание к эмоциям",
        "en": "Attending to emotions",
        "es": "Atención a las emociones"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l03-activity",
      "title": "Work scenario",
      "labels": {
        "ru": "Рабочая ситуация",
        "en": "Work scenario",
        "es": "Situación laboral"
      },
      "kind": "coaching",
      "questionCount": 0,
      "instructions": {
        "ru": "Вспомните недавнее рабочее событие. Отделите факты, эмоции и возможный следующий шаг.",
        "en": "Recall a recent work event. Separate facts, emotions and a possible next step.",
        "es": "Recuerda un hecho laboral reciente. Separa hechos, emociones y un próximo paso posible."
      }
    },
    {
      "key": "uwes-9",
      "title": "Work engagement (UWES-9)",
      "kind": "assessment",
      "labels": {
        "ru": "Рабочая вовлечённость (UWES-9)",
        "en": "Work engagement (UWES-9)",
        "es": "Compromiso laboral (UWES-9)"
      },
      "questionCount": 0,
      "pins": [],
      "dimensions": [],
      "role": "unreviewed",
      "sourceReview": "held"
    },
    {
      "key": "mwms",
      "title": "Work motivation (MWMS)",
      "kind": "assessment",
      "labels": {
        "ru": "Рабочая мотивация (MWMS)",
        "en": "Work motivation (MWMS)",
        "es": "Motivación laboral (MWMS)"
      },
      "questionCount": 0,
      "pins": [],
      "dimensions": [],
      "role": "unreviewed",
      "sourceReview": "held"
    },
    {
      "key": "be1-l04-activity",
      "title": "My source of motivation",
      "labels": {
        "ru": "Мой источник мотивации",
        "en": "My source of motivation",
        "es": "Mi fuente de motivación"
      },
      "kind": "reflection",
      "questionCount": 0,
      "instructions": {
        "ru": "Назовите задачу, которая придаёт смысл работе, и одну, которую можно изменить или обсудить.",
        "en": "Name a task that gives work meaning and one you could change or discuss.",
        "es": "Nombra una tarea que da sentido a tu trabajo y otra que podrías cambiar o conversar."
      }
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
        },
        {
          "id": "b6d07db1-5eb0-8008-b0f8-9996aa3e1e15",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v16-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:25369cddd0c52d8f07e4e3ab94e21d5695fa6983d7935b0cda56994e50725528",
          "questionCount": 10
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Самоэффективность (GSE)",
        "en": "Self-efficacy (GSE)",
        "es": "Autoeficacia (GSE)"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "59b971e3-a7ba-5e93-a7a8-bdc7b6a226af",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:3722cbbe141b951f18be975bbaf54a95818ea1ddde001dc12fefd78d4422ba8a",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Стремление к достижениям",
        "en": "Achievement striving",
        "es": "Orientación al logro"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l05-activity",
      "title": "One measurable goal",
      "labels": {
        "ru": "Одна измеримая цель",
        "en": "One measurable goal",
        "es": "Una meta medible"
      },
      "kind": "practice",
      "questionCount": 0,
      "instructions": {
        "ru": "Опишите результат недели, критерий выполнения и первый доступный шаг.",
        "en": "Describe a weekly outcome, a completion criterion and the first achievable step.",
        "es": "Describe un resultado semanal, un criterio de cumplimiento y el primer paso posible."
      }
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
        },
        {
          "id": "b843ed57-f053-50f8-a345-9be9486a502e",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:83162bcd9a3d27b393005720a426169a83d76bd7cafbf8536629d92b49f9c014",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Самодисциплина",
        "en": "Self-discipline",
        "es": "Autodisciplina"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "ff188d3b-8998-5788-a1d0-32856f5b1a25",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:f8fa824e783e1c2a47bc5d24f32d53255f44575bed13ac3655fba7fa38fb23a2",
          "questionCount": 10
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Трудолюбие",
        "en": "Industriousness",
        "es": "Diligencia"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l06-activity",
      "title": "Focus block",
      "labels": {
        "ru": "Блок внимания",
        "en": "Focus block",
        "es": "Bloque de atención"
      },
      "kind": "practice",
      "questionCount": 0,
      "instructions": {
        "ru": "Выберите одну приоритетную задачу и выделите защищённый блок времени для неё.",
        "en": "Choose one priority task and reserve a protected block of time.",
        "es": "Elige una tarea prioritaria y reserva un bloque de tiempo protegido."
      }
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
        },
        {
          "id": "3578e5b0-bb86-5932-aaa8-7a8dc5c8b0db",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:a2e6037e3b2a5efb0c4b4ee877628b6949081abf7da264c21744a6fdfca6ce6c",
          "questionCount": 10
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Организованность",
        "en": "Orderliness",
        "es": "Organización"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "99cbed8e-bafe-5dcc-a4b3-1e96265c2592",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:fed0adb06db6d5e2546038a4b4479f36e0610d09d414f919b08559375b322bf3",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Ответственность",
        "en": "Dutifulness",
        "es": "Responsabilidad"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l07-activity",
      "title": "Commitment audit",
      "labels": {
        "ru": "Аудит обязательств",
        "en": "Commitment audit",
        "es": "Revisión de compromisos"
      },
      "kind": "reflection",
      "questionCount": 0,
      "instructions": {
        "ru": "Разделите обязательства на выполнить, согласовать, делегировать или отменить.",
        "en": "Sort commitments into do, renegotiate, delegate or cancel.",
        "es": "Clasifica compromisos en hacer, renegociar, delegar o cancelar."
      }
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
        },
        {
          "id": "c4be6b82-a3be-5c3a-aedf-52a55fde50ce",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:feded673eda8a074e11f69ec117d6520a1abe09cb762626fd2928d9625f6bb4c",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Осмотрительность",
        "en": "Cautiousness",
        "es": "Prudencia"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "edf55e35-ea6d-5d46-a63e-72d1eddb8c14",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:34ee8522b09e302fdd387bbd2e92bcc3cb3ce316a9bb937841a8d8f756b615b5",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Взвешенность суждений",
        "en": "Judgment",
        "es": "Juicio reflexivo"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l08-activity",
      "title": "Two decision options",
      "labels": {
        "ru": "Два варианта решения",
        "en": "Two decision options",
        "es": "Dos opciones de decisión"
      },
      "kind": "coaching",
      "questionCount": 0,
      "instructions": {
        "ru": "Сравните два решения по фактам, рискам и обратимости. Выберите небольшой проверяемый шаг.",
        "en": "Compare two options by evidence, risks and reversibility. Choose a small testable step.",
        "es": "Compara dos opciones según evidencia, riesgos y reversibilidad. Elige un paso comprobable."
      }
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
        },
        {
          "id": "2a75a125-7102-58db-ade1-cd3b3c20ccdc",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:2b4691f1028b64ff98ecc2a62e1f151e808e82ece55ec9995f3abf1fe10c5d16",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Командная работа",
        "en": "Teamwork",
        "es": "Trabajo en equipo"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "2c438806-46cc-5ea3-abab-1c6ba6346338",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:a0281265e6dce063d1e6d602433f78c450f6f694ed9d156b9d3d6b8574dd9637",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Доверие",
        "en": "Trust",
        "es": "Confianza"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l09-activity",
      "title": "Collaboration agreement",
      "labels": {
        "ru": "Договорённость о сотрудничестве",
        "en": "Collaboration agreement",
        "es": "Acuerdo de colaboración"
      },
      "kind": "practice",
      "questionCount": 0,
      "instructions": {
        "ru": "Сформулируйте одну ясную взаимную договорённость о задаче, сроке и помощи.",
        "en": "Formulate one clear mutual agreement about a task, deadline and support.",
        "es": "Formula un acuerdo mutuo claro sobre tarea, plazo y apoyo."
      }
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
        },
        {
          "id": "a273eded-a503-896a-be5b-1c2db5d1ee2a",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v16-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:b4c44ca72a5c8c2cda7ffaad3112fe7a6591814685d583a879c8ca28f6ed4dac",
          "questionCount": 10
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Ассертивность",
        "en": "Assertiveness",
        "es": "Asertividad"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "2ea9404a-7749-809e-a831-aaf056f5c699",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v16-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:5d5bf97cd40a6879f15a26ffdb0a1193843cf328796186c477f3f198b1172db6",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Социальная осознанность",
        "en": "Social awareness",
        "es": "Conciencia social"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l10-activity",
      "title": "A non-blaming conversation",
      "labels": {
        "ru": "Разговор без обвинений",
        "en": "A non-blaming conversation",
        "es": "Conversación sin acusaciones"
      },
      "kind": "coaching",
      "questionCount": 0,
      "instructions": {
        "ru": "Подготовьте фразу: наблюдение, влияние, просьба и готовность выслушать другого.",
        "en": "Prepare an observation, impact, request and willingness to listen.",
        "es": "Prepara una observación, impacto, petición y disposición a escuchar."
      }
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
        },
        {
          "id": "263a9420-6125-58bd-ad30-6d06c9ab23e4",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:9b7bc3c7dcba0ad975c3ba0c050b04cd653593e628a00f8071000ed12acbb2ff",
          "questionCount": 10
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Эмпатическая забота",
        "en": "Empathic concern",
        "es": "Preocupación empática"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "c5c66f4b-c397-87e7-80ba-b158386a5fa2",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v16-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:963465e01da8994bc8b95029f091fec328f1a37aba5682a1ca8d0693cb78cda8",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Справедливость",
        "en": "Fairness",
        "es": "Equidad"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l11-activity",
      "title": "Two perspectives",
      "labels": {
        "ru": "Две точки зрения",
        "en": "Two perspectives",
        "es": "Dos perspectivas"
      },
      "kind": "reflection",
      "questionCount": 0,
      "instructions": {
        "ru": "Опишите ситуацию со своей точки зрения и возможной точки зрения коллеги, не приписывая ему намерения.",
        "en": "Describe your perspective and a colleague’s possible perspective without assuming intent.",
        "es": "Describe tu perspectiva y una posible perspectiva de un colega sin atribuir intenciones."
      }
    },
    {
      "key": "edmondson-team-psychological-safety",
      "title": "Team psychological safety",
      "kind": "assessment",
      "labels": {
        "ru": "Психологическая безопасность команды",
        "en": "Team psychological safety",
        "es": "Seguridad psicológica del equipo"
      },
      "questionCount": 0,
      "pins": [],
      "dimensions": [],
      "role": "unreviewed",
      "sourceReview": "held"
    },
    {
      "key": "copsoq-iii",
      "title": "Psychosocial work environment (COPSOQ III)",
      "kind": "assessment",
      "labels": {
        "ru": "Психосоциальная рабочая среда (COPSOQ III)",
        "en": "Psychosocial work environment (COPSOQ III)",
        "es": "Entorno psicosocial laboral (COPSOQ III)"
      },
      "questionCount": 0,
      "pins": [],
      "dimensions": [],
      "role": "unreviewed",
      "sourceReview": "held"
    },
    {
      "key": "be1-l12-activity",
      "title": "Safe discussion",
      "labels": {
        "ru": "Безопасное обсуждение",
        "en": "Safe discussion",
        "es": "Conversación segura"
      },
      "kind": "practice",
      "questionCount": 0,
      "instructions": {
        "ru": "Выберите один способ приглашать вопросы, сообщать об ошибках и уважать отказ от ответа.",
        "en": "Choose one way to invite questions, report mistakes and respect the right not to answer.",
        "es": "Elige una forma de invitar preguntas, comunicar errores y respetar el derecho a no responder."
      }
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
        },
        {
          "id": "2300d5a1-e54c-8c4f-8fc6-fa8aeb37e05a",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-catalog-20261210-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:c27d90e892992b2c7bd64e79f3f972a65069e35813caab4018e0909ae963234c",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Лидерство",
        "en": "Leadership",
        "es": "Liderazgo"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "386cf491-f3a9-5a6d-aaa3-46b2becc5cca",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:cf134b9efc14f96cd8f2cf9d48ff4efd3c09eedbc6ad83293167b5f69979cc70",
          "questionCount": 10
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Внутренний локус контроля",
        "en": "Internal locus of control",
        "es": "Locus de control interno"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l13-activity",
      "title": "Circle of influence",
      "labels": {
        "ru": "Сфера влияния",
        "en": "Circle of influence",
        "es": "Círculo de influencia"
      },
      "kind": "coaching",
      "questionCount": 0,
      "instructions": {
        "ru": "Отделите то, что вы можете изменить, от того, на что можете только влиять. Назовите одно действие.",
        "en": "Separate what you can change from what you can only influence. Name one action.",
        "es": "Separa lo que puedes cambiar de lo que solo puedes influir. Nombra una acción."
      }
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
        },
        {
          "id": "8f4e8a19-0491-50d8-acf0-0b192083c087",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:cced5e3edd2087ed6e878e937855cccc0f006bdb92a3dde50023a6d5839f580f",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Креативность",
        "en": "Creativity",
        "es": "Creatividad"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "4f5d817a-2425-803d-a880-87cbd68ae533",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v16-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:1e6de8d0e72c7186826274bf8a37a506329553c546f772cf285a02b701223836",
          "questionCount": 10
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Открытость опыту",
        "en": "Openness",
        "es": "Apertura a la experiencia"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l14-activity",
      "title": "Small experiment",
      "labels": {
        "ru": "Маленький эксперимент",
        "en": "Small experiment",
        "es": "Pequeño experimento"
      },
      "kind": "practice",
      "questionCount": 0,
      "instructions": {
        "ru": "Предложите три варианта решения текущей задачи и выберите самый дешёвый обратимый эксперимент.",
        "en": "Generate three approaches and choose the least costly reversible experiment.",
        "es": "Propón tres enfoques y elige el experimento reversible menos costoso."
      }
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
        },
        {
          "id": "62047ab8-2621-5e40-aa07-58a94263213a",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:243c5450ea27c9e05e9d4c8a121f10a6a291fcc2774ebb3b2b058aa57a038aac",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Любознательность",
        "en": "Curiosity",
        "es": "Curiosidad"
      },
      "sourceReview": "candidate"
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
        },
        {
          "id": "9493d11c-9514-50a8-a7f9-f5f065c788ba",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:410e76ea6df22e97c34ecb3bb1ea03ec8bc568d94b15f3aea8d7c220e650a993",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Любовь к обучению",
        "en": "Love of learning",
        "es": "Amor al aprendizaje"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l15-activity",
      "title": "Skill development plan",
      "labels": {
        "ru": "План развития навыка",
        "en": "Skill development plan",
        "es": "Plan de desarrollo de una habilidad"
      },
      "kind": "reflection",
      "questionCount": 0,
      "instructions": {
        "ru": "Выберите навык, один источник обучения и задачу, на которой примените его в течение недели.",
        "en": "Choose a skill, one learning source and a task on which to apply it this week.",
        "es": "Elige una habilidad, una fuente de aprendizaje y una tarea para aplicarla esta semana."
      }
    },
    {
      "key": "riasec-interest-profile",
      "title": "Career interests (RIASEC)",
      "kind": "assessment",
      "labels": {
        "ru": "Профессиональные интересы (RIASEC)",
        "en": "Career interests (RIASEC)",
        "es": "Intereses profesionales (RIASEC)"
      },
      "questionCount": 0,
      "pins": [],
      "dimensions": [],
      "role": "unreviewed",
      "sourceReview": "held"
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
        },
        {
          "id": "e93732ba-dbeb-50cb-a1f6-f02cd0979ff9",
          "locale": "ru",
          "version": "v1",
          "translationVersion": "hh-ru-v1-unvalidated",
          "scoringVersion": "v1",
          "contentHash": "sha256:b260f8ab4fc3d974e81b063b58e28258d7039fc0f6d110598387bb57c0a1db93",
          "questionCount": 4
        }
      ],
      "kind": "assessment",
      "labels": {
        "ru": "Настойчивость",
        "en": "Perseverance",
        "es": "Perseverancia"
      },
      "sourceReview": "candidate"
    },
    {
      "key": "be1-l16-activity",
      "title": "30-day action plan",
      "labels": {
        "ru": "План на 30 дней",
        "en": "30-day action plan",
        "es": "Plan de 30 días"
      },
      "kind": "practice",
      "questionCount": 0,
      "instructions": {
        "ru": "Выберите одну личную профессиональную цель, действие на ближайшие 48 часов и дату проверки через месяц.",
        "en": "Choose one personal professional goal, an action within 48 hours and a review date in one month.",
        "es": "Elige una meta profesional personal, una acción en 48 horas y una fecha de revisión en un mes."
      }
    }
  ],
  "slots": [
    {
      "id": "be1:cbi-work",
      "key": "cbi-work"
    },
    {
      "id": "be1:cbi-personal",
      "key": "cbi-personal"
    },
    {
      "id": "be1:be1-l01-activity",
      "key": "be1-l01-activity"
    },
    {
      "id": "be1:brcs",
      "key": "brcs"
    },
    {
      "id": "be1:cbi-client",
      "key": "cbi-client"
    },
    {
      "id": "be1:be1-l02-activity",
      "key": "be1-l02-activity"
    },
    {
      "id": "be1:erq",
      "key": "erq"
    },
    {
      "id": "be1:ipip-attending-to-emotions-10",
      "key": "ipip-attending-to-emotions-10"
    },
    {
      "id": "be1:be1-l03-activity",
      "key": "be1-l03-activity"
    },
    {
      "id": "be1:uwes-9",
      "key": "uwes-9"
    },
    {
      "id": "be1:mwms",
      "key": "mwms"
    },
    {
      "id": "be1:be1-l04-activity",
      "key": "be1-l04-activity"
    },
    {
      "id": "be1:gse-10",
      "key": "gse-10"
    },
    {
      "id": "be1:ipip-neo120-c4-achievement-striving-4",
      "key": "ipip-neo120-c4-achievement-striving-4"
    },
    {
      "id": "be1:be1-l05-activity",
      "key": "be1-l05-activity"
    },
    {
      "id": "be1:ipip-neo120-c5-self-discipline-4",
      "key": "ipip-neo120-c5-self-discipline-4"
    },
    {
      "id": "be1:ipip-aspect-industriousness-10",
      "key": "ipip-aspect-industriousness-10"
    },
    {
      "id": "be1:be1-l06-activity",
      "key": "be1-l06-activity"
    },
    {
      "id": "be1:ipip-aspect-orderliness-10",
      "key": "ipip-aspect-orderliness-10"
    },
    {
      "id": "be1:ipip-neo120-c3-dutifulness-4",
      "key": "ipip-neo120-c3-dutifulness-4"
    },
    {
      "id": "be1:be1-l07-activity",
      "key": "be1-l07-activity"
    },
    {
      "id": "be1:ipip-neo120-c6-cautiousness-4",
      "key": "ipip-neo120-c6-cautiousness-4"
    },
    {
      "id": "be1:ipip-via-r-judgment-4",
      "key": "ipip-via-r-judgment-4"
    },
    {
      "id": "be1:be1-l08-activity",
      "key": "be1-l08-activity"
    },
    {
      "id": "be1:ipip-via-r-teamwork-4",
      "key": "ipip-via-r-teamwork-4"
    },
    {
      "id": "be1:ipip-neo120-a1-trust-4",
      "key": "ipip-neo120-a1-trust-4"
    },
    {
      "id": "be1:be1-l09-activity",
      "key": "be1-l09-activity"
    },
    {
      "id": "be1:ipip-aspect-assertiveness-10",
      "key": "ipip-aspect-assertiveness-10"
    },
    {
      "id": "be1:ipip-via-r-social-intelligence-4",
      "key": "ipip-via-r-social-intelligence-4"
    },
    {
      "id": "be1:be1-l10-activity",
      "key": "be1-l10-activity"
    },
    {
      "id": "be1:ipip-empathic-concern-10",
      "key": "ipip-empathic-concern-10"
    },
    {
      "id": "be1:ipip-via-r-fairness-4",
      "key": "ipip-via-r-fairness-4"
    },
    {
      "id": "be1:be1-l11-activity",
      "key": "be1-l11-activity"
    },
    {
      "id": "be1:edmondson-team-psychological-safety",
      "key": "edmondson-team-psychological-safety"
    },
    {
      "id": "be1:copsoq-iii",
      "key": "copsoq-iii"
    },
    {
      "id": "be1:be1-l12-activity",
      "key": "be1-l12-activity"
    },
    {
      "id": "be1:ipip-via-r-leadership-4",
      "key": "ipip-via-r-leadership-4"
    },
    {
      "id": "be1:ipip-locus-of-control-internality-10",
      "key": "ipip-locus-of-control-internality-10"
    },
    {
      "id": "be1:be1-l13-activity",
      "key": "be1-l13-activity"
    },
    {
      "id": "be1:ipip-via-r-creativity-4",
      "key": "ipip-via-r-creativity-4"
    },
    {
      "id": "be1:ipip-aspect-openness-10",
      "key": "ipip-aspect-openness-10"
    },
    {
      "id": "be1:be1-l14-activity",
      "key": "be1-l14-activity"
    },
    {
      "id": "be1:ipip-via-r-curiosity-4",
      "key": "ipip-via-r-curiosity-4"
    },
    {
      "id": "be1:ipip-via-r-love-of-learning-4",
      "key": "ipip-via-r-love-of-learning-4"
    },
    {
      "id": "be1:be1-l15-activity",
      "key": "be1-l15-activity"
    },
    {
      "id": "be1:riasec-interest-profile",
      "key": "riasec-interest-profile"
    },
    {
      "id": "be1:ipip-via-r-perseverance-4",
      "key": "ipip-via-r-perseverance-4"
    },
    {
      "id": "be1:be1-l16-activity",
      "key": "be1-l16-activity"
    }
  ],
  "defaultRevision": {
    "schema": "hh.discovery.business-efficiency.revision.v1",
    "number": 1,
    "placements": [
      {
        "id": "be1:cbi-work",
        "key": "cbi-work",
        "lesson": 1,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:cbi-personal",
        "key": "cbi-personal",
        "lesson": 1,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l01-activity",
        "key": "be1-l01-activity",
        "lesson": 1,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:brcs",
        "key": "brcs",
        "lesson": 2,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:cbi-client",
        "key": "cbi-client",
        "lesson": 2,
        "order": 2,
        "enabled": true,
        "tier": "B"
      },
      {
        "id": "be1:be1-l02-activity",
        "key": "be1-l02-activity",
        "lesson": 2,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:erq",
        "key": "erq",
        "lesson": 3,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-attending-to-emotions-10",
        "key": "ipip-attending-to-emotions-10",
        "lesson": 3,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l03-activity",
        "key": "be1-l03-activity",
        "lesson": 3,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:uwes-9",
        "key": "uwes-9",
        "lesson": 4,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:mwms",
        "key": "mwms",
        "lesson": 4,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l04-activity",
        "key": "be1-l04-activity",
        "lesson": 4,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:gse-10",
        "key": "gse-10",
        "lesson": 5,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-neo120-c4-achievement-striving-4",
        "key": "ipip-neo120-c4-achievement-striving-4",
        "lesson": 5,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l05-activity",
        "key": "be1-l05-activity",
        "lesson": 5,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-neo120-c5-self-discipline-4",
        "key": "ipip-neo120-c5-self-discipline-4",
        "lesson": 6,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-aspect-industriousness-10",
        "key": "ipip-aspect-industriousness-10",
        "lesson": 6,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l06-activity",
        "key": "be1-l06-activity",
        "lesson": 6,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-aspect-orderliness-10",
        "key": "ipip-aspect-orderliness-10",
        "lesson": 7,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-neo120-c3-dutifulness-4",
        "key": "ipip-neo120-c3-dutifulness-4",
        "lesson": 7,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l07-activity",
        "key": "be1-l07-activity",
        "lesson": 7,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-neo120-c6-cautiousness-4",
        "key": "ipip-neo120-c6-cautiousness-4",
        "lesson": 8,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-via-r-judgment-4",
        "key": "ipip-via-r-judgment-4",
        "lesson": 8,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l08-activity",
        "key": "be1-l08-activity",
        "lesson": 8,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-via-r-teamwork-4",
        "key": "ipip-via-r-teamwork-4",
        "lesson": 9,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-neo120-a1-trust-4",
        "key": "ipip-neo120-a1-trust-4",
        "lesson": 9,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l09-activity",
        "key": "be1-l09-activity",
        "lesson": 9,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-aspect-assertiveness-10",
        "key": "ipip-aspect-assertiveness-10",
        "lesson": 10,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-via-r-social-intelligence-4",
        "key": "ipip-via-r-social-intelligence-4",
        "lesson": 10,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l10-activity",
        "key": "be1-l10-activity",
        "lesson": 10,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-empathic-concern-10",
        "key": "ipip-empathic-concern-10",
        "lesson": 11,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-via-r-fairness-4",
        "key": "ipip-via-r-fairness-4",
        "lesson": 11,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l11-activity",
        "key": "be1-l11-activity",
        "lesson": 11,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:edmondson-team-psychological-safety",
        "key": "edmondson-team-psychological-safety",
        "lesson": 12,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:copsoq-iii",
        "key": "copsoq-iii",
        "lesson": 12,
        "order": 2,
        "enabled": true,
        "tier": "B"
      },
      {
        "id": "be1:be1-l12-activity",
        "key": "be1-l12-activity",
        "lesson": 12,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-via-r-leadership-4",
        "key": "ipip-via-r-leadership-4",
        "lesson": 13,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-locus-of-control-internality-10",
        "key": "ipip-locus-of-control-internality-10",
        "lesson": 13,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l13-activity",
        "key": "be1-l13-activity",
        "lesson": 13,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-via-r-creativity-4",
        "key": "ipip-via-r-creativity-4",
        "lesson": 14,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-aspect-openness-10",
        "key": "ipip-aspect-openness-10",
        "lesson": 14,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l14-activity",
        "key": "be1-l14-activity",
        "lesson": 14,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-via-r-curiosity-4",
        "key": "ipip-via-r-curiosity-4",
        "lesson": 15,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-via-r-love-of-learning-4",
        "key": "ipip-via-r-love-of-learning-4",
        "lesson": 15,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l15-activity",
        "key": "be1-l15-activity",
        "lesson": 15,
        "order": 3,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:riasec-interest-profile",
        "key": "riasec-interest-profile",
        "lesson": 16,
        "order": 1,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:ipip-via-r-perseverance-4",
        "key": "ipip-via-r-perseverance-4",
        "lesson": 16,
        "order": 2,
        "enabled": true,
        "tier": "A"
      },
      {
        "id": "be1:be1-l16-activity",
        "key": "be1-l16-activity",
        "lesson": 16,
        "order": 3,
        "enabled": true,
        "tier": "A"
      }
    ]
  }
})
