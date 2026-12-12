// Original schematic fixtures, NOT approved editorial decks or classic Tarot artwork.
// Intentionally no published runtime admission. The future server adapter must pin a reviewed release.
export const CARD_LOCALES=Object.freeze(['ru','en','es'])
function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value)}return value}
export const CARD_FIXTURE_DECKS=freeze([
  {
    "id": "metaphoric-fixture",
    "version": 1,
    "kind": "metaphoric",
    "status": "fixture",
    "cards": [
      {
        "id": "metaphoric.door",
        "asset": "/images/holistic-house/coach-cards/fixtures/door.svg",
        "title": {
          "ru": "Дверь",
          "en": "Door",
          "es": "Puerta"
        },
        "alt": {
          "ru": "Арка и свет за ней",
          "en": "An arch and light beyond",
          "es": "Un arco y luz detrás"
        },
        "meaning": null
      },
      {
        "id": "metaphoric.tree",
        "asset": "/images/holistic-house/coach-cards/fixtures/tree.svg",
        "title": {
          "ru": "Дерево",
          "en": "Tree",
          "es": "Árbol"
        },
        "alt": {
          "ru": "Дерево с широкими ветвями",
          "en": "A tree with broad branches",
          "es": "Un árbol de ramas amplias"
        },
        "meaning": null
      },
      {
        "id": "metaphoric.sea",
        "asset": "/images/holistic-house/coach-cards/fixtures/sea.svg",
        "title": {
          "ru": "Море",
          "en": "Sea",
          "es": "Mar"
        },
        "alt": {
          "ru": "Волны и горизонт",
          "en": "Waves and the horizon",
          "es": "Olas y horizonte"
        },
        "meaning": null
      },
      {
        "id": "metaphoric.mountain",
        "asset": "/images/holistic-house/coach-cards/fixtures/mountain.svg",
        "title": {
          "ru": "Гора",
          "en": "Mountain",
          "es": "Montaña"
        },
        "alt": {
          "ru": "Горы и тропа",
          "en": "Mountains and a path",
          "es": "Montañas y un sendero"
        },
        "meaning": null
      },
      {
        "id": "metaphoric.bridge",
        "asset": "/images/holistic-house/coach-cards/fixtures/bridge.svg",
        "title": {
          "ru": "Мост",
          "en": "Bridge",
          "es": "Puente"
        },
        "alt": {
          "ru": "Мост над водой",
          "en": "A bridge over water",
          "es": "Un puente sobre el agua"
        },
        "meaning": null
      },
      {
        "id": "metaphoric.nest",
        "asset": "/images/holistic-house/coach-cards/fixtures/nest.svg",
        "title": {
          "ru": "Гнездо",
          "en": "Nest",
          "es": "Nido"
        },
        "alt": {
          "ru": "Гнездо среди ветвей",
          "en": "A nest among branches",
          "es": "Un nido entre ramas"
        },
        "meaning": null
      }
    ]
  },
  {
    "id": "oracle-fixture",
    "version": 1,
    "kind": "oracle",
    "status": "fixture",
    "cards": [
      {
        "id": "oracle.pause",
        "asset": "/images/holistic-house/coach-cards/fixtures/pause.svg",
        "title": {
          "ru": "Пауза",
          "en": "Pause",
          "es": "Pausa"
        },
        "alt": {
          "ru": "Песочные часы",
          "en": "An hourglass",
          "es": "Un reloj de arena"
        },
        "meaning": {
          "ru": "Оставь место для размышления.",
          "en": "Make room for reflection.",
          "es": "Deja espacio para reflexionar."
        }
      },
      {
        "id": "oracle.boundary",
        "asset": "/images/holistic-house/coach-cards/fixtures/boundary.svg",
        "title": {
          "ru": "Границы",
          "en": "Boundaries",
          "es": "Límites"
        },
        "alt": {
          "ru": "Круг с открытым проходом",
          "en": "A circle with an opening",
          "es": "Un círculo con una abertura"
        },
        "meaning": {
          "ru": "Заметь, где тебе важно сказать нет.",
          "en": "Notice where saying no matters.",
          "es": "Observa dónde importa decir que no."
        }
      },
      {
        "id": "oracle.compass",
        "asset": "/images/holistic-house/coach-cards/fixtures/compass.svg",
        "title": {
          "ru": "Ориентир",
          "en": "Compass",
          "es": "Brújula"
        },
        "alt": {
          "ru": "Компас и четыре направления",
          "en": "A compass and four directions",
          "es": "Una brújula y cuatro direcciones"
        },
        "meaning": {
          "ru": "Вернись к тому, что для тебя важно.",
          "en": "Return to what matters to you.",
          "es": "Vuelve a lo que te importa."
        }
      },
      {
        "id": "oracle.tree",
        "asset": "/images/holistic-house/coach-cards/fixtures/tree.svg",
        "title": {
          "ru": "Дерево",
          "en": "Tree",
          "es": "Árbol"
        },
        "alt": {
          "ru": "Дерево с широкими ветвями",
          "en": "A tree with broad branches",
          "es": "Un árbol de ramas amplias"
        },
        "meaning": {
          "ru": "Заметь то, на что можешь опереться.",
          "en": "Notice what you can lean on.",
          "es": "Observa en qué puedes apoyarte."
        }
      },
      {
        "id": "oracle.sea",
        "asset": "/images/holistic-house/coach-cards/fixtures/sea.svg",
        "title": {
          "ru": "Море",
          "en": "Sea",
          "es": "Mar"
        },
        "alt": {
          "ru": "Волны и горизонт",
          "en": "Waves and the horizon",
          "es": "Olas y horizonte"
        },
        "meaning": {
          "ru": "Позволь себе замечать перемены.",
          "en": "Allow yourself to notice change.",
          "es": "Permítete observar los cambios."
        }
      },
      {
        "id": "oracle.sun",
        "asset": "/images/holistic-house/coach-cards/fixtures/sun.svg",
        "title": {
          "ru": "Солнце",
          "en": "The Sun",
          "es": "El Sol"
        },
        "alt": {
          "ru": "Солнце над горизонтом",
          "en": "The sun above the horizon",
          "es": "El sol sobre el horizonte"
        },
        "meaning": {
          "ru": "Обрати внимание на то, что придаёт ясность.",
          "en": "Notice what brings clarity.",
          "es": "Observa qué aporta claridad."
        }
      }
    ]
  },
  {
    "id": "tarot-fixture",
    "version": 1,
    "kind": "tarot",
    "status": "fixture",
    "cards": [
      {
        "id": "tarot.moon",
        "asset": "/images/holistic-house/coach-cards/fixtures/moon.svg",
        "title": {
          "ru": "Луна",
          "en": "The Moon",
          "es": "La Luna"
        },
        "alt": {
          "ru": "Луна над водой",
          "en": "The moon above water",
          "es": "La luna sobre el agua"
        },
        "meaning": {
          "ru": "Неопределённость и воображение.",
          "en": "Uncertainty and imagination.",
          "es": "Incertidumbre e imaginación."
        }
      },
      {
        "id": "tarot.star",
        "asset": "/images/holistic-house/coach-cards/fixtures/star.svg",
        "title": {
          "ru": "Звезда",
          "en": "The Star",
          "es": "La Estrella"
        },
        "alt": {
          "ru": "Звезда в ночном небе",
          "en": "A star in the night sky",
          "es": "Una estrella en el cielo nocturno"
        },
        "meaning": {
          "ru": "Надежда и восстановление.",
          "en": "Hope and renewal.",
          "es": "Esperanza y renovación."
        }
      },
      {
        "id": "tarot.sun",
        "asset": "/images/holistic-house/coach-cards/fixtures/sun.svg",
        "title": {
          "ru": "Солнце",
          "en": "The Sun",
          "es": "El Sol"
        },
        "alt": {
          "ru": "Солнце над горизонтом",
          "en": "The sun above the horizon",
          "es": "El sol sobre el horizonte"
        },
        "meaning": {
          "ru": "Обрати внимание на то, что придаёт ясность.",
          "en": "Notice what brings clarity.",
          "es": "Observa qué aporta claridad."
        }
      },
      {
        "id": "tarot.hermit",
        "asset": "/images/holistic-house/coach-cards/fixtures/compass.svg",
        "title": {
          "ru": "Отшельник",
          "en": "The Hermit",
          "es": "El Ermitaño"
        },
        "alt": {
          "ru": "Компас и четыре направления",
          "en": "A compass and four directions",
          "es": "Una brújula y cuatro direcciones"
        },
        "meaning": {
          "ru": "Созерцание и внутренний поиск.",
          "en": "Contemplation and inner search.",
          "es": "Contemplación y búsqueda interior."
        }
      },
      {
        "id": "tarot.strength",
        "asset": "/images/holistic-house/coach-cards/fixtures/tree.svg",
        "title": {
          "ru": "Сила",
          "en": "Strength",
          "es": "La Fuerza"
        },
        "alt": {
          "ru": "Дерево с широкими ветвями",
          "en": "A tree with broad branches",
          "es": "Un árbol de ramas amplias"
        },
        "meaning": {
          "ru": "Терпение и внутренняя сила.",
          "en": "Patience and inner strength.",
          "es": "Paciencia y fortaleza interior."
        }
      },
      {
        "id": "tarot.fool",
        "asset": "/images/holistic-house/coach-cards/fixtures/door.svg",
        "title": {
          "ru": "Шут",
          "en": "The Fool",
          "es": "El Loco"
        },
        "alt": {
          "ru": "Арка и свет за ней",
          "en": "An arch and light beyond",
          "es": "Un arco y luz detrás"
        },
        "meaning": {
          "ru": "Начало и открытость новому.",
          "en": "Beginnings and openness to the new.",
          "es": "Comienzos y apertura a lo nuevo."
        }
      }
    ]
  }
])
export const CARD_SPREADS=freeze([
  {
    "id": "moment",
    "version": 1,
    "kinds": [
      "metaphoric",
      "oracle",
      "tarot"
    ],
    "positions": [
      {
        "id": "p1",
        "label": {
          "ru": "Что важно заметить",
          "en": "What to notice",
          "es": "Qué observar"
        }
      }
    ],
    "allowClarifier": true
  },
  {
    "id": "resource",
    "version": 1,
    "kinds": [
      "metaphoric",
      "oracle"
    ],
    "positions": [
      {
        "id": "p1",
        "label": {
          "ru": "Мой ресурс",
          "en": "My resource",
          "es": "Mi recurso"
        }
      }
    ],
    "allowClarifier": true
  },
  {
    "id": "daily",
    "version": 1,
    "kinds": [
      "oracle",
      "tarot"
    ],
    "positions": [
      {
        "id": "p1",
        "label": {
          "ru": "Подсказка дня",
          "en": "Daily reflection",
          "es": "Reflexión del día"
        }
      }
    ],
    "allowClarifier": true
  },
  {
    "id": "situation-obstacle-advice",
    "version": 1,
    "kinds": [
      "metaphoric",
      "oracle",
      "tarot"
    ],
    "positions": [
      {
        "id": "p1",
        "label": {
          "ru": "Ситуация",
          "en": "Situation",
          "es": "Situación"
        }
      },
      {
        "id": "p2",
        "label": {
          "ru": "Препятствие",
          "en": "Obstacle",
          "es": "Obstáculo"
        }
      },
      {
        "id": "p3",
        "label": {
          "ru": "Совет",
          "en": "Guidance",
          "es": "Orientación"
        }
      }
    ],
    "allowClarifier": true
  },
  {
    "id": "past-present-direction",
    "version": 1,
    "kinds": [
      "metaphoric",
      "tarot"
    ],
    "positions": [
      {
        "id": "p1",
        "label": {
          "ru": "Прошлое",
          "en": "Past",
          "es": "Pasado"
        }
      },
      {
        "id": "p2",
        "label": {
          "ru": "Настоящее",
          "en": "Present",
          "es": "Presente"
        }
      },
      {
        "id": "p3",
        "label": {
          "ru": "Возможное направление",
          "en": "Possible direction",
          "es": "Posible dirección"
        }
      }
    ],
    "allowClarifier": true
  },
  {
    "id": "relationship",
    "version": 1,
    "kinds": [
      "metaphoric",
      "oracle",
      "tarot"
    ],
    "positions": [
      {
        "id": "p1",
        "label": {
          "ru": "Я",
          "en": "Me",
          "es": "Yo"
        }
      },
      {
        "id": "p2",
        "label": {
          "ru": "Моё восприятие партнёра",
          "en": "My view of my partner",
          "es": "Mi percepción de mi pareja"
        }
      },
      {
        "id": "p3",
        "label": {
          "ru": "Отношения",
          "en": "Relationship",
          "es": "Relación"
        }
      }
    ],
    "allowClarifier": true
  },
  {
    "id": "two-paths",
    "version": 1,
    "kinds": [
      "metaphoric",
      "oracle",
      "tarot"
    ],
    "positions": [
      {
        "id": "p1",
        "label": {
          "ru": "Путь А",
          "en": "Path A",
          "es": "Camino A"
        }
      },
      {
        "id": "p2",
        "label": {
          "ru": "Путь Б",
          "en": "Path B",
          "es": "Camino B"
        }
      },
      {
        "id": "p3",
        "label": {
          "ru": "Что учесть",
          "en": "What to consider",
          "es": "Qué tener en cuenta"
        }
      }
    ],
    "allowClarifier": true
  },
  {
    "id": "desire-fear-resource",
    "version": 1,
    "kinds": [
      "metaphoric",
      "oracle",
      "tarot"
    ],
    "positions": [
      {
        "id": "p1",
        "label": {
          "ru": "Желание",
          "en": "Desire",
          "es": "Deseo"
        }
      },
      {
        "id": "p2",
        "label": {
          "ru": "Страх",
          "en": "Fear",
          "es": "Miedo"
        }
      },
      {
        "id": "p3",
        "label": {
          "ru": "Ресурс",
          "en": "Resource",
          "es": "Recurso"
        }
      }
    ],
    "allowClarifier": true
  },
  {
    "id": "five-perspectives",
    "version": 1,
    "kinds": [
      "metaphoric",
      "oracle",
      "tarot"
    ],
    "positions": [
      {
        "id": "p1",
        "label": {
          "ru": "Тема",
          "en": "Theme",
          "es": "Tema"
        }
      },
      {
        "id": "p2",
        "label": {
          "ru": "Что помогает",
          "en": "What helps",
          "es": "Qué ayuda"
        }
      },
      {
        "id": "p3",
        "label": {
          "ru": "Что мешает",
          "en": "What hinders",
          "es": "Qué dificulta"
        }
      },
      {
        "id": "p4",
        "label": {
          "ru": "Вариант действия",
          "en": "Possible action",
          "es": "Posible acción"
        }
      },
      {
        "id": "p5",
        "label": {
          "ru": "Ресурс",
          "en": "Resource",
          "es": "Recurso"
        }
      }
    ],
    "allowClarifier": true
  }
])
const localized=value=>value&&CARD_LOCALES.every(locale=>typeof value[locale]==='string'&&value[locale].trim()&&value[locale].length<=240)
export function validateCardDeck(deck){
 if(!deck||!/^[-a-z0-9]+$/.test(deck.id)||!Number.isSafeInteger(deck.version)||deck.version<1||!['metaphoric','oracle','tarot'].includes(deck.kind)||!['fixture','approved'].includes(deck.status)||!Array.isArray(deck.cards)||deck.cards.length<1||deck.cards.length>150)return false
 if(new Set(deck.cards.map(c=>c?.id)).size!==deck.cards.length)return false
 if(deck.status==='approved'&&(!/^[a-f0-9]{64}$/.test(deck.contentHash||'')||typeof deck.licenseRef!=='string'||!deck.licenseRef.trim()))return false
 return deck.cards.every(c=>c&&/^[a-z0-9]+(?:[.-][a-z0-9]+)+$/.test(c.id)&&c.id.length<=100&&typeof c.asset==='string'&&/^\/images\/holistic-house\/coach-cards\/[a-zA-Z0-9/_-]+\.(svg|webp|avif|png)$/.test(c.asset)&&localized(c.title)&&localized(c.alt)&&(deck.kind==='metaphoric'?c.meaning===null:localized(c.meaning))&&(deck.status!=='approved'||(/^[a-f0-9]{64}$/.test(c.imageSha256||'')&&typeof c.licenseRef==='string'&&c.licenseRef.trim()&&!c.asset.includes('/fixtures/'))))
}
export function validateCardSpread(spread){
 return Boolean(spread&&/^[a-z0-9-]+$/.test(spread.id)&&Number.isSafeInteger(spread.version)&&spread.version>0&&Array.isArray(spread.kinds)&&spread.kinds.length>0&&spread.kinds.every(k=>['metaphoric','oracle','tarot'].includes(k))&&Array.isArray(spread.positions)&&[1,3,5].includes(spread.positions.length)&&new Set(spread.positions.map(p=>p?.id)).size===spread.positions.length&&spread.positions.every(p=>p&&/^p[1-5]$/.test(p.id)&&localized(p.label))&&typeof spread.allowClarifier==='boolean')
}
export function cardRelease(catalog,id,version){return catalog.find(d=>d.id===id&&d.version===version)||null}
export function cardSpread(id,version=1){return CARD_SPREADS.find(s=>s.id===id&&s.version===version)||null}
