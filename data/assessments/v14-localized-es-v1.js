// Immutable Spanish forward translations; independent psychometric validation not established.
import {deepFreeze} from '../../lib/assessments/contracts.js'
export const V14_LOCALIZED_ES_DEFINITIONS=deepFreeze([
  {
    "id": "911369e5-8f23-52a4-a068-9717281aa776",
    "key": "ipip-attending-to-emotions-10",
    "title": "IPIP — Attending to Emotions · ES",
    "source": {
      "url": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
      "title": "International Personality Item Pool — Attending to Emotions",
      "citation": "Barchard (2001), IPIP scales measuring seven components potentially related to emotional intelligence; implemented form: Attending to Emotions only.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newEmotionalIntelligenceTable.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate more self-reported attention to emotions. More attention is not necessarily healthier or better; this is not an emotional intelligence total, emotion-regulation ability score or treatment target.",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationSourceDefinitionId": "16f2f3e7-2462-5e62-b94b-ff452b51819a",
      "translationSourceContentHash": "sha256:5a5a80f4a3f0ad4ec20e52a4ca9e8745f5e646dd08e181d44aff9caef260334a",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.attending_to_emotions",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-attending-to-emotions-10.01",
            "ipip-attending-to-emotions-10.02",
            "ipip-attending-to-emotions-10.03",
            "ipip-attending-to-emotions-10.04",
            "ipip-attending-to-emotions-10.05",
            "ipip-attending-to-emotions-10.06",
            "ipip-attending-to-emotions-10.07",
            "ipip-attending-to-emotions-10.08",
            "ipip-attending-to-emotions-10.09",
            "ipip-attending-to-emotions-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-attending-to-emotions-10.06",
            "ipip-attending-to-emotions-10.07",
            "ipip-attending-to-emotions-10.08",
            "ipip-attending-to-emotions-10.09",
            "ipip-attending-to-emotions-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Attending to Emotions"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-attending-to-emotions-10.01",
        "text": "Pienso en las causas de mis emociones.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.02",
        "text": "Presto mucha atención a mis sentimientos.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.03",
        "text": "Normalmente soy consciente de cómo me siento.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.04",
        "text": "Noto mis emociones.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.05",
        "text": "A menudo me detengo a analizar cómo me siento.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.06",
        "text": "Rara vez pienso en cómo me siento.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.07",
        "text": "Rara vez analizo mis emociones.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.08",
        "text": "No estoy en contacto con mis sentimientos.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.09",
        "text": "A menudo ignoro mis sentimientos.",
        "required": true
      },
      {
        "id": "ipip-attending-to-emotions-10.10",
        "text": "Rara vez noto mis reacciones emocionales.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy poco exacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:26158d787e25a4aaa58960fc6407b7b3976ceebb2c2fec0864b55bfd65f0fedc"
  },
  {
    "id": "d7f0bba4-e063-516e-aa26-737fe94bc3eb",
    "key": "ipip-empathic-concern-10",
    "title": "IPIP — Empathic concern · ES",
    "source": {
      "url": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
      "title": "IPIP: Barchard (2001), components related to Emotional Intelligence",
      "citation": "Barchard, K. A. (2001). Seven components potentially related to emotional intelligence, as published in the IPIP scale keys.",
      "permission": "Public-domain original IPIP scales; commercial and non-commercial use explicitly permitted.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "nonDiagnostic": true,
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "A self-description trait sum; higher is not inherently healthier. Do not label clinical ability, percentile or diagnosis.",
      "translationSourceDefinitionId": "608dce45-8984-51bc-9f1d-5dc8aa9eac8e",
      "translationSourceContentHash": "sha256:e8661dad68762e77e466943ab40231675c2447a6872176063c3a74165067558f",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.empathic_concern",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-empathic-concern-10.01",
            "ipip-empathic-concern-10.02",
            "ipip-empathic-concern-10.03",
            "ipip-empathic-concern-10.04",
            "ipip-empathic-concern-10.05",
            "ipip-empathic-concern-10.06",
            "ipip-empathic-concern-10.07",
            "ipip-empathic-concern-10.08",
            "ipip-empathic-concern-10.09",
            "ipip-empathic-concern-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-empathic-concern-10.06",
            "ipip-empathic-concern-10.07",
            "ipip-empathic-concern-10.08",
            "ipip-empathic-concern-10.09",
            "ipip-empathic-concern-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Empathic concern"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-empathic-concern-10.01",
        "text": "Me preocupo por los demás.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.02",
        "text": "Siento compasión por quienes están en una situación peor que la mía.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.03",
        "text": "Simpatizo con las personas sin hogar.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.04",
        "text": "Creo que quienes cometen delitos deberían recibir ayuda en vez de castigo.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.05",
        "text": "Creo que las personas pobres merecen nuestra compasión.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.06",
        "text": "Me preocupo poco por los demás.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.07",
        "text": "No siento compasión por quienes cometen delitos.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.08",
        "text": "Desprecio cualquier muestra de debilidad.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.09",
        "text": "No me gusta involucrarme en los problemas ajenos.",
        "required": true
      },
      {
        "id": "ipip-empathic-concern-10.10",
        "text": "Siento poca compasión por las personas desempleadas.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy poco exacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": 90,
    "contentHash": "sha256:008b78039cd8af1a87cf6b4e01607c5824e9a16eed3f0dcd49380bcd51c8fb15"
  },
  {
    "id": "0f863817-f2b4-51f1-ad55-a21a6305ba38",
    "key": "ipip-responsive-distress-10",
    "title": "IPIP — Responsive distress · ES",
    "source": {
      "url": "https://ipip.ori.org/newEmotionalIntelligenceKey.htm",
      "title": "IPIP: Barchard (2001), components related to Emotional Intelligence",
      "citation": "Barchard, K. A. (2001). Seven components potentially related to emotional intelligence, as published in the IPIP scale keys.",
      "permission": "Public-domain original IPIP scales; commercial and non-commercial use explicitly permitted.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "nonDiagnostic": true,
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "A self-description trait sum; higher is not inherently healthier. Do not label clinical ability, percentile or diagnosis.",
      "translationSourceDefinitionId": "eea5bd21-9620-5fd6-bc2a-9809e590fbd2",
      "translationSourceContentHash": "sha256:3f6e099c8027c79bc1fe1d8d46910d0f56c63ed08989714e984d04addde8b282",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.responsive_distress",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-responsive-distress-10.01",
            "ipip-responsive-distress-10.02",
            "ipip-responsive-distress-10.03",
            "ipip-responsive-distress-10.04",
            "ipip-responsive-distress-10.05",
            "ipip-responsive-distress-10.06",
            "ipip-responsive-distress-10.07",
            "ipip-responsive-distress-10.08",
            "ipip-responsive-distress-10.09",
            "ipip-responsive-distress-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-responsive-distress-10.06",
            "ipip-responsive-distress-10.07",
            "ipip-responsive-distress-10.08",
            "ipip-responsive-distress-10.09",
            "ipip-responsive-distress-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Responsive distress"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-responsive-distress-10.01",
        "text": "Me conmueven profundamente las desgracias ajenas.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.02",
        "text": "Me emociono fácilmente hasta las lágrimas.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.03",
        "text": "Sufro por las penas de los demás.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.04",
        "text": "Me afectan las desgracias de desconocidos.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.05",
        "text": "Me entristecería ver a un animal herido.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.06",
        "text": "Mantengo la calma incluso en situaciones tensas.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.07",
        "text": "Los acontecimientos no me alteran fácilmente.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.08",
        "text": "El sufrimiento de los demás no me afecta.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.09",
        "text": "Rara vez lloro con películas tristes.",
        "required": true
      },
      {
        "id": "ipip-responsive-distress-10.10",
        "text": "Mantengo la calma en situaciones de emergencia.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy poco exacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": 90,
    "contentHash": "sha256:1ad05d1b390a12382da8f08f41b55bd627b7b2b98457f0ab3d13c877586c2cda"
  },
  {
    "id": "48a1cba9-1aff-56c3-ad8e-c74accf4a118",
    "key": "ipip-ipc-32",
    "title": "IPIP Interpersonal Circumplex — full 32-item profile · ES",
    "source": {
      "url": "https://ipip.ori.org/newIPIP-IPCScoringKey.htm",
      "title": "Markey and Markey (2009) IPIP-IPC original survey and octant keys",
      "citation": "Markey, P. M., & Markey, C. N. (2009). A brief assessment of the interpersonal circumplex: The IPIP-IPC. Assessment, 16, 352–361.",
      "permission": "Original IPIP source items and scoring keys are public domain and permit commercial website administration; third-party proprietary NEO-PI-R or copyrighted IIP instruments are NOT reproduced.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newIPIP-IPCScoringKey.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Published IPIP-IPC original English interpersonal-behavior items; eight non-normative octant means. Not a clinical Inventory of Interpersonal Problems, therapy diagnosis or ranking.",
      "translationSourceDefinitionId": "7b4be9f3-7473-59e1-9d82-39aff2d669ac",
      "translationSourceContentHash": "sha256:a26750f12dabfba9f5b74ea815c56b75982e8cfac3c11d49d288b670935cb68a",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipipc.pa",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.06",
            "ipc.14",
            "ipc.22",
            "ipc.30"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Assured-Dominant (PA)"
        },
        {
          "key": "trait.ipipipc.bc",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.07",
            "ipc.15",
            "ipc.23",
            "ipc.31"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Arrogant-Calculating (BC)"
        },
        {
          "key": "trait.ipipipc.de",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.08",
            "ipc.16",
            "ipc.24",
            "ipc.32"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Cold-Hearted (DE)"
        },
        {
          "key": "trait.ipipipc.fg",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.01",
            "ipc.09",
            "ipc.17",
            "ipc.25"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Aloof-Introverted (FG)"
        },
        {
          "key": "trait.ipipipc.hi",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.02",
            "ipc.10",
            "ipc.18",
            "ipc.26"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Unassured-Submissive (HI)"
        },
        {
          "key": "trait.ipipipc.jk",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.03",
            "ipc.11",
            "ipc.19",
            "ipc.27"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Unassuming-Ingenuous (JK)"
        },
        {
          "key": "trait.ipipipc.lm",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.04",
            "ipc.12",
            "ipc.20",
            "ipc.28"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Warm-Agreeable (LM)"
        },
        {
          "key": "trait.ipipipc.no",
          "max": 5,
          "min": 1,
          "items": [
            "ipc.05",
            "ipc.13",
            "ipc.21",
            "ipc.29"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [],
          "dimensionClass": "trait",
          "sourceConstruct": "Gregarious-Extraverted (NO)"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipc.01",
        "text": "Hablo poco cuando estoy con desconocidos.",
        "required": true
      },
      {
        "id": "ipc.02",
        "text": "Hablo en voz baja.",
        "required": true
      },
      {
        "id": "ipc.03",
        "text": "Tolero mucho de los demás.",
        "required": true
      },
      {
        "id": "ipc.04",
        "text": "Me intereso por las personas.",
        "required": true
      },
      {
        "id": "ipc.05",
        "text": "Me siento a gusto entre la gente.",
        "required": true
      },
      {
        "id": "ipc.06",
        "text": "Exijo ser el centro de atención.",
        "required": true
      },
      {
        "id": "ipc.07",
        "text": "Critico despiadadamente a los demás.",
        "required": true
      },
      {
        "id": "ipc.08",
        "text": "Creo que las personas deben valerse por sí mismas.",
        "required": true
      },
      {
        "id": "ipc.09",
        "text": "Soy una persona muy reservada.",
        "required": true
      },
      {
        "id": "ipc.10",
        "text": "Dejo que los demás terminen de hablar.",
        "required": true
      },
      {
        "id": "ipc.11",
        "text": "Acepto las cosas tal como vienen.",
        "required": true
      },
      {
        "id": "ipc.12",
        "text": "Tranquilizo y animo a los demás.",
        "required": true
      },
      {
        "id": "ipc.13",
        "text": "Inicio conversaciones.",
        "required": true
      },
      {
        "id": "ipc.14",
        "text": "Hablo más que los demás.",
        "required": true
      },
      {
        "id": "ipc.15",
        "text": "Llevo la contraria a otros.",
        "required": true
      },
      {
        "id": "ipc.16",
        "text": "No me dejo convencer por historias lastimeras.",
        "required": true
      },
      {
        "id": "ipc.17",
        "text": "No hablo mucho.",
        "required": true
      },
      {
        "id": "ipc.18",
        "text": "Rara vez presumo de mis logros.",
        "required": true
      },
      {
        "id": "ipc.19",
        "text": "Pienso primero en los demás.",
        "required": true
      },
      {
        "id": "ipc.20",
        "text": "Me intereso por el bienestar de los demás.",
        "required": true
      },
      {
        "id": "ipc.21",
        "text": "Hablo con muchas personas distintas en las fiestas.",
        "required": true
      },
      {
        "id": "ipc.22",
        "text": "Hablo en voz alta.",
        "required": true
      },
      {
        "id": "ipc.23",
        "text": "Respondo bruscamente a la gente.",
        "required": true
      },
      {
        "id": "ipc.24",
        "text": "No suelo pensar mucho las cosas.",
        "required": true
      },
      {
        "id": "ipc.25",
        "text": "Tengo poco que decir.",
        "required": true
      },
      {
        "id": "ipc.26",
        "text": "No me gusta ser el centro de atención.",
        "required": true
      },
      {
        "id": "ipc.27",
        "text": "Rara vez distorsiono la verdad.",
        "required": true
      },
      {
        "id": "ipc.28",
        "text": "Me llevo bien con los demás.",
        "required": true
      },
      {
        "id": "ipc.29",
        "text": "Me encantan las fiestas multitudinarias.",
        "required": true
      },
      {
        "id": "ipc.30",
        "text": "Exijo atención.",
        "required": true
      },
      {
        "id": "ipc.31",
        "text": "Tengo una lengua mordaz.",
        "required": true
      },
      {
        "id": "ipc.32",
        "text": "No me interesan los problemas ajenos.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy poco exacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:013c39f78f43366c77e078a2a0e65746d29b87d7a36111dffd4fee8e67135c73"
  },
  {
    "id": "12dd6b41-9c6f-551e-a0b0-63263d0405e8",
    "key": "mini-ipip-20",
    "title": "Personality tendencies · ES",
    "source": {
      "url": "https://www.ipip.ori.org/MiniIPIPKey.htm",
      "title": "Mini-IPIP Scoring Key",
      "permission": "public-domain",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "retrievedAt": "2026-10-02",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "sourceContentHash": "sha256:a9451a4356aaf8a7b83cb8d7e23807dfc7c7915dd91b49221c9ced6ba551eea9",
      "translationSourceDefinitionId": "921c3ba9-2c20-5763-867f-29553cd491cd",
      "translationSourceContentHash": "sha256:90b6a606ad9ff09a80379e983caf58be69d8a70072fde24c7172bb43aa0240eb",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering",
      "reviewedAt": "2026-12-08"
    },
    "factors": [
      {
        "key": "extraversion",
        "max": 20,
        "min": 4,
        "label": "Extraversion"
      },
      {
        "key": "agreeableness",
        "max": 20,
        "min": 4,
        "label": "Agreeableness"
      },
      {
        "key": "conscientiousness",
        "max": 20,
        "min": 4,
        "label": "Conscientiousness"
      },
      {
        "key": "neuroticism",
        "max": 20,
        "min": 4,
        "label": "Neuroticism"
      },
      {
        "key": "intellect_imagination",
        "max": 20,
        "min": 4,
        "label": "Intellect / Imagination"
      }
    ],
    "version": "v1",
    "questions": [
      {
        "id": "mini-ipip-20.en.01",
        "text": "Soy el alma de la fiesta.",
        "keyed": "+",
        "factor": "extraversion",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.02",
        "text": "Me solidarizo con los sentimientos de los demás.",
        "keyed": "+",
        "factor": "agreeableness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.03",
        "text": "Hago las tareas domésticas enseguida.",
        "keyed": "+",
        "factor": "conscientiousness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.04",
        "text": "Tengo cambios de ánimo frecuentes.",
        "keyed": "+",
        "factor": "neuroticism",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.05",
        "text": "Tengo una imaginación viva.",
        "keyed": "+",
        "factor": "intellect_imagination",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.06",
        "text": "No hablo mucho.",
        "keyed": "-",
        "factor": "extraversion",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.07",
        "text": "No me interesan los problemas ajenos.",
        "keyed": "-",
        "factor": "agreeableness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.08",
        "text": "A menudo olvido devolver las cosas a su lugar.",
        "keyed": "-",
        "factor": "conscientiousness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.09",
        "text": "Estoy relajado la mayor parte del tiempo.",
        "keyed": "-",
        "factor": "neuroticism",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.10",
        "text": "No me interesan las ideas abstractas.",
        "keyed": "-",
        "factor": "intellect_imagination",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.11",
        "text": "Hablo con muchas personas distintas en las fiestas.",
        "keyed": "+",
        "factor": "extraversion",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.12",
        "text": "Siento las emociones de los demás.",
        "keyed": "+",
        "factor": "agreeableness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.13",
        "text": "Me gusta el orden.",
        "keyed": "+",
        "factor": "conscientiousness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.14",
        "text": "Me altero fácilmente.",
        "keyed": "+",
        "factor": "neuroticism",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.15",
        "text": "Me cuesta comprender las ideas abstractas.",
        "keyed": "-",
        "factor": "intellect_imagination",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.16",
        "text": "Me mantengo en un segundo plano.",
        "keyed": "-",
        "factor": "extraversion",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.17",
        "text": "No me interesan mucho los demás.",
        "keyed": "-",
        "factor": "agreeableness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.18",
        "text": "Desordeno las cosas.",
        "keyed": "-",
        "factor": "conscientiousness",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.19",
        "text": "Rara vez me siento decaído.",
        "keyed": "-",
        "factor": "neuroticism",
        "required": true
      },
      {
        "id": "mini-ipip-20.en.20",
        "text": "No tengo buena imaginación.",
        "keyed": "-",
        "factor": "intellect_imagination",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "mini-ipip-20",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy poco exacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "contentHash": "sha256:63bf24512c82ee726087b367c566dc46acc9382a4f05b20be51c9572b42fbad7"
  },
  {
    "id": "5b32e0b4-ba03-5ab7-ae33-42ff3fc1230f",
    "key": "ipip-locus-of-control-internality-10",
    "title": "IPIP — Locus of Control: Internality · ES",
    "source": {
      "url": "https://ipip.ori.org/newSingleConstructsKey.htm",
      "title": "International Personality Item Pool — Locus of Control: Internality",
      "citation": "Levenson (1981), comparator cited by the IPIP single-construct table; implemented form: individual 10-item IPIP control-beliefs scale, not the original Levenson scale.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newSingleConstructs.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate stronger self-reported internal control beliefs. This is not evidence that a person controls every outcome, and it must not be used to blame someone for adverse circumstances.",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationSourceDefinitionId": "3cd0d016-d40e-5837-a90c-36fb9c794ace",
      "translationSourceContentHash": "sha256:4bab4e91124abd7a1034e4221dadbd2794f4ecf39a1192924c6a72e1e9b2f65c",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.locus_of_control_internality",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-locus-of-control-internality-10.01",
            "ipip-locus-of-control-internality-10.02",
            "ipip-locus-of-control-internality-10.03",
            "ipip-locus-of-control-internality-10.04",
            "ipip-locus-of-control-internality-10.05",
            "ipip-locus-of-control-internality-10.06",
            "ipip-locus-of-control-internality-10.07",
            "ipip-locus-of-control-internality-10.08",
            "ipip-locus-of-control-internality-10.09",
            "ipip-locus-of-control-internality-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-locus-of-control-internality-10.07",
            "ipip-locus-of-control-internality-10.08",
            "ipip-locus-of-control-internality-10.09",
            "ipip-locus-of-control-internality-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Locus of Control: Internality"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-locus-of-control-internality-10.01",
        "text": "Creo que mi éxito depende de mi capacidad y no de la suerte.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.02",
        "text": "Creo que los acontecimientos de mi vida dependen únicamente de mí.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.03",
        "text": "Simplemente sé que tendré éxito.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.04",
        "text": "Creo que trabajando duro se puede conseguir cualquier cosa.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.05",
        "text": "Me siento a gusto conmigo mismo.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.06",
        "text": "Siempre sé por qué hago las cosas.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.07",
        "text": "Veo dificultades por todas partes.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.08",
        "text": "Creo que las desgracias ocurren por mala suerte.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.09",
        "text": "No puedo valerme por mí mismo.",
        "required": true
      },
      {
        "id": "ipip-locus-of-control-internality-10.10",
        "text": "Siento que mi vida carece de rumbo.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy poco exacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:521e19b5bb03c049407f669d1bd9ed281ee95bf85b61a345e9850173160360c0"
  },
  {
    "id": "37462e76-e724-54fa-a573-2a9dc5f317ff",
    "key": "ipip-aspect-industriousness-10",
    "title": "IPIP Big Five Aspect — Industriousness · ES",
    "source": {
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "title": "IPIP item sets of the Big Five Aspects Scales (BFAS)",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93, 880–896.",
      "permission": "Public-domain IPIP items; only aspect sets containing no items explicitly flagged as outside-IPIP-origin on the BFAS source page.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "One original-English 10-item aspect scored descriptively (mean 1–5). No clinical cutoff or diagnosis.",
      "translationSourceDefinitionId": "674407f4-04f2-5cfc-a9a1-2ba8702fe8a4",
      "translationSourceContentHash": "sha256:04e6c71c699c983908c11b88dcb752c7482c30774b8a9978936b12a4b398071d",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.industriousness",
          "max": 5,
          "min": 1,
          "items": [
            "bfas.ipip_aspect_industriousness_10.01",
            "bfas.ipip_aspect_industriousness_10.02",
            "bfas.ipip_aspect_industriousness_10.03",
            "bfas.ipip_aspect_industriousness_10.04",
            "bfas.ipip_aspect_industriousness_10.05",
            "bfas.ipip_aspect_industriousness_10.06",
            "bfas.ipip_aspect_industriousness_10.07",
            "bfas.ipip_aspect_industriousness_10.08",
            "bfas.ipip_aspect_industriousness_10.09",
            "bfas.ipip_aspect_industriousness_10.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.ipip_aspect_industriousness_10.05",
            "bfas.ipip_aspect_industriousness_10.06",
            "bfas.ipip_aspect_industriousness_10.07",
            "bfas.ipip_aspect_industriousness_10.08",
            "bfas.ipip_aspect_industriousness_10.09",
            "bfas.ipip_aspect_industriousness_10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Industriousness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "bfas.ipip_aspect_industriousness_10.01",
        "text": "Llevo a cabo mis planes.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.02",
        "text": "Termino lo que empiezo.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.03",
        "text": "Hago las cosas con rapidez.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.04",
        "text": "Siempre sé lo que estoy haciendo.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.05",
        "text": "Pierdo el tiempo.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.06",
        "text": "Me cuesta ponerme a trabajar.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.07",
        "text": "Estropeo las cosas.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.08",
        "text": "No centro mi atención en la tarea que tengo entre manos.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.09",
        "text": "Pospongo las decisiones.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_industriousness_10.10",
        "text": "Me distraigo con facilidad.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy poco exacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:32670df1b2fecacbbb3ee44a6b50912f31587b8cf0fc5802ccfd68327c6b8192"
  },
  {
    "id": "76741d07-6d97-5d9c-a1eb-8ceaf7a6fbe8",
    "key": "ipip-optimism-10",
    "title": "IPIP — Optimism · ES",
    "source": {
      "url": "https://ipip.ori.org/newSingleConstructsKey.htm",
      "title": "International Personality Item Pool — Optimism",
      "citation": "Scheier, Carver & Bridges (1994), comparator cited by the IPIP single-construct table; implemented form: 10-item IPIP representation.",
      "permission": "Public-domain IPIP items, scales and inventories; commercial and non-commercial use and online administration permitted. This does not imply endorsement or clinical certification.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/newScoringInstructions.htm",
      "evidenceUrl": "https://ipip.ori.org/newSingleConstructs.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Higher sums indicate more self-reported optimism in this IPIP item set. This is not the original Life Orientation Test or LOT-R and does not measure mental health or guarantee future success.",
      "onlinePermissionUrl": "https://ipip.ori.org/IPIPImplementationsAroundTheWeb.htm",
      "translationSourceDefinitionId": "3bcd58c5-07d2-522a-ade3-ee97081c7915",
      "translationSourceContentHash": "sha256:9aad38d04d3e172962eb97080d8257bc94f23d1648e7e6d7eb1963e4fa3aaa32",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP exact source, translation with unchanged response ordering"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipip.optimism",
          "max": 50,
          "min": 10,
          "items": [
            "ipip-optimism-10.01",
            "ipip-optimism-10.02",
            "ipip-optimism-10.03",
            "ipip-optimism-10.04",
            "ipip-optimism-10.05",
            "ipip-optimism-10.06",
            "ipip-optimism-10.07",
            "ipip-optimism-10.08",
            "ipip-optimism-10.09",
            "ipip-optimism-10.10"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-optimism-10.05",
            "ipip-optimism-10.06",
            "ipip-optimism-10.07",
            "ipip-optimism-10.08",
            "ipip-optimism-10.09",
            "ipip-optimism-10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Optimism"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-optimism-10.01",
        "text": "Simplemente sé que tendré éxito.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.02",
        "text": "Me siento a gusto conmigo mismo.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.03",
        "text": "Rara vez me siento decaído.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.04",
        "text": "Veo el lado positivo de la vida.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.05",
        "text": "Tengo una visión sombría del futuro.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.06",
        "text": "Siento que mi vida carece de rumbo.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.07",
        "text": "No me gusto.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.08",
        "text": "A menudo me siento decaído.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.09",
        "text": "Veo dificultades por todas partes.",
        "required": true
      },
      {
        "id": "ipip-optimism-10.10",
        "text": "A menudo estoy de mal humor.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy poco exacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:24d1473b193c4158bf46bb1924a76342ec3c8099f861ca69addb380a432e24af"
  },
  {
    "id": "c4995372-d5fb-5dcb-a4d8-175b9f241ecb",
    "key": "rses-10",
    "title": "Rosenberg Self-Esteem Scale · ES",
    "source": {
      "url": "https://socy.umd.edu/about-us/using-rosenberg-self-esteem-scale",
      "title": "Rosenberg Self-Esteem Scale (RSES)",
      "citation": "Rosenberg M. Society and the Adolescent Self-Image. Princeton University Press; 1965.",
      "permission": "University of Maryland Sociology Department: public domain; free reuse and adaptations with attribution.",
      "reviewedAt": "2026-12-08",
      "interpretation": "Self-report questionnaire for discussion; not a diagnosis or personalized medical guidance.",
      "translationSourceDefinitionId": "cd9f2026-0005-5bc1-8e42-7a912a620005",
      "translationSourceContentHash": "sha256:12b7cf0a24a21f2b89eec5456fa46fc277ba800ffb3e14a0d51aa9d82212be7a",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "UMD public domain and adaptation with attribution; compare published local forms before release"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "resources.rses_10.total",
          "max": 30,
          "min": 0,
          "items": [
            "rses10.01",
            "rses10.02",
            "rses10.03",
            "rses10.04",
            "rses10.05",
            "rses10.06",
            "rses10.07",
            "rses10.08",
            "rses10.09",
            "rses10.10"
          ],
          "method": "sum",
          "direction": "higher-reported-resource",
          "reverseItems": [
            "rses10.03",
            "rses10.05",
            "rses10.08",
            "rses10.09",
            "rses10.10"
          ],
          "dimensionClass": "resources",
          "sourceConstruct": "Rosenberg Self-Esteem Scale (RSES)"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "rses10.01",
        "text": "Siento que soy una persona valiosa, al menos tanto como las demás.",
        "required": true
      },
      {
        "id": "rses10.02",
        "text": "Creo que tengo varias buenas cualidades.",
        "required": true
      },
      {
        "id": "rses10.03",
        "text": "En conjunto, tiendo a pensar que soy un fracaso.",
        "required": true
      },
      {
        "id": "rses10.04",
        "text": "Soy capaz de hacer las cosas tan bien como la mayoría de las personas.",
        "required": true
      },
      {
        "id": "rses10.05",
        "text": "Siento que tengo poco de lo que enorgullecerme.",
        "required": true
      },
      {
        "id": "rses10.06",
        "text": "Tengo una actitud positiva hacia mí mismo.",
        "required": true
      },
      {
        "id": "rses10.07",
        "text": "En general, estoy satisfecho conmigo mismo.",
        "required": true
      },
      {
        "id": "rses10.08",
        "text": "Me gustaría respetarme más.",
        "required": true
      },
      {
        "id": "rses10.09",
        "text": "A veces me siento claramente inútil.",
        "required": true
      },
      {
        "id": "rses10.10",
        "text": "A veces pienso que no sirvo para nada.",
        "required": true
      }
    ],
    "timeframe": "general",
    "scoringKey": "configured",
    "answerScale": {
      "max": 3,
      "min": 0
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Totalmente en desacuerdo",
      "En desacuerdo",
      "De acuerdo",
      "Totalmente de acuerdo"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": 30,
    "contentHash": "sha256:c0bca12419e4649421ca07a3591708942a277d3b482ea007ae4725f0f042a363"
  },
  {
    "id": "eb7094e4-39c2-589e-ae20-d70f31aaa423",
    "key": "ipip-via-r-teamwork-4",
    "title": "IPIP-VIA-R — Teamwork and loyalty · ES",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "2aab919b-5283-586d-a2e5-380c8267812c",
      "translationSourceContentHash": "sha256:b850792cb8635c46151e3dd808f74412c60fb7446425a22c459ba47a52c3d44e",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.teamwork",
          "max": 5,
          "min": 1,
          "items": [
            "via.teamwork.01",
            "via.teamwork.02",
            "via.teamwork.03",
            "via.teamwork.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.teamwork.03",
            "via.teamwork.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Teamwork and loyalty"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.teamwork.01",
        "text": "Soy una persona sumamente leal.",
        "required": true
      },
      {
        "id": "via.teamwork.02",
        "text": "Apoyo a mis compañeros de equipo o de grupo.",
        "required": true
      },
      {
        "id": "via.teamwork.03",
        "text": "No se me da bien trabajar en grupo.",
        "required": true
      },
      {
        "id": "via.teamwork.04",
        "text": "Prefiero hacerlo todo por mi cuenta.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:26cb43c0b574b6b8d21bd11efffe9ba7e3735077f3722a168a2fa4288d375c4e"
  },
  {
    "id": "512e32f2-5097-5052-a65a-e7544bd65de8",
    "key": "ipip-via-r-judgment-4",
    "title": "IPIP-VIA-R — Judgment and open-mindedness · ES",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "ac939bcb-bfb1-51ba-bd84-ba22f6e45aa1",
      "translationSourceContentHash": "sha256:b17a253ce9f86ea60d57eaf24c3aafa71278536ab171ee3a4a2410291cecd638",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.judgment",
          "max": 5,
          "min": 1,
          "items": [
            "via.judgment.01",
            "via.judgment.02",
            "via.judgment.03",
            "via.judgment.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.judgment.03",
            "via.judgment.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Judgment and open-mindedness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.judgment.01",
        "text": "Sopeso los pros y los contras.",
        "required": true
      },
      {
        "id": "via.judgment.02",
        "text": "Mis amigos valoran mi buen juicio.",
        "required": true
      },
      {
        "id": "via.judgment.03",
        "text": "No suelo examinar las cosas de manera crítica.",
        "required": true
      },
      {
        "id": "via.judgment.04",
        "text": "No considero distintas posibilidades al tomar decisiones.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:e99c367f0b1b9c0fc3427a0cfbc3ae4467762da4e4c0b2fa2c874958c5981fe5"
  },
  {
    "id": "b5df1572-2765-5bb6-a404-62ef18dcc9ee",
    "key": "ipip-via-r-love-of-learning-4",
    "title": "IPIP-VIA-R — Love of learning · ES",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and Culture-Fair IPIP-VIA-R Short Scales (Bluemke, Partsch, Saucier & Lechner, 2021)",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Balanced and culture-fair IPIP-VIA-R short scales.",
      "permission": "IPIP items and scales are public domain; use permitted for commercial and non-commercial purposes.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Research-based English four-item continuous mean, two positively and two reversely keyed responses; no diagnostic threshold, treatment prescription, or individual normative percentile.",
      "translationSourceDefinitionId": "e374c379-af17-5668-a535-2b0c5b0800a7",
      "translationSourceContentHash": "sha256:8bebcb8c5cfc649029a153f8818eb70f1bab039bb7daf51ce79d673eec4f3bb9",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.love_of_learning",
          "max": 5,
          "min": 1,
          "items": [
            "via.love_of_learning.01",
            "via.love_of_learning.02",
            "via.love_of_learning.03",
            "via.love_of_learning.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "via.love_of_learning.03",
            "via.love_of_learning.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Love of learning"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "via.love_of_learning.01",
        "text": "Aprendo de verdad durante toda la vida.",
        "required": true
      },
      {
        "id": "via.love_of_learning.02",
        "text": "Me entusiasma aprender algo nuevo.",
        "required": true
      },
      {
        "id": "via.love_of_learning.03",
        "text": "No me gusta aprender cosas nuevas.",
        "required": true
      },
      {
        "id": "via.love_of_learning.04",
        "text": "No leo libros de no ficción por placer.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:fc5ea46bf9a7352a1d0ccf3fcb7bbc0da0ed0c084869a6ef1e534b1697197800"
  },
  {
    "id": "312fd8cc-b0d9-563d-a4d1-a2b2116250a5",
    "key": "ipip-neo120-a1-trust-4",
    "title": "IPIP-NEO-120 — Trust · ES",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "dafc0315-5356-4f91-b3a7-10242929e588",
      "translationSourceContentHash": "sha256:015d95f0fd7e1a7657913c6b29db98823ae954d47c61dbd5002d37e259f0c5be",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.trust",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-a1-trust-4.01",
            "ipip-neo120-a1-trust-4.02",
            "ipip-neo120-a1-trust-4.03",
            "ipip-neo120-a1-trust-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-a1-trust-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Trust"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-a1-trust-4.01",
        "text": "Confío en los demás.",
        "required": true
      },
      {
        "id": "ipip-neo120-a1-trust-4.02",
        "text": "Creo que los demás tienen buenas intenciones.",
        "required": true
      },
      {
        "id": "ipip-neo120-a1-trust-4.03",
        "text": "Confío en lo que dice la gente.",
        "required": true
      },
      {
        "id": "ipip-neo120-a1-trust-4.04",
        "text": "Desconfío de las personas.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:f9dc8fe82ed7275f21849012c752a5360bb09e18aac621388ac3021935701593"
  },
  {
    "id": "f9fb1252-df7d-5db9-af99-77204b09506e",
    "key": "ipip-neo120-c3-dutifulness-4",
    "title": "IPIP-NEO-120 — Dutifulness · ES",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "3c9c7617-f08c-4d9b-ba77-f7620826834f",
      "translationSourceContentHash": "sha256:1b0e49db6307ec09da7972fadafe079296a46e012949ea70d3ba2a64baf683ce",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.dutifulness",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-c3-dutifulness-4.01",
            "ipip-neo120-c3-dutifulness-4.02",
            "ipip-neo120-c3-dutifulness-4.03",
            "ipip-neo120-c3-dutifulness-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c3-dutifulness-4.03",
            "ipip-neo120-c3-dutifulness-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Dutifulness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-c3-dutifulness-4.01",
        "text": "Cumplo mis promesas.",
        "required": true
      },
      {
        "id": "ipip-neo120-c3-dutifulness-4.02",
        "text": "Digo la verdad.",
        "required": true
      },
      {
        "id": "ipip-neo120-c3-dutifulness-4.03",
        "text": "Incumplo las reglas.",
        "required": true
      },
      {
        "id": "ipip-neo120-c3-dutifulness-4.04",
        "text": "Rompo mis promesas.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:b99762c28169f6db41feed75fab5d37167a74746d380a2e94b73e260aeddde5c"
  },
  {
    "id": "5d3cccd2-414e-505d-a6bf-492b269c7428",
    "key": "ipip-neo120-c4-achievement-striving-4",
    "title": "IPIP-NEO-120 — Achievement striving · ES",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "d9cc6c57-7d74-4bd2-a6b0-fdf60bcb8854",
      "translationSourceContentHash": "sha256:ab068520ca055925759af636cd40039cafed6004b2891cf67a18cb9f3ae92a08",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.achievement_striving",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-c4-achievement-striving-4.01",
            "ipip-neo120-c4-achievement-striving-4.02",
            "ipip-neo120-c4-achievement-striving-4.03",
            "ipip-neo120-c4-achievement-striving-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c4-achievement-striving-4.03",
            "ipip-neo120-c4-achievement-striving-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Achievement striving"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-c4-achievement-striving-4.01",
        "text": "Hago más de lo que se espera de mí.",
        "required": true
      },
      {
        "id": "ipip-neo120-c4-achievement-striving-4.02",
        "text": "Trabajo duro.",
        "required": true
      },
      {
        "id": "ipip-neo120-c4-achievement-striving-4.03",
        "text": "Dedico poco tiempo y esfuerzo a mi trabajo.",
        "required": true
      },
      {
        "id": "ipip-neo120-c4-achievement-striving-4.04",
        "text": "Trabajo solo lo suficiente para salir del paso.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:b91e9432007649a61b92699bec28b26be40ff5e2fc3d098f53b283010d5ec8f4"
  },
  {
    "id": "201cfb42-86d6-581d-a32e-a8682809b8fb",
    "key": "ipip-neo120-c5-self-discipline-4",
    "title": "IPIP-NEO-120 — Self-discipline · ES",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "fb005b63-652d-4ac2-bf42-a83315431eb2",
      "translationSourceContentHash": "sha256:66dc3e501b6ef9a8024a3e8c36418b3bcb62b7223221e2c0d0140643b937f8bc",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.self_discipline",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-c5-self-discipline-4.01",
            "ipip-neo120-c5-self-discipline-4.02",
            "ipip-neo120-c5-self-discipline-4.03",
            "ipip-neo120-c5-self-discipline-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c5-self-discipline-4.03",
            "ipip-neo120-c5-self-discipline-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Self-discipline"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-c5-self-discipline-4.01",
        "text": "Siempre estoy preparado.",
        "required": true
      },
      {
        "id": "ipip-neo120-c5-self-discipline-4.02",
        "text": "Llevo a cabo mis planes.",
        "required": true
      },
      {
        "id": "ipip-neo120-c5-self-discipline-4.03",
        "text": "Pierdo el tiempo.",
        "required": true
      },
      {
        "id": "ipip-neo120-c5-self-discipline-4.04",
        "text": "Me cuesta empezar las tareas.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:dfdd6ba8c4deec194e4c833ffc3b0de04a62d880e9814d3493462bb998a86f1c"
  },
  {
    "id": "a20695fd-bbca-5af2-a896-e6186ddc3223",
    "key": "ipip-neo120-c6-cautiousness-4",
    "title": "IPIP-NEO-120 — Cautiousness · ES",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "529b9a96-f759-4e7c-8b2f-8a3b9c9323d0",
      "translationSourceContentHash": "sha256:b92897c2cde20a06bc0d2866ff957c8d1b0d2f5570094a7d6c6eb32c2c611f06",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.cautiousness",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-c6-cautiousness-4.01",
            "ipip-neo120-c6-cautiousness-4.02",
            "ipip-neo120-c6-cautiousness-4.03",
            "ipip-neo120-c6-cautiousness-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-c6-cautiousness-4.01",
            "ipip-neo120-c6-cautiousness-4.02",
            "ipip-neo120-c6-cautiousness-4.03",
            "ipip-neo120-c6-cautiousness-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Cautiousness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-c6-cautiousness-4.01",
        "text": "Me lanzo a las cosas sin pensar.",
        "required": true
      },
      {
        "id": "ipip-neo120-c6-cautiousness-4.02",
        "text": "Tomo decisiones precipitadas.",
        "required": true
      },
      {
        "id": "ipip-neo120-c6-cautiousness-4.03",
        "text": "Me apresuro a hacer las cosas.",
        "required": true
      },
      {
        "id": "ipip-neo120-c6-cautiousness-4.04",
        "text": "Actúo sin pensar.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:9c3ddce67566358438da2f61937fc95a8f43757f1c6fed90141d86ec0b332524"
  },
  {
    "id": "3143d7e7-d6aa-58c4-a312-68f3ac7fcee4",
    "key": "ipip-neo120-e3-assertiveness-4",
    "title": "IPIP-NEO-120 — Assertiveness · ES",
    "source": {
      "url": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "title": "Johnson (2014) four-item IPIP-NEO-120 facet keys",
      "citation": "Johnson, J. A. (2014). Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory. Journal of Research in Personality, 51, 78–89.",
      "permission": "IPIP items and scales are public domain, including commercial use.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/30FacetNEO-PI-RItems.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four original English facet items from the IPIP-NEO-120; descriptive raw sum 4–20. Separate administration is not independently validated. No clinical cutoff, population norm, or diagnostic conclusion.",
      "translationSourceDefinitionId": "8c947960-add8-48c8-bc52-6fb11bd65875",
      "translationSourceContentHash": "sha256:777caa38c85752e262ca368b11a1991a312658dad938b28ba8b64b61e8ba6b74",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.ipipneo120.assertiveness",
          "max": 20,
          "min": 4,
          "items": [
            "ipip-neo120-e3-assertiveness-4.01",
            "ipip-neo120-e3-assertiveness-4.02",
            "ipip-neo120-e3-assertiveness-4.03",
            "ipip-neo120-e3-assertiveness-4.04"
          ],
          "method": "sum",
          "direction": "non-normative",
          "reverseItems": [
            "ipip-neo120-e3-assertiveness-4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Assertiveness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "ipip-neo120-e3-assertiveness-4.01",
        "text": "Tomo la iniciativa.",
        "required": true
      },
      {
        "id": "ipip-neo120-e3-assertiveness-4.02",
        "text": "Intento dirigir a los demás.",
        "required": true
      },
      {
        "id": "ipip-neo120-e3-assertiveness-4.03",
        "text": "Tomo el control de las situaciones.",
        "required": true
      },
      {
        "id": "ipip-neo120-e3-assertiveness-4.04",
        "text": "Espero a que otros marquen el camino.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:4860c46cc2164516bdde09e45ce372c535f9edcff39c269def5723a4449a0fda"
  },
  {
    "id": "c7caa3bb-8c26-57e0-ac22-635135dff493",
    "key": "ipip-aspect-orderliness-10",
    "title": "IPIP Big Five Aspect — Orderliness · ES",
    "source": {
      "url": "https://ipip.ori.org/BFASKeys.htm",
      "title": "IPIP item sets of the Big Five Aspects Scales (BFAS)",
      "citation": "DeYoung, C. G., Quilty, L. C., & Peterson, J. B. (2007). Between facets and domains: 10 aspects of the Big Five. Journal of Personality and Social Psychology, 93, 880–896.",
      "permission": "Public-domain IPIP items; only aspect sets containing no items explicitly flagged as outside-IPIP-origin on the BFAS source page.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/BFASKeys.htm",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "One original-English 10-item aspect scored descriptively (mean 1–5). No clinical cutoff or diagnosis.",
      "translationSourceDefinitionId": "918240af-eb81-514b-ad1f-a7d9d6f60bff",
      "translationSourceContentHash": "sha256:93f411874648fb1734db5bf18b0721a8341067635284f22c34f9c160a7b18e55",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.bfas.orderliness",
          "max": 5,
          "min": 1,
          "items": [
            "bfas.ipip_aspect_orderliness_10.01",
            "bfas.ipip_aspect_orderliness_10.02",
            "bfas.ipip_aspect_orderliness_10.03",
            "bfas.ipip_aspect_orderliness_10.04",
            "bfas.ipip_aspect_orderliness_10.05",
            "bfas.ipip_aspect_orderliness_10.06",
            "bfas.ipip_aspect_orderliness_10.07",
            "bfas.ipip_aspect_orderliness_10.08",
            "bfas.ipip_aspect_orderliness_10.09",
            "bfas.ipip_aspect_orderliness_10.10"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "bfas.ipip_aspect_orderliness_10.07",
            "bfas.ipip_aspect_orderliness_10.08",
            "bfas.ipip_aspect_orderliness_10.09",
            "bfas.ipip_aspect_orderliness_10.10"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Orderliness"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "bfas.ipip_aspect_orderliness_10.01",
        "text": "Me gusta el orden.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.02",
        "text": "Mantengo las cosas ordenadas.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.03",
        "text": "Sigo un horario.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.04",
        "text": "Quiero que todo esté exactamente como debe estar.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.05",
        "text": "Vigilo que se respeten las reglas.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.06",
        "text": "Quiero que se atienda hasta el último detalle.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.07",
        "text": "Dejo mis pertenencias por cualquier sitio.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.08",
        "text": "No me molestan las personas desordenadas.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.09",
        "text": "No me molesta el desorden.",
        "required": true
      },
      {
        "id": "bfas.ipip_aspect_orderliness_10.10",
        "text": "No me gusta la rutina.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": null,
    "contentHash": "sha256:4014c4f11b8d75b14b1c1be76e15c1545e9b2980d4c189d9bc5ac0036d74eb19"
  },
  {
    "id": "5a7c92bf-c141-52a9-a4bf-9f453f7c6a73",
    "key": "ipip-via-r-curiosity-4",
    "title": "IPIP-VIA-R — Curiosity · ES",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "a73591ea-aa21-5dbd-a524-ed04ecbe688f",
      "translationSourceContentHash": "sha256:164ea9630780cbf614116351683339437b5c28cd7076117b0c7478eca37a1b13",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.curiosity",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_curiosity_4.01",
            "viar.ipip_via_r_curiosity_4.02",
            "viar.ipip_via_r_curiosity_4.03",
            "viar.ipip_via_r_curiosity_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_curiosity_4.03",
            "viar.ipip_via_r_curiosity_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Curiosity"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_curiosity_4.01",
        "text": "Me entusiasman muchas actividades diferentes.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_curiosity_4.02",
        "text": "Puedo encontrar algo interesante en cualquier situación.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_curiosity_4.03",
        "text": "No siento tanta curiosidad por el mundo.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_curiosity_4.04",
        "text": "Tengo pocos intereses.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:7b1f9002512027974466021b50f8c78f3865c9db9cd6d6c587a55b9f2df678c2"
  },
  {
    "id": "12a7d13b-8db8-55bb-a5cc-6bf953142f28",
    "key": "ipip-via-r-perseverance-4",
    "title": "IPIP-VIA-R — Perseverance · ES",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "39bc7056-3b0e-5377-aac8-34f30bb26676",
      "translationSourceContentHash": "sha256:7fdef804146664b189154653d856946b7d275b192b4b5832442418c2a41fda9d",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.perseverance",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_perseverance_4.01",
            "viar.ipip_via_r_perseverance_4.02",
            "viar.ipip_via_r_perseverance_4.03",
            "viar.ipip_via_r_perseverance_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_perseverance_4.03",
            "viar.ipip_via_r_perseverance_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Perseverance"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_perseverance_4.01",
        "text": "No abandono una tarea antes de terminarla.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_perseverance_4.02",
        "text": "Termino las cosas a pesar de los obstáculos.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_perseverance_4.03",
        "text": "No termino lo que empiezo.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_perseverance_4.04",
        "text": "Me rindo con facilidad.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:08e4e82f01b7fe5c7cce2b854a159dc20cfd1ca9b40c2680d1765b6ee964cde3"
  },
  {
    "id": "0e127b7d-793c-5bde-a875-86cbfe896ed5",
    "key": "ipip-via-r-creativity-4",
    "title": "IPIP-VIA-R — Originality / creativity · ES",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "1833e942-2887-54cf-a1db-270e6c566b05",
      "translationSourceContentHash": "sha256:0abdbd7e8b1432dea5ad37eea960d71251284dcd59a0f25a702de0ec80687fef",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.creativity",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_creativity_4.01",
            "viar.ipip_via_r_creativity_4.02",
            "viar.ipip_via_r_creativity_4.03",
            "viar.ipip_via_r_creativity_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_creativity_4.03",
            "viar.ipip_via_r_creativity_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Originality / creativity"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_creativity_4.01",
        "text": "Se me ocurren nuevas formas de hacer las cosas.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_creativity_4.02",
        "text": "Pienso de forma original.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_creativity_4.03",
        "text": "No se considera que tenga ideas nuevas y diferentes.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_creativity_4.04",
        "text": "No tengo un deseo especial de hacer algo original.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:53a51c6c9d3373a97c7bf1b4ed0fff8257f3859ce292563b9c86cf53d560d869"
  },
  {
    "id": "e9a5e9bd-959a-5370-aa41-ddfeac1595d7",
    "key": "ipip-via-r-zest-4",
    "title": "IPIP-VIA-R — Vitality / zest · ES",
    "source": {
      "url": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "title": "Balanced and culture-fair 4-item IPIP-VIA-R research short scales",
      "citation": "Bluemke, M., Partsch, M. V., Saucier, G., & Lechner, C. M. (2021). Human character in the IPIP: Towards shorter, more content-valid, and cross-culturally comparable IPIP-VIA character strengths scales. PsyArXiv. doi:10.31234/osf.io/k79qf",
      "permission": "Public-domain IPIP items and scoring keys; original-English 2021 short-scale version only.",
      "reviewedAt": "2026-12-08",
      "scoringUrl": "https://ipip.ori.org/IPIP-VIA-R_Key.html",
      "permissionUrl": "https://ipip.ori.org/newPermission.htm",
      "interpretation": "Four-item original-English short scale, descriptive mean 1–5; lower precision, no diagnosis and no normative/clinical bands.",
      "translationSourceDefinitionId": "c7da129b-23b9-5b9d-a92b-b8b13e6cf482",
      "translationSourceContentHash": "sha256:1e54753d89c37efd782cc28eb2b70862c83417daf08d1af419a07a1f007f32ee",
      "translationStatus": "hh-forward-translation-unvalidated",
      "languageNote": "Traducción de Holistic House; esta versión no cuenta con validación psicométrica independiente.",
      "translationBasis": "Public-domain IPIP; preserve exact source order and scoring"
    },
    "scoring": {
      "dimensions": [
        {
          "key": "trait.via.zest",
          "max": 5,
          "min": 1,
          "items": [
            "viar.ipip_via_r_zest_4.01",
            "viar.ipip_via_r_zest_4.02",
            "viar.ipip_via_r_zest_4.03",
            "viar.ipip_via_r_zest_4.04"
          ],
          "method": "mean",
          "direction": "non-normative",
          "reverseItems": [
            "viar.ipip_via_r_zest_4.03",
            "viar.ipip_via_r_zest_4.04"
          ],
          "dimensionClass": "trait",
          "sourceConstruct": "Vitality / zest"
        }
      ]
    },
    "version": "v1",
    "questions": [
      {
        "id": "viar.ipip_via_r_zest_4.01",
        "text": "Me despierto con entusiasmo por las posibilidades del día.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_zest_4.02",
        "text": "Espero con ilusión cada nuevo día.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_zest_4.03",
        "text": "Me describen como una persona malhumorada.",
        "required": true
      },
      {
        "id": "viar.ipip_via_r_zest_4.04",
        "text": "No tengo mucha energía.",
        "required": true
      }
    ],
    "timeframe": "general-self-description",
    "scoringKey": "configured",
    "answerScale": {
      "max": 5,
      "min": 1
    },
    "resultVersion": "v1",
    "scoringVersion": "v1",
    "optionalContext": [],
    "responseAnchors": [
      "Muy inexacto",
      "Moderadamente inexacto",
      "Ni exacto ni inexacto",
      "Moderadamente exacto",
      "Muy exacto"
    ],
    "instrumentLocale": "es",
    "translationVersion": "hh-es-v1-unvalidated",
    "suggestedRepeatDays": 60,
    "contentHash": "sha256:2a09a975fde032ced382077ddb7d1d6abafa4100d09e2d0a2afc38026a309347"
  }
])
