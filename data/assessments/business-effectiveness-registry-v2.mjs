// Editorial metadata snapshot from the protected Supabase registry, 2026-12-11.
// 48 archival rows; 45 selected key/locale pairs. No employee answers or held questionnaire text.
// This is NOT a change to release_enabled. Only code-owned course modules, source links,
// and exact published CBI definitions may be offered; RU is account-only.
// 2026-12-24: reconcile the two account-eligible Russian CBI pins with #6724.
// Personal CBI remains restricted to its dedicated V16/course admission.
export const BUSINESS_EFFECTIVENESS_REGISTRY_V2=[
  {
    "key": "cbi-client",
    "locale": "en",
    "edition": "official-en-v1",
    "title": "Client-related burnout (CBI)",
    "type": "standard_personal",
    "items": 6,
    "mode": "existing_personal_test",
    "status": "linked_existing",
    "rights": "free_with_attribution",
    "source": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
    "definitionId": "a5cf2148-cec2-5f6a-a91b-0e1427e7cb17",
    "contentHash": "sha256:0365a10d247c864ade245ed1b2a34f0ac545156eb514d13b5bad66566ce6e616",
    "minimumAnswered": 3,
    "reverseItems": []
  },
  {
    "key": "cbi-client",
    "locale": "es",
    "edition": "molineroruiz-2013-es-source-v1",
    "title": "Agotamiento relacionado con clientes (CBI)",
    "type": "standard_personal",
    "items": 6,
    "mode": "review_hold",
    "status": "source_transcribed",
    "rights": "original_cbi_free_with_attribution_translation_review_pending",
    "source": "https://www.sanidad.gob.es/biblioPublic/publicaciones/recursos_propios/resp/revista_cdrom/vol87/vol87_2/RS872C_165.pdf#page=13",
    "sourceReviewedWording": true
  },
  {
    "key": "cbi-client",
    "locale": "ru",
    "edition": "hh-ru-20261212-v1-unvalidated",
    "title": "Истощение при работе с клиентами (CBI)",
    "type": "standard_personal",
    "items": 6,
    "mode": "account_personal_test",
    "status": "linked_existing",
    "rights": "free_with_attribution_translation_unvalidated",
    "source": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
    "definitionId": "9d2130f7-638c-48a8-8eb9-b0baa07526b4",
    "contentHash": "sha256:b9080d7076d1d42bdfc020cc890ffdb17808990df1749c7a44d0fdad7d9a58f3",
    "version": "v1"
  },
  {
    "key": "cbi-personal",
    "locale": "en",
    "edition": "official-en-v1",
    "title": "Personal burnout (CBI)",
    "type": "standard_personal",
    "items": 6,
    "mode": "existing_personal_test",
    "status": "linked_existing",
    "rights": "free_with_attribution",
    "source": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
    "definitionId": "1dc07474-20bf-55ac-a3f4-5259a798e915",
    "contentHash": "sha256:5df7220051a06a926e17cd9544522e91fb7f10ba945afaad18d68bc8e6abd427",
    "minimumAnswered": 3,
    "reverseItems": []
  },
  {
    "key": "cbi-personal",
    "locale": "es",
    "edition": "molineroruiz-2013-es-source-v1",
    "title": "Agotamiento personal (CBI)",
    "type": "standard_personal",
    "items": 6,
    "mode": "review_hold",
    "status": "source_transcribed",
    "rights": "original_cbi_free_with_attribution_translation_review_pending",
    "source": "https://www.sanidad.gob.es/biblioPublic/publicaciones/recursos_propios/resp/revista_cdrom/vol87/vol87_2/RS872C_165.pdf#page=13",
    "sourceReviewedWording": true
  },
  {
    "key": "cbi-personal",
    "locale": "ru",
    "edition": "hh-ru-v16-v1-unvalidated",
    "title": "Личное истощение (CBI)",
    "type": "standard_personal",
    "items": 6,
    "mode": "review_hold",
    "status": "linked_existing",
    "rights": "translation_review_required",
    "source": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
    "accountRestriction": "course_only",
    "coursePin": {
      "definitionId": "bae35038-a0ad-874b-8c5a-137beeda1829",
      "contentHash": "sha256:1b3ffdbd8ea69abb99b783b77fd9280c268b7ad26fea79c9626f06e7ae76e626",
      "version": "v1"
    }
  },
  {
    "key": "cbi-work",
    "locale": "en",
    "edition": "official-en-v1",
    "title": "Work-related burnout (CBI)",
    "type": "standard_personal",
    "items": 7,
    "mode": "existing_personal_test",
    "status": "linked_existing",
    "rights": "free_with_attribution",
    "source": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
    "definitionId": "8126f9c4-3930-5618-a7ad-4d07a14081ce",
    "contentHash": "sha256:a24afa8d64328d749f6402c59c29422f5149b0f757404e9f1dd8841cf89b897e",
    "minimumAnswered": 4,
    "reverseItems": [
      "cbiw.07"
    ]
  },
  {
    "key": "cbi-work",
    "locale": "es",
    "edition": "molineroruiz-2013-es-source-v1",
    "title": "Agotamiento relacionado con el trabajo (CBI)",
    "type": "standard_personal",
    "items": 7,
    "mode": "review_hold",
    "status": "source_transcribed",
    "rights": "original_cbi_free_with_attribution_translation_review_pending",
    "source": "https://www.sanidad.gob.es/biblioPublic/publicaciones/recursos_propios/resp/revista_cdrom/vol87/vol87_2/RS872C_165.pdf#page=13",
    "sourceReviewedWording": true
  },
  {
    "key": "cbi-work",
    "locale": "ru",
    "edition": "hh-ru-20261212-v1-unvalidated",
    "title": "Истощение, связанное с работой (CBI)",
    "type": "standard_personal",
    "items": 7,
    "mode": "account_personal_test",
    "status": "linked_existing",
    "rights": "free_with_attribution_translation_unvalidated",
    "source": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
    "definitionId": "cf828fa2-2ff6-4399-8c33-47861eb26a08",
    "contentHash": "sha256:0a24f97a00c53b61d733602a1dc216bed19fe44e85ae50964e2b48b9abd2a870",
    "version": "v1"
  },
  {
    "key": "copsoq-iii",
    "locale": "en",
    "edition": "source-review-v1",
    "title": "Copenhagen Psychosocial Questionnaire III",
    "type": "standard_organizational",
    "items": null,
    "mode": "review_hold",
    "status": "edition_hold",
    "rights": "network_guidelines_and_national_version_required",
    "source": "https://www.copsoq-network.org/licence-guidelines-and-questionnaire"
  },
  {
    "key": "copsoq-iii",
    "locale": "es",
    "edition": "source-review-v1",
    "title": "Cuestionario psicosocial de Copenhague III",
    "type": "standard_organizational",
    "items": null,
    "mode": "review_hold",
    "status": "edition_hold",
    "rights": "network_guidelines_and_national_version_required",
    "source": "https://www.copsoq-network.org/licence-guidelines-and-questionnaire"
  },
  {
    "key": "copsoq-iii",
    "locale": "ru",
    "edition": "source-review-v1",
    "title": "Копенгагенский опросник психосоциальных условий труда (COPSOQ III)",
    "type": "standard_organizational",
    "items": null,
    "mode": "review_hold",
    "status": "edition_hold",
    "rights": "network_guidelines_and_national_version_required",
    "source": "https://www.copsoq-network.org/licence-guidelines-and-questionnaire"
  },
  {
    "key": "hh-work-checkin-4",
    "locale": "en",
    "edition": "hh-be-v2",
    "title": "Personal check-in (0–10)",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "checkin.energy",
        "text": "Energy at the end of work",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "checkin.tension",
        "text": "Work-interfering tension",
        "direction": "negative",
        "weight": 1
      },
      {
        "id": "checkin.recovery",
        "text": "Feeling recovered before work",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "checkin.interest",
        "text": "Interest in work",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-checkin-4",
    "locale": "es",
    "edition": "hh-be-v2",
    "title": "Registro personal (0–10)",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "checkin.energy",
        "text": "Energía al terminar",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "checkin.tension",
        "text": "Tensión que dificulta el trabajo",
        "direction": "negative",
        "weight": 1
      },
      {
        "id": "checkin.recovery",
        "text": "Recuperación antes de trabajar",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "checkin.interest",
        "text": "Interés por el trabajo",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-checkin-4",
    "locale": "ru",
    "edition": "hh-be-v2",
    "title": "Личный check-in (0–10)",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "checkin.energy",
        "text": "Энергия в конце рабочего дня",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "checkin.tension",
        "text": "Напряжение, мешающее работе",
        "direction": "negative",
        "weight": 1
      },
      {
        "id": "checkin.recovery",
        "text": "Ощущение восстановления перед сменой",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "checkin.interest",
        "text": "Интерес к работе",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-conditions-12",
    "locale": "en",
    "edition": "hh-be-v2",
    "title": "Working conditions: improvement plan",
    "type": "hh_organizational",
    "items": 12,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "org.load",
        "text": "Workload fit within agreed hours without missing breaks.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.schedule",
        "text": "Schedules and contact rules allowed agreed rest.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.priority",
        "text": "When tasks changed, the new priorities and reasons were explained in time.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.focus",
        "text": "Working conditions allowed focus on tasks requiring attention.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.resources",
        "text": "Required access, information and tools were available when needed.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.role",
        "text": "Decision ownership and responsibilities were clear.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.support",
        "text": "Timely support was available for work questions.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.safety",
        "text": "Good-faith concerns could be raised without humiliation or retaliation.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.coordination",
        "text": "Handoffs had a clear outcome, owner and next step.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.autonomy",
        "text": "Within the role, people could influence how work was done.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.fairness",
        "text": "Contribution criteria were clear and consistently applied.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.growth",
        "text": "When learning was needed, time or resources were available.",
        "direction": null,
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-conditions-12",
    "locale": "es",
    "edition": "hh-be-v2",
    "title": "Condiciones laborales: plan de mejora",
    "type": "hh_organizational",
    "items": 12,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "org.load",
        "text": "La carga cabía en las horas acordadas sin omitir pausas.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.schedule",
        "text": "Los horarios y las reglas de contacto permitían el descanso acordado.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.priority",
        "text": "Cuando cambiaban las tareas, se explicaban a tiempo las prioridades y motivos.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.focus",
        "text": "Las condiciones permitían concentrarse en tareas que requerían atención.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.resources",
        "text": "Los accesos, la información y las herramientas estaban disponibles al necesitarlos.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.role",
        "text": "Estaba claro quién decidía y de qué era responsable.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.support",
        "text": "Había apoyo oportuno ante dudas laborales.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.safety",
        "text": "Se podían comunicar problemas de buena fe sin humillación ni represalias.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.coordination",
        "text": "Las entregas tenían resultado, responsable y siguiente paso claros.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.autonomy",
        "text": "Dentro de la función se podía influir en cómo realizar el trabajo.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.fairness",
        "text": "Los criterios de contribución eran claros y se aplicaban de forma coherente.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.growth",
        "text": "Cuando se necesitaba formación, había tiempo o recursos disponibles.",
        "direction": null,
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-conditions-12",
    "locale": "ru",
    "edition": "hh-be-v2",
    "title": "Рабочая среда: план улучшений",
    "type": "hh_organizational",
    "items": 12,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "org.load",
        "text": "Объём работы позволял укладываться в согласованные часы без пропуска перерывов.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.schedule",
        "text": "График и правила связи позволяли пользоваться согласованным отдыхом.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.priority",
        "text": "При изменении задач своевременно объясняли, что теперь важнее и почему.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.focus",
        "text": "Условия позволяли сосредоточиться на задачах, требующих внимания.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.resources",
        "text": "Нужные доступы, информация и инструменты были доступны в момент работы.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.role",
        "text": "Было ясно, кто принимает решение и за что отвечает.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.support",
        "text": "При рабочем вопросе была доступна своевременная помощь.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.safety",
        "text": "Можно было добросовестно сообщить о проблеме без унижения или наказания.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.coordination",
        "text": "При передаче задач были понятны результат, владелец и следующий шаг.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.autonomy",
        "text": "В пределах роли можно было влиять на способ выполнения работы.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.fairness",
        "text": "Критерии оценки вклада были ясными и последовательно применялись.",
        "direction": null,
        "weight": 1
      },
      {
        "id": "org.growth",
        "text": "При потребности в обучении были доступные время или ресурс.",
        "direction": null,
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m1",
    "locale": "en",
    "edition": "hh-be-v2",
    "title": "Energy and wellbeing",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.energy",
        "text": "On how many workdays did you have energy left for ordinary personal activities after work?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.tension",
        "text": "On how many workdays did tension interfere with ordinary tasks?",
        "direction": "negative",
        "weight": 1
      },
      {
        "id": "be.recovery",
        "text": "On how many workdays did you start feeling sufficiently recovered?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.capacity",
        "text": "On how many workdays was the agreed workload feasible within working hours without missing entitled breaks?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m1",
    "locale": "es",
    "edition": "hh-be-v2",
    "title": "Energía y bienestar",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.energy",
        "text": "¿En cuántos días de trabajo te quedó energía para tus actividades personales habituales al terminar?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.tension",
        "text": "¿En cuántos días de trabajo la tensión dificultó las tareas habituales?",
        "direction": "negative",
        "weight": 1
      },
      {
        "id": "be.recovery",
        "text": "¿En cuántos días empezaste a trabajar sintiéndote suficientemente recuperado?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.capacity",
        "text": "¿En cuántos días la carga acordada fue viable dentro del horario sin omitir las pausas correspondientes?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m1",
    "locale": "ru",
    "edition": "hh-be-v2",
    "title": "Энергия и самочувствие",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.energy",
        "text": "В сколько рабочих дней после смены у вас оставались силы на обычные личные дела?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.tension",
        "text": "В сколько рабочих дней напряжение мешало выполнять обычные задачи?",
        "direction": "negative",
        "weight": 1
      },
      {
        "id": "be.recovery",
        "text": "В сколько рабочих дней вы приступали к работе с ощущением достаточного восстановления?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.capacity",
        "text": "В сколько рабочих дней согласованный объём задач был выполним в рабочее время без пропуска положенных перерывов?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m2",
    "locale": "en",
    "edition": "hh-be-v2",
    "title": "Work flow and productivity",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.priority",
        "text": "On how many applicable workdays did you know the required outcome and deadline before starting the main task?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.focus",
        "text": "On how many applicable workdays could you get a role-appropriate period without unnecessary interruptions?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.blockers",
        "text": "On how many applicable workdays was important work blocked by a missing decision, access, information or tool?",
        "direction": "negative",
        "weight": 1
      },
      {
        "id": "be.delivery",
        "text": "On how many applicable workdays did you deliver the agreed main outcome at the required quality or renegotiate it in advance when conditions changed?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m2",
    "locale": "es",
    "edition": "hh-be-v2",
    "title": "Flujo de trabajo y productividad",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.priority",
        "text": "¿En cuántos días aplicables conocías el resultado esperado y el plazo antes de empezar la tarea principal?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.focus",
        "text": "¿En cuántos días aplicables pudiste contar con un periodo adecuado a tu función sin interrupciones innecesarias?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.blockers",
        "text": "¿En cuántos días aplicables se retrasó una tarea importante por falta de decisión, acceso, información o herramienta?",
        "direction": "negative",
        "weight": 1
      },
      {
        "id": "be.delivery",
        "text": "¿En cuántos días aplicables entregaste el resultado acordado con la calidad requerida o lo renegociaste a tiempo cuando cambiaron las condiciones?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m2",
    "locale": "ru",
    "edition": "hh-be-v2",
    "title": "Личная продуктивность",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.priority",
        "text": "В сколько применимых рабочих дней до главной задачи вы понимали нужный результат и срок?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.focus",
        "text": "В сколько применимых рабочих дней удавалось выделить достаточный для вашей роли интервал без лишних отвлечений?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.blockers",
        "text": "В сколько применимых рабочих дней важная задача задерживалась из-за отсутствия решения, доступа, информации или инструмента?",
        "direction": "negative",
        "weight": 1
      },
      {
        "id": "be.delivery",
        "text": "В сколько применимых рабочих дней вы завершили главный согласованный результат с нужным качеством или заранее пересогласовали его при изменении условий?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m3",
    "locale": "en",
    "edition": "hh-be-v2",
    "title": "Team and working conditions",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.role",
        "text": "On how many applicable workdays was it clear what you owned, who decided and whom to ask when tasks conflicted?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.support",
        "text": "On how many days when help was needed did you receive help or a clear response by the time it was needed?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.safety",
        "text": "On how many days when you needed to raise a concern or disagreement did you feel you could do so without humiliation or retaliation for a good-faith report?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.coordination",
        "text": "On how many applicable workdays did a handoff or coordination proceed without repeat requests caused by missing information or unresolved disagreement?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m3",
    "locale": "es",
    "edition": "hh-be-v2",
    "title": "Equipo y condiciones laborales",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.role",
        "text": "¿En cuántos días aplicables estaba claro de qué eras responsable, quién decidía y a quién acudir ante tareas contradictorias?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.support",
        "text": "¿En cuántos días en que necesitabas ayuda la recibiste o tuviste una respuesta clara a tiempo?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.safety",
        "text": "¿En cuántos días en que necesitabas comunicar un problema o desacuerdo sentiste que podías hacerlo sin humillación ni represalias por comunicarlo de buena fe?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.coordination",
        "text": "¿En cuántos días aplicables una entrega o coordinación se realizó sin peticiones repetidas por información incompleta o desacuerdos sin resolver?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m3",
    "locale": "ru",
    "edition": "hh-be-v2",
    "title": "Рабочая среда и взаимодействие",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.role",
        "text": "В сколько применимых рабочих дней было ясно, за что отвечаете вы, кто принимает решение и к кому обратиться при противоречии задач?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.support",
        "text": "В сколько дней, когда требовалась помощь, вы получили её или понятный ответ к необходимому для работы сроку?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.safety",
        "text": "В сколько дней, когда нужно было сообщить о проблеме или несогласии, вы считали, что можете сделать это без унижения или наказания за добросовестное сообщение?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.coordination",
        "text": "В сколько применимых рабочих дней передача задачи или согласование прошли без повторных запросов из-за неполной информации или неразрешённого спора?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m4",
    "locale": "en",
    "edition": "hh-be-v2",
    "title": "Motivation and growth",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.meaning",
        "text": "On how many workdays could you name a concrete benefit of your main task and felt interest in at least part of your work?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.autonomy",
        "text": "On how many applicable workdays could you choose a reasonable way to do a task within safety rules and your role?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.feedback",
        "text": "On how many days when you needed feedback did you receive specific information about the outcome or next step?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.growth",
        "text": "On how many days when you planned to learn a useful skill did you have agreed time, resources or an opportunity to apply it?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m4",
    "locale": "es",
    "edition": "hh-be-v2",
    "title": "Motivación y desarrollo",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.meaning",
        "text": "¿En cuántos días pudiste nombrar un beneficio concreto de tu tarea principal y sentiste interés por al menos parte del trabajo?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.autonomy",
        "text": "¿En cuántos días aplicables podías elegir una forma razonable de realizar una tarea dentro de las normas de seguridad y tu función?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.feedback",
        "text": "¿En cuántos días en que necesitabas retroalimentación recibiste información concreta sobre el resultado o siguiente paso?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.growth",
        "text": "¿En cuántos días en que planeabas aprender una habilidad útil disponías de tiempo acordado, recursos u oportunidad de aplicarla?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hh-work-effectiveness-m4",
    "locale": "ru",
    "edition": "hh-be-v2",
    "title": "Мотивация и развитие",
    "type": "hh_personal",
    "items": 4,
    "mode": "course",
    "status": "authored_complete",
    "rights": "hh_original",
    "source": "https://github.com/andylitvinov-design/books/blob/43c66c05c9ae11ba8b71811d67dfd2657ed0ccf2/lib/app/professional-discovery.mjs",
    "questions": [
      {
        "id": "be.meaning",
        "text": "В сколько рабочих дней вы могли назвать конкретную пользу главной задачи и испытывали интерес хотя бы к части работы?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.autonomy",
        "text": "В сколько применимых рабочих дней можно было выбрать разумный способ выполнения задачи в пределах правил безопасности и вашей роли?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.feedback",
        "text": "В сколько дней, когда вам требовалась обратная связь, вы получили конкретную информацию о результате или следующем шаге?",
        "direction": "positive",
        "weight": 1
      },
      {
        "id": "be.growth",
        "text": "В сколько дней, когда вы планировали освоить полезный навык, были доступные согласованные время, ресурс или возможность применить его?",
        "direction": "positive",
        "weight": 1
      }
    ]
  },
  {
    "key": "hse-indicator-tool-35",
    "locale": "en",
    "edition": "hse-official-35-source-review-v1",
    "title": "HSE Management Standards Indicator Tool",
    "type": "standard_organizational",
    "items": 35,
    "mode": "official_group_source",
    "status": "source_transcribed",
    "rights": "ogl_v3_attribution",
    "source": "https://www.hse.gov.uk/stress/assets/docs/indicatortool.pdf",
    "dimensions": [
      {
        "key": "demands",
        "label": "Demands",
        "itemIds": [
          "hse.03",
          "hse.06",
          "hse.09",
          "hse.12",
          "hse.16",
          "hse.18",
          "hse.20",
          "hse.22"
        ],
        "action": "Review workload, pace and access to breaks."
      },
      {
        "key": "control",
        "label": "Control",
        "itemIds": [
          "hse.02",
          "hse.10",
          "hse.15",
          "hse.19",
          "hse.25",
          "hse.30"
        ],
        "action": "Clarify decision authority and available choices over working methods."
      },
      {
        "key": "manager_support",
        "label": "Managerial support",
        "itemIds": [
          "hse.08",
          "hse.23",
          "hse.29",
          "hse.33",
          "hse.35"
        ],
        "action": "Establish accessible support and useful feedback."
      },
      {
        "key": "peer_support",
        "label": "Peer support",
        "itemIds": [
          "hse.07",
          "hse.24",
          "hse.27",
          "hse.31"
        ],
        "action": "Improve mutual help and respectful coordination."
      },
      {
        "key": "relationships",
        "label": "Relationships",
        "itemIds": [
          "hse.05",
          "hse.14",
          "hse.21",
          "hse.34"
        ],
        "action": "Provide safe reporting and protection from bullying."
      },
      {
        "key": "role",
        "label": "Role",
        "itemIds": [
          "hse.01",
          "hse.04",
          "hse.11",
          "hse.13",
          "hse.17"
        ],
        "action": "Clarify responsibilities, goals and expected outcomes."
      },
      {
        "key": "change",
        "label": "Change",
        "itemIds": [
          "hse.26",
          "hse.28",
          "hse.32"
        ],
        "action": "Communicate changes in time and consult workers."
      }
    ],
    "reverseItems": [
      "hse.03",
      "hse.05",
      "hse.06",
      "hse.09",
      "hse.12",
      "hse.14",
      "hse.16",
      "hse.18",
      "hse.20",
      "hse.21",
      "hse.22",
      "hse.34"
    ]
  },
  {
    "key": "hse-indicator-tool-35",
    "locale": "es",
    "edition": "hse-official-35-source-review-v1",
    "title": "HSE — condiciones de trabajo y estrés laboral",
    "type": "standard_organizational",
    "items": 35,
    "mode": "official_group_source",
    "status": "source_transcribed",
    "rights": "ogl_v3_attribution",
    "source": "https://www.hse.gov.uk/stress/assets/docs/spanish.pdf",
    "dimensions": [
      {
        "key": "demands",
        "label": "Demandas",
        "itemIds": [
          "hse.03",
          "hse.06",
          "hse.09",
          "hse.12",
          "hse.16",
          "hse.18",
          "hse.20",
          "hse.22"
        ],
        "action": "Revisar la carga, el ritmo y las pausas."
      },
      {
        "key": "control",
        "label": "Control",
        "itemIds": [
          "hse.02",
          "hse.10",
          "hse.15",
          "hse.19",
          "hse.25",
          "hse.30"
        ],
        "action": "Aclarar la autoridad y la elección de métodos."
      },
      {
        "key": "manager_support",
        "label": "Apoyo de la dirección",
        "itemIds": [
          "hse.08",
          "hse.23",
          "hse.29",
          "hse.33",
          "hse.35"
        ],
        "action": "Establecer apoyo accesible y retroalimentación útil."
      },
      {
        "key": "peer_support",
        "label": "Apoyo de compañeros",
        "itemIds": [
          "hse.07",
          "hse.24",
          "hse.27",
          "hse.31"
        ],
        "action": "Mejorar la ayuda mutua y la coordinación respetuosa."
      },
      {
        "key": "relationships",
        "label": "Relaciones",
        "itemIds": [
          "hse.05",
          "hse.14",
          "hse.21",
          "hse.34"
        ],
        "action": "Facilitar la comunicación segura y la protección frente al acoso."
      },
      {
        "key": "role",
        "label": "Rol",
        "itemIds": [
          "hse.01",
          "hse.04",
          "hse.11",
          "hse.13",
          "hse.17"
        ],
        "action": "Aclarar responsabilidades, objetivos y resultados esperados."
      },
      {
        "key": "change",
        "label": "Cambio",
        "itemIds": [
          "hse.26",
          "hse.28",
          "hse.32"
        ],
        "action": "Comunicar los cambios a tiempo y consultar a los trabajadores."
      }
    ],
    "reverseItems": [
      "hse.03",
      "hse.05",
      "hse.06",
      "hse.09",
      "hse.12",
      "hse.14",
      "hse.16",
      "hse.18",
      "hse.20",
      "hse.21",
      "hse.22",
      "hse.34"
    ]
  },
  {
    "key": "hse-indicator-tool-35",
    "locale": "ru",
    "edition": "hse-official-35-source-review-v1",
    "title": "HSE — условия труда и рабочий стресс",
    "type": "standard_organizational",
    "items": 35,
    "mode": "official_group_source",
    "status": "source_transcribed",
    "rights": "ogl_v3_attribution",
    "source": "https://www.hse.gov.uk/stress/assets/docs/russian.pdf",
    "dimensions": [
      {
        "key": "demands",
        "label": "Нагрузка и требования",
        "itemIds": [
          "hse.03",
          "hse.06",
          "hse.09",
          "hse.12",
          "hse.16",
          "hse.18",
          "hse.20",
          "hse.22"
        ],
        "action": "Пересмотреть объём задач, темп и доступность перерывов."
      },
      {
        "key": "control",
        "label": "Влияние на работу",
        "itemIds": [
          "hse.02",
          "hse.10",
          "hse.15",
          "hse.19",
          "hse.25",
          "hse.30"
        ],
        "action": "Уточнить полномочия и доступный выбор способов работы."
      },
      {
        "key": "manager_support",
        "label": "Поддержка руководителя",
        "itemIds": [
          "hse.08",
          "hse.23",
          "hse.29",
          "hse.33",
          "hse.35"
        ],
        "action": "Установить доступный канал помощи и понятную обратную связь."
      },
      {
        "key": "peer_support",
        "label": "Поддержка коллег",
        "itemIds": [
          "hse.07",
          "hse.24",
          "hse.27",
          "hse.31"
        ],
        "action": "Улучшить взаимопомощь и правила уважительного взаимодействия."
      },
      {
        "key": "relationships",
        "label": "Отношения",
        "itemIds": [
          "hse.05",
          "hse.14",
          "hse.21",
          "hse.34"
        ],
        "action": "Обеспечить безопасное сообщение о проблемах и защиту от травли."
      },
      {
        "key": "role",
        "label": "Ясность роли",
        "itemIds": [
          "hse.01",
          "hse.04",
          "hse.11",
          "hse.13",
          "hse.17"
        ],
        "action": "Уточнить ответственность, цели и ожидаемый результат."
      },
      {
        "key": "change",
        "label": "Управление изменениями",
        "itemIds": [
          "hse.26",
          "hse.28",
          "hse.32"
        ],
        "action": "Объяснять изменения своевременно и обсуждать их с работниками."
      }
    ],
    "reverseItems": [
      "hse.03",
      "hse.05",
      "hse.06",
      "hse.09",
      "hse.12",
      "hse.14",
      "hse.16",
      "hse.18",
      "hse.20",
      "hse.21",
      "hse.22",
      "hse.34"
    ]
  },
  {
    "key": "iwpq-18",
    "locale": "en",
    "edition": "source-review-v1",
    "title": "Individual Work Performance Questionnaire (IWPQ-18)",
    "type": "standard_personal",
    "items": 18,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "commercial_permission_unconfirmed",
    "source": "https://repository.tno.nl/SingleDoc?docId=48038"
  },
  {
    "key": "iwpq-18",
    "locale": "es",
    "edition": "source-review-v1",
    "title": "Cuestionario de desempeño laboral individual (IWPQ-18)",
    "type": "standard_personal",
    "items": 18,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "commercial_permission_unconfirmed",
    "source": "https://repository.tno.nl/SingleDoc?docId=48038"
  },
  {
    "key": "iwpq-18",
    "locale": "ru",
    "edition": "source-review-v1",
    "title": "Самооценка рабочего поведения (IWPQ-18)",
    "type": "standard_personal",
    "items": 18,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "commercial_permission_unconfirmed",
    "source": "https://repository.tno.nl/SingleDoc?docId=48038"
  },
  {
    "key": "mwms-19",
    "locale": "en",
    "edition": "source-review-v1",
    "title": "Multidimensional Work Motivation Scale (MWMS-19)",
    "type": "standard_personal",
    "items": 19,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "written_commercial_permission_required",
    "source": "https://selfdeterminationtheory.org/multidimensional-work-motivation-scale/"
  },
  {
    "key": "mwms-19",
    "locale": "es",
    "edition": "source-review-v1",
    "title": "Escala multidimensional de motivación laboral (MWMS-19)",
    "type": "standard_personal",
    "items": 19,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "written_commercial_permission_required",
    "source": "https://selfdeterminationtheory.org/multidimensional-work-motivation-scale/"
  },
  {
    "key": "mwms-19",
    "locale": "ru",
    "edition": "source-review-v1",
    "title": "Многомерная шкала рабочей мотивации (MWMS-19)",
    "type": "standard_personal",
    "items": 19,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "written_commercial_permission_required",
    "source": "https://selfdeterminationtheory.org/multidimensional-work-motivation-scale/"
  },
  {
    "key": "recovery-experience-questionnaire-16",
    "locale": "en",
    "edition": "source-review-v1",
    "title": "Recovery Experience Questionnaire (REQ-16)",
    "type": "standard_personal",
    "items": 16,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "commercial_permission_unconfirmed",
    "source": "https://pubmed.ncbi.nlm.nih.gov/17638488/"
  },
  {
    "key": "recovery-experience-questionnaire-16",
    "locale": "es",
    "edition": "source-review-v1",
    "title": "Cuestionario de experiencias de recuperación (REQ-16)",
    "type": "standard_personal",
    "items": 16,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "commercial_permission_unconfirmed",
    "source": "https://pubmed.ncbi.nlm.nih.gov/17638488/"
  },
  {
    "key": "recovery-experience-questionnaire-16",
    "locale": "ru",
    "edition": "source-review-v1",
    "title": "Опросник опыта восстановления (REQ-16)",
    "type": "standard_personal",
    "items": 16,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "commercial_permission_unconfirmed",
    "source": "https://pubmed.ncbi.nlm.nih.gov/17638488/"
  },
  {
    "key": "uwes-9",
    "locale": "en",
    "edition": "source-review-v1",
    "title": "Utrecht Work Engagement Scale (UWES-9)",
    "type": "standard_personal",
    "items": 9,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "commercial_contract_required",
    "source": "https://www.wilmarschaufeli.nl/downloads/"
  },
  {
    "key": "uwes-9",
    "locale": "es",
    "edition": "source-review-v1",
    "title": "Escala Utrecht de implicación laboral (UWES-9)",
    "type": "standard_personal",
    "items": 9,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "commercial_contract_required",
    "source": "https://www.wilmarschaufeli.nl/downloads/"
  },
  {
    "key": "uwes-9",
    "locale": "ru",
    "edition": "source-review-v1",
    "title": "Вовлечённость в работу (UWES-9)",
    "type": "standard_personal",
    "items": 9,
    "mode": "review_hold",
    "status": "rights_hold",
    "rights": "commercial_contract_required",
    "source": "https://www.wilmarschaufeli.nl/downloads/"
  }
];
