import {BRS_NATIVE_PINS} from './brs-native-v1.mjs'
// Only these exact localized versions can enter the authenticated V14 course.
import {CFPB_FINANCIAL_WELLBEING_RU} from './cfpb-financial-wellbeing-ru-v1.mjs'
import {CBI_WORK_CLIENT_RU_DEFINITIONS} from './cbi-work-client-ru-v1.mjs'
import {SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS} from './self-discovery-ru-completion-v1.mjs'
const supplementalRuPins=Object.fromEntries([
  ...SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS,
  CFPB_FINANCIAL_WELLBEING_RU,
  ...CBI_WORK_CLIENT_RU_DEFINITIONS,
].map(definition=>[definition.key,Object.freeze({
  id: definition.id,
  locale: definition.instrumentLocale,
  version: definition.version,
  translationVersion: definition.translationVersion,
  scoringVersion: definition.scoringVersion,
  contentHash: definition.contentHash,
  questionCount: definition.questions.length,
})]))
export const V14_LOCALIZED_RU_PINS=Object.freeze({
  ...(BRS_NATIVE_PINS.ru?{brs:BRS_NATIVE_PINS.ru}:{}),
  ...supplementalRuPins,
  "ipip-attending-to-emotions-10": {
    "id": "6b7d9034-3af3-5422-aae0-cfc7a8b47944",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:12b6d2b60e762233571018678693a61b644ca9328f488f932a224e9928559e51",
    "questionCount": 10
  },
  "ipip-empathic-concern-10": {
    "id": "263a9420-6125-58bd-ad30-6d06c9ab23e4",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:9b7bc3c7dcba0ad975c3ba0c050b04cd653593e628a00f8071000ed12acbb2ff",
    "questionCount": 10
  },
  "ipip-responsive-distress-10": {
    "id": "74f6931b-3902-5d9d-a993-4be2c3d6be87",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:785595f17c54e0aba3dc7d7d70f5428e88934bc99861d1078d2aae83dc14065a",
    "questionCount": 10
  },
  "ipip-ipc-32": {
    "id": "ca341a6d-21b7-583e-afcc-d40c9ed954ba",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:e8ba2480a0d2dd84b331d171022122f173fe3bd282000fe9fbb9065390b2411e",
    "questionCount": 32
  },
  "mini-ipip-20": {
    "id": "38f0768b-075f-5c80-a0a3-a55d46fd6200",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:74a4ece80f7d209a9510e8b2a0ae70ceb09f9763c7f1f00b38c8aa51e9a80e5c",
    "questionCount": 20
  },
  "ipip-locus-of-control-internality-10": {
    "id": "386cf491-f3a9-5a6d-aaa3-46b2becc5cca",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:cf134b9efc14f96cd8f2cf9d48ff4efd3c09eedbc6ad83293167b5f69979cc70",
    "questionCount": 10
  },
  "ipip-aspect-industriousness-10": {
    "id": "ff188d3b-8998-5788-a1d0-32856f5b1a25",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:f8fa824e783e1c2a47bc5d24f32d53255f44575bed13ac3655fba7fa38fb23a2",
    "questionCount": 10
  },
  "ipip-optimism-10": {
    "id": "d2fb5cb9-3ea6-5a17-aa62-1f053f6f0768",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:bb2cef909e5ca78a5cb40b8c63831f6d51c47ba4ac958947b35bb16973b2cd01",
    "questionCount": 10
  },
  "rses-10": {
    "id": "0e0dcb60-c959-5e7b-a970-f2258503fd9c",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:d41ab7050c5df999fa90a205aeca4da275912b8993dcc0b757de557b9674f816",
    "questionCount": 10
  },
  "ipip-via-r-teamwork-4": {
    "id": "2a75a125-7102-58db-ade1-cd3b3c20ccdc",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:2b4691f1028b64ff98ecc2a62e1f151e808e82ece55ec9995f3abf1fe10c5d16",
    "questionCount": 4
  },
  "ipip-via-r-judgment-4": {
    "id": "edf55e35-ea6d-5d46-a63e-72d1eddb8c14",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:34ee8522b09e302fdd387bbd2e92bcc3cb3ce316a9bb937841a8d8f756b615b5",
    "questionCount": 4
  },
  "ipip-via-r-love-of-learning-4": {
    "id": "9493d11c-9514-50a8-a7f9-f5f065c788ba",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:410e76ea6df22e97c34ecb3bb1ea03ec8bc568d94b15f3aea8d7c220e650a993",
    "questionCount": 4
  },
  "ipip-neo120-a1-trust-4": {
    "id": "2c438806-46cc-5ea3-abab-1c6ba6346338",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:a0281265e6dce063d1e6d602433f78c450f6f694ed9d156b9d3d6b8574dd9637",
    "questionCount": 4
  },
  "ipip-neo120-c3-dutifulness-4": {
    "id": "99cbed8e-bafe-5dcc-a4b3-1e96265c2592",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:fed0adb06db6d5e2546038a4b4479f36e0610d09d414f919b08559375b322bf3",
    "questionCount": 4
  },
  "ipip-neo120-c4-achievement-striving-4": {
    "id": "59b971e3-a7ba-5e93-a7a8-bdc7b6a226af",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:3722cbbe141b951f18be975bbaf54a95818ea1ddde001dc12fefd78d4422ba8a",
    "questionCount": 4
  },
  "ipip-neo120-c5-self-discipline-4": {
    "id": "b843ed57-f053-50f8-a345-9be9486a502e",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:83162bcd9a3d27b393005720a426169a83d76bd7cafbf8536629d92b49f9c014",
    "questionCount": 4
  },
  "ipip-neo120-c6-cautiousness-4": {
    "id": "c4be6b82-a3be-5c3a-aedf-52a55fde50ce",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:feded673eda8a074e11f69ec117d6520a1abe09cb762626fd2928d9625f6bb4c",
    "questionCount": 4
  },
  "ipip-neo120-e3-assertiveness-4": {
    "id": "188950f7-370c-5013-a693-587033c0a4b4",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:17032896446f059d3120f98a4c1ed68253feba1be3c9c15c91b99dc98f2b9f34",
    "questionCount": 4
  },
  "ipip-aspect-orderliness-10": {
    "id": "3578e5b0-bb86-5932-aaa8-7a8dc5c8b0db",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:a2e6037e3b2a5efb0c4b4ee877628b6949081abf7da264c21744a6fdfca6ce6c",
    "questionCount": 10
  },
  "ipip-via-r-curiosity-4": {
    "id": "62047ab8-2621-5e40-aa07-58a94263213a",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:243c5450ea27c9e05e9d4c8a121f10a6a291fcc2774ebb3b2b058aa57a038aac",
    "questionCount": 4
  },
  "ipip-via-r-perseverance-4": {
    "id": "e93732ba-dbeb-50cb-a1f6-f02cd0979ff9",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:b260f8ab4fc3d974e81b063b58e28258d7039fc0f6d110598387bb57c0a1db93",
    "questionCount": 4
  },
  "ipip-via-r-creativity-4": {
    "id": "8f4e8a19-0491-50d8-acf0-0b192083c087",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:cced5e3edd2087ed6e878e937855cccc0f006bdb92a3dde50023a6d5839f580f",
    "questionCount": 4
  },
  "ipip-via-r-zest-4": {
    "id": "2c39cd4a-9259-5f40-ad8f-64557f15ffbf",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:a392073e57832a285463c1274d1b121f64caeaf95d56956efb53d04fe9c5d5cb",
    "questionCount": 4
  },
  "phq-9": {
    "id": "1fc59a4c-e6b2-5e19-a5e5-9768b696c97c",
    "locale": "ru",
    "version": "v1",
    "translationVersion": "hh-ru-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:ac0ac1d4f8ff64898828002e84a77fe13788902783bb0ed0a07f84b0e784e227",
    "questionCount": 9
  }
})
export const V14_LOCALIZED_RU_IDS=Object.freeze(Object.values(V14_LOCALIZED_RU_PINS).map(p=>p.id))

export const V14_LOCALIZED_ES_PINS=Object.freeze({
  ...(BRS_NATIVE_PINS.es?{brs:BRS_NATIVE_PINS.es}:{}),
  "ipip-attending-to-emotions-10": {
    "id": "911369e5-8f23-52a4-a068-9717281aa776",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:26158d787e25a4aaa58960fc6407b7b3976ceebb2c2fec0864b55bfd65f0fedc",
    "questionCount": 10
  },
  "ipip-empathic-concern-10": {
    "id": "d7f0bba4-e063-516e-aa26-737fe94bc3eb",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:008b78039cd8af1a87cf6b4e01607c5824e9a16eed3f0dcd49380bcd51c8fb15",
    "questionCount": 10
  },
  "ipip-responsive-distress-10": {
    "id": "0f863817-f2b4-51f1-ad55-a21a6305ba38",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:1ad05d1b390a12382da8f08f41b55bd627b7b2b98457f0ab3d13c877586c2cda",
    "questionCount": 10
  },
  "ipip-ipc-32": {
    "id": "48a1cba9-1aff-56c3-ad8e-c74accf4a118",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:013c39f78f43366c77e078a2a0e65746d29b87d7a36111dffd4fee8e67135c73",
    "questionCount": 32
  },
  "mini-ipip-20": {
    "id": "12dd6b41-9c6f-551e-a0b0-63263d0405e8",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:63bf24512c82ee726087b367c566dc46acc9382a4f05b20be51c9572b42fbad7",
    "questionCount": 20
  },
  "ipip-locus-of-control-internality-10": {
    "id": "5b32e0b4-ba03-5ab7-ae33-42ff3fc1230f",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:521e19b5bb03c049407f669d1bd9ed281ee95bf85b61a345e9850173160360c0",
    "questionCount": 10
  },
  "ipip-aspect-industriousness-10": {
    "id": "37462e76-e724-54fa-a573-2a9dc5f317ff",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:32670df1b2fecacbbb3ee44a6b50912f31587b8cf0fc5802ccfd68327c6b8192",
    "questionCount": 10
  },
  "ipip-optimism-10": {
    "id": "76741d07-6d97-5d9c-a1eb-8ceaf7a6fbe8",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:24d1473b193c4158bf46bb1924a76342ec3c8099f861ca69addb380a432e24af",
    "questionCount": 10
  },
  "rses-10": {
    "id": "c4995372-d5fb-5dcb-a4d8-175b9f241ecb",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:c0bca12419e4649421ca07a3591708942a277d3b482ea007ae4725f0f042a363",
    "questionCount": 10
  },
  "ipip-via-r-teamwork-4": {
    "id": "eb7094e4-39c2-589e-ae20-d70f31aaa423",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:26cb43c0b574b6b8d21bd11efffe9ba7e3735077f3722a168a2fa4288d375c4e",
    "questionCount": 4
  },
  "ipip-via-r-judgment-4": {
    "id": "512e32f2-5097-5052-a65a-e7544bd65de8",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:e99c367f0b1b9c0fc3427a0cfbc3ae4467762da4e4c0b2fa2c874958c5981fe5",
    "questionCount": 4
  },
  "ipip-via-r-love-of-learning-4": {
    "id": "b5df1572-2765-5bb6-a404-62ef18dcc9ee",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:fc5ea46bf9a7352a1d0ccf3fcb7bbc0da0ed0c084869a6ef1e534b1697197800",
    "questionCount": 4
  },
  "ipip-neo120-a1-trust-4": {
    "id": "312fd8cc-b0d9-563d-a4d1-a2b2116250a5",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:f9dc8fe82ed7275f21849012c752a5360bb09e18aac621388ac3021935701593",
    "questionCount": 4
  },
  "ipip-neo120-c3-dutifulness-4": {
    "id": "f9fb1252-df7d-5db9-af99-77204b09506e",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:b99762c28169f6db41feed75fab5d37167a74746d380a2e94b73e260aeddde5c",
    "questionCount": 4
  },
  "ipip-neo120-c4-achievement-striving-4": {
    "id": "5d3cccd2-414e-505d-a6bf-492b269c7428",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:b91e9432007649a61b92699bec28b26be40ff5e2fc3d098f53b283010d5ec8f4",
    "questionCount": 4
  },
  "ipip-neo120-c5-self-discipline-4": {
    "id": "201cfb42-86d6-581d-a32e-a8682809b8fb",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:dfdd6ba8c4deec194e4c833ffc3b0de04a62d880e9814d3493462bb998a86f1c",
    "questionCount": 4
  },
  "ipip-neo120-c6-cautiousness-4": {
    "id": "a20695fd-bbca-5af2-a896-e6186ddc3223",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:9c3ddce67566358438da2f61937fc95a8f43757f1c6fed90141d86ec0b332524",
    "questionCount": 4
  },
  "ipip-neo120-e3-assertiveness-4": {
    "id": "3143d7e7-d6aa-58c4-a312-68f3ac7fcee4",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:4860c46cc2164516bdde09e45ce372c535f9edcff39c269def5723a4449a0fda",
    "questionCount": 4
  },
  "ipip-aspect-orderliness-10": {
    "id": "c7caa3bb-8c26-57e0-ac22-635135dff493",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:4014c4f11b8d75b14b1c1be76e15c1545e9b2980d4c189d9bc5ac0036d74eb19",
    "questionCount": 10
  },
  "ipip-via-r-curiosity-4": {
    "id": "5a7c92bf-c141-52a9-a4bf-9f453f7c6a73",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:7b1f9002512027974466021b50f8c78f3865c9db9cd6d6c587a55b9f2df678c2",
    "questionCount": 4
  },
  "ipip-via-r-perseverance-4": {
    "id": "12a7d13b-8db8-55bb-a5cc-6bf953142f28",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:08e4e82f01b7fe5c7cce2b854a159dc20cfd1ca9b40c2680d1765b6ee964cde3",
    "questionCount": 4
  },
  "ipip-via-r-creativity-4": {
    "id": "0e127b7d-793c-5bde-a875-86cbfe896ed5",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:53a51c6c9d3373a97c7bf1b4ed0fff8257f3859ce292563b9c86cf53d560d869",
    "questionCount": 4
  },
  "ipip-via-r-zest-4": {
    "id": "e9a5e9bd-959a-5370-aa41-ddfeac1595d7",
    "locale": "es",
    "version": "v1",
    "translationVersion": "hh-es-v1-unvalidated",
    "scoringVersion": "v1",
    "contentHash": "sha256:2a09a975fde032ced382077ddb7d1d6abafa4100d09e2d0a2afc38026a309347",
    "questionCount": 4
  }
})
export const V14_LOCALIZED_ES_IDS=Object.freeze(Object.values(V14_LOCALIZED_ES_PINS).map(p=>p.id))
export const V14_LOCALIZED_PINS=Object.freeze({ru:V14_LOCALIZED_RU_PINS,es:V14_LOCALIZED_ES_PINS})
export const V14_LOCALIZED_IDS=Object.freeze([...V14_LOCALIZED_RU_IDS,...V14_LOCALIZED_ES_IDS])
export const v14LocalePins=key=>[V14_LOCALIZED_RU_PINS[key],V14_LOCALIZED_ES_PINS[key]].filter(Boolean)
