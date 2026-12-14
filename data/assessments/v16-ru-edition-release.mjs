// Immutable Russian edition inventory. Presence is not admission or permission to publish.
import {deepFreeze} from '../../lib/assessments/contracts.js'
export const V16_RU_EDITION_RELEASE="hh-self-discovery-v16-ru-20261209-r1"
export const V16_RU_EDITIONS=deepFreeze([
  {
    "key": "gad-7",
    "title": "Шкала тревожных симптомов GAD-7",
    "pin": {
      "id": "0ebde4b1-0309-5470-be00-3c79a9fb85e1",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-original-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:428caeaa35b9fd1f3a6c4495ee1e8596fe1fce6ce30cb7b65bc33a03f5680233",
      "questionCount": 7
    },
    "sourcePin": {
      "id": "b60ae0a9-7cf6-44d8-9e18-3e8d9cbcdd29",
      "locale": "en",
      "version": "v1",
      "translationVersion": "official-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:e94b48a147790054e4b114402e855e56e732238a67a18b2f74945d80244f6db1",
      "questionCount": 7
    },
    "sourceCanonicalHash": "sha256:e94b48a147790054e4b114402e855e56e732238a67a18b2f74945d80244f6db1",
    "definitionCanonicalHash": "sha256:428caeaa35b9fd1f3a6c4495ee1e8596fe1fce6ce30cb7b65bc33a03f5680233",
    "stage": "registered",
    "review": "existing-publication"
  },
  {
    "key": "erq",
    "title": "Регуляция эмоций (ERQ)",
    "pin": {
      "id": "c27075a1-7746-8b10-9c70-9a027ad34960",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:48841ee318db5f4f1eed6cbe787da06706d68518c73a88454bee3ae0537617e0",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "b3cb9fb1-0626-52c6-a678-fc71b1ae34b3",
      "locale": "en",
      "version": "v1",
      "translationVersion": "official-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:86b3c6a2fc11462c66620b6835de10fc8beac4f568d756c7783b0fcdb6609181",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:86b3c6a2fc11462c66620b6835de10fc8beac4f568d756c7783b0fcdb6609181",
    "definitionCanonicalHash": "sha256:48841ee318db5f4f1eed6cbe787da06706d68518c73a88454bee3ae0537617e0",
    "stage": "source-review-hold",
    "review": "commercial-digital-use-and-translation-rights-pending",
    "releaseEvidence": {
      "source": "https://spl.stanford.edu/resources",
      "evidence": "Stanford laboratory permits academic research use with appropriate citation. Commercial digital redistribution and translation scope not established. Published RU adaptation is separate; do not relabel the HH draft as validated.",
      "reviewedOn": "2026-12-10",
      "independentValidation": false
    }
  },
  {
    "key": "ipip-attending-to-emotions-10",
    "title": "Внимание к эмоциям",
    "pin": {
      "id": "6b7d9034-3af3-5422-aae0-cfc7a8b47944",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:12b6d2b60e762233571018678693a61b644ca9328f488f932a224e9928559e51",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "16f2f3e7-2462-5e62-b94b-ff452b51819a",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:5a5a80f4a3f0ad4ec20e52a4ca9e8745f5e646dd08e181d44aff9caef260334a",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:5a5a80f4a3f0ad4ec20e52a4ca9e8745f5e646dd08e181d44aff9caef260334a",
    "definitionCanonicalHash": "sha256:12b6d2b60e762233571018678693a61b644ca9328f488f932a224e9928559e51",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "cbi-personal",
    "title": "Личное выгорание (CBI)",
    "pin": {
      "id": "bae35038-a0ad-874b-8c5a-137beeda1829",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:1b3ffdbd8ea69abb99b783b77fd9280c268b7ad26fea79c9626f06e7ae76e626",
      "questionCount": 6
    },
    "sourcePin": {
      "id": "1dc07474-20bf-55ac-a3f4-5259a798e915",
      "locale": "en",
      "version": "v1",
      "translationVersion": "official-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:5df7220051a06a926e17cd9544522e91fb7f10ba945afaad18d68bc8e6abd427",
      "questionCount": 6
    },
    "sourceCanonicalHash": "sha256:5df7220051a06a926e17cd9544522e91fb7f10ba945afaad18d68bc8e6abd427",
    "definitionCanonicalHash": "sha256:1b3ffdbd8ea69abb99b783b77fd9280c268b7ad26fea79c9626f06e7ae76e626",
    "stage": "review-candidate",
    "review": "translation-rights-and-source-review",
    "releaseEvidence": {
      "source": "https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi",
      "evidence": "NFA permits free commercial and noncommercial use with attribution. Own HH forward translation, not a transcription of a third-party adaptation.",
      "reviewedOn": "2026-12-09",
      "independentValidation": false
    }
  },
  {
    "key": "cdc-healthy-days-symptoms",
    "title": "Дни с симптомами (CDC Healthy Days)",
    "pin": {
      "id": "73cfcc3d-3c94-8ef6-a2b3-63c99ae470f8",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:f4539c7b3e16867b082363c2bf04e701c61c21298cd33a6d78865848495d0cfa",
      "questionCount": 5
    },
    "sourcePin": {
      "id": "96b0c77e-6431-5bac-a999-0e5ec4fa2250",
      "locale": "en",
      "version": "v1",
      "translationVersion": "official-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:75a7f10c0322d8092b4ed88d68d71c7c5da711b6cd53dcd4ef724eca2c003e70",
      "questionCount": 5
    },
    "sourceCanonicalHash": "sha256:75a7f10c0322d8092b4ed88d68d71c7c5da711b6cd53dcd4ef724eca2c003e70",
    "definitionCanonicalHash": "sha256:f4539c7b3e16867b082363c2bf04e701c61c21298cd33a6d78865848495d0cfa",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "brcs",
    "title": "Устойчивое совладание (BRCS)",
    "pin": {
      "id": "d1ca04ed-56f1-8ad1-aa0a-9bf23d481c47",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:cc700bd27a4eba370e5ac9925bd3469b87fe929577be84849d20f48658c7b462",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "f6a8cc1b-7f05-5034-985c-139e4b91fb64",
      "locale": "en",
      "version": "v1",
      "translationVersion": "official-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:36909454f6d0151efeb26e7e253194548dc1683e2db579f68ba1b186a7739a44",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:36909454f6d0151efeb26e7e253194548dc1683e2db579f68ba1b186a7739a44",
    "definitionCanonicalHash": "sha256:cc700bd27a4eba370e5ac9925bd3469b87fe929577be84849d20f48658c7b462",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "phq-9",
    "title": "PHQ-9 · Депрессивные симптомы",
    "pin": {
      "id": "1fc59a4c-e6b2-5e19-a5e5-9768b696c97c",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:ac0ac1d4f8ff64898828002e84a77fe13788902783bb0ed0a07f84b0e784e227",
      "questionCount": 9
    },
    "sourcePin": {
      "id": "a251ab33-c65a-4eaf-a74c-43e4cb219c4c",
      "locale": "en",
      "version": "v1",
      "translationVersion": "official-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:04e213b6b64ccc7534d493d3c567d3adc7ca7a5e606c8ef2990449c4ee812b58",
      "questionCount": 9
    },
    "sourceCanonicalHash": "sha256:04e213b6b64ccc7534d493d3c567d3adc7ca7a5e606c8ef2990449c4ee812b58",
    "definitionCanonicalHash": "sha256:ac0ac1d4f8ff64898828002e84a77fe13788902783bb0ed0a07f84b0e784e227",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "mhc-sf",
    "title": "Психологическое благополучие (MHC-SF)",
    "pin": {
      "id": "c3edb4ca-21e2-870f-8901-de406a691db0",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:71e8773744b7d34b27bd1bd2c3f18849bfd58b49f3292b56e1373445ccdd9c88",
      "questionCount": 14
    },
    "sourcePin": {
      "id": "fe2feb75-6428-52a1-a9a6-ea45f0e43242",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-adult-dec2011-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:c70b5b61ad92d2daad15dbaf4e145d27262abe94cc9f2a64eda275c257b6a853",
      "questionCount": 14
    },
    "sourceCanonicalHash": "sha256:c70b5b61ad92d2daad15dbaf4e145d27262abe94cc9f2a64eda275c257b6a853",
    "definitionCanonicalHash": "sha256:71e8773744b7d34b27bd1bd2c3f18849bfd58b49f3292b56e1373445ccdd9c88",
    "stage": "source-review-hold",
    "review": "author-contact-and-publication-rights-required"
  },
  {
    "key": "scs-sf",
    "title": "Самосострадание (SCS-SF)",
    "pin": {
      "id": "450ebf39-9657-87fd-90a7-e4391317f3c7",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:d4c6ca582681fdf86f5fad689b670b5333c1dc19770fb10b4e80f7e7d698b2ab",
      "questionCount": 12
    },
    "sourcePin": {
      "id": "c2506513-5f3c-599f-a790-506411bc2c05",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:3275b6aaaa19c8f52a2f892ac94384626984d50f561f404fda9cbee3d912503f",
      "questionCount": 12
    },
    "sourceCanonicalHash": "sha256:3275b6aaaa19c8f52a2f892ac94384626984d50f561f404fda9cbee3d912503f",
    "definitionCanonicalHash": "sha256:d4c6ca582681fdf86f5fad689b670b5333c1dc19770fb10b4e80f7e7d698b2ab",
    "stage": "source-review-hold",
    "review": "compare-existing-author-translation"
  },
  {
    "key": "phq-15",
    "title": "Физические симптомы (PHQ-15)",
    "pin": {
      "id": "7ce5512e-89bb-823a-a2f6-358e34594c2b",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:b90ea7fbdfdc61124b84dce93a213ffc0a9b4f4449bbfbfa9fe354c1661bd11a",
      "questionCount": 15
    },
    "sourcePin": {
      "id": "20f3b56b-262e-5712-a0e3-62c365aab031",
      "locale": "en",
      "version": "v1",
      "translationVersion": "official-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:6f1a2bbd823baffceebc8016985fa13f823686440b1b6433a16a58de38a4b4bf",
      "questionCount": 15
    },
    "sourceCanonicalHash": "sha256:6f1a2bbd823baffceebc8016985fa13f823686440b1b6433a16a58de38a4b4bf",
    "definitionCanonicalHash": "sha256:b90ea7fbdfdc61124b84dce93a213ffc0a9b4f4449bbfbfa9fe354c1661bd11a",
    "stage": "review-candidate",
    "review": "clinical-source-and-language-review",
    "releaseEvidence": {
      "source": "https://multiculturalmentalhealth.ca/clinical-tools/screening-for-common-mental-disorders/",
      "evidence": "PHQ family permissions include translation, reproduction and distribution. Own HH forward translation; descriptive physical-symptom burden, no etiological or diagnostic claim.",
      "reviewedOn": "2026-12-09",
      "independentValidation": false
    }
  },
  {
    "key": "brief-maia-2",
    "title": "Краткая многомерная оценка интероцептивной осознанности, версия 2 (24 пункта)",
    "pin": {
      "id": "c38a3cf2-4bb0-886c-8b1f-8faaa15a78c1",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:ed1d11c9f90fcf4179fb6a6b642ee6bb497dbc8247022f5bbe755c6fe609ff42",
      "questionCount": 24
    },
    "sourcePin": {
      "id": "a4b6a1c9-78de-4c57-a98b-52dd2e9f8190",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-2018-items-2023-selection-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:d71fbd1aa17fb30ec4481dd81b51114255931f1618c9c4a5e7887b9cec0d0e22",
      "questionCount": 24
    },
    "sourceCanonicalHash": "sha256:d71fbd1aa17fb30ec4481dd81b51114255931f1618c9c4a5e7887b9cec0d0e22",
    "definitionCanonicalHash": "sha256:ed1d11c9f90fcf4179fb6a6b642ee6bb497dbc8247022f5bbe755c6fe609ff42",
    "stage": "source-review-hold",
    "review": "author-notification-and-short-form-review"
  },
  {
    "key": "cdc-hrqol-4",
    "title": "Дни здоровья (CDC HRQOL-4)",
    "pin": {
      "id": "ff10d904-3861-8034-b981-4e9472fffdb0",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:b00d8616d965aeb5e3641a35613d8fcf11894afa43a9344bd4fa13aac72f03e8",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "806b0b4d-3bf2-56bd-ad80-d3f6e4fb7341",
      "locale": "en",
      "version": "v1",
      "translationVersion": "official-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:b628fbdf99ec2869b353c7098bd600f90ad31c3cd8d23a079936bb23d804b875",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:b628fbdf99ec2869b353c7098bd600f90ad31c3cd8d23a079936bb23d804b875",
    "definitionCanonicalHash": "sha256:b00d8616d965aeb5e3641a35613d8fcf11894afa43a9344bd4fa13aac72f03e8",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-via-r-capacity-for-love-4",
    "title": "Способность любить (IPIP-VIA-R)",
    "pin": {
      "id": "318f60e7-e25f-83e9-89d3-27ec93f92128",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:72f865c502c69c68da8ab2b30bbf87635dd5d61a23ab2d1cdb2cd196b115043d",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "ac69dd83-0fa4-5ffd-ae46-f86e48edd369",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:666d2327041564f4036e9f47475f4c15b904894de3db7ad7a5b20f21e965ace7",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:666d2327041564f4036e9f47475f4c15b904894de3db7ad7a5b20f21e965ace7",
    "definitionCanonicalHash": "sha256:72f865c502c69c68da8ab2b30bbf87635dd5d61a23ab2d1cdb2cd196b115043d",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-neo120-a1-trust-4",
    "title": "Доверие",
    "pin": {
      "id": "2c438806-46cc-5ea3-abab-1c6ba6346338",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:a0281265e6dce063d1e6d602433f78c450f6f694ed9d156b9d3d6b8574dd9637",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "dafc0315-5356-4f91-b3a7-10242929e588",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:015d95f0fd7e1a7657913c6b29db98823ae954d47c61dbd5002d37e259f0c5be",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:015d95f0fd7e1a7657913c6b29db98823ae954d47c61dbd5002d37e259f0c5be",
    "definitionCanonicalHash": "sha256:a0281265e6dce063d1e6d602433f78c450f6f694ed9d156b9d3d6b8574dd9637",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-positive-expressivity-9",
    "title": "Выражение положительных эмоций (IPIP)",
    "pin": {
      "id": "725f094d-a842-8f3d-b13d-8f069f12207d",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:4fb0e69d6ccd13375ee21916ae1300ebc811b67a9bdf2f5b09a6410dcaf00711",
      "questionCount": 9
    },
    "sourcePin": {
      "id": "894265db-986a-5181-aaf5-ec3b8a9d08b3",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:0bc1fa7a3633aac901eebbd7546cfd719b4198545a51dac433ba1a63e458999d",
      "questionCount": 9
    },
    "sourceCanonicalHash": "sha256:0bc1fa7a3633aac901eebbd7546cfd719b4198545a51dac433ba1a63e458999d",
    "definitionCanonicalHash": "sha256:4fb0e69d6ccd13375ee21916ae1300ebc811b67a9bdf2f5b09a6410dcaf00711",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "mspss",
    "title": "Воспринимаемая социальная поддержка (MSPSS)",
    "pin": {
      "id": "5af21ebb-58ec-8e5a-b339-68dd046eadf2",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:f9ce2caff4949ff4c2734937b24cf0ab40ff39b035946be892983d91d71c1bfa",
      "questionCount": 12
    },
    "sourcePin": {
      "id": "dad93d2a-d4b3-570c-baa1-f509e854a542",
      "locale": "en",
      "version": "v1",
      "translationVersion": "official-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:8be799e2ccc49824968be3f56cd9200cd881a2c19276754b4bc7c85c025a8fbc",
      "questionCount": 12
    },
    "sourceCanonicalHash": "sha256:8be799e2ccc49824968be3f56cd9200cd881a2c19276754b4bc7c85c025a8fbc",
    "definitionCanonicalHash": "sha256:f9ce2caff4949ff4c2734937b24cf0ab40ff39b035946be892983d91d71c1bfa",
    "stage": "source-review-hold",
    "review": "compare-existing-author-translation"
  },
  {
    "key": "ipip-ipc-32",
    "title": "Межличностный циркумплекс",
    "pin": {
      "id": "ca341a6d-21b7-583e-afcc-d40c9ed954ba",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:e8ba2480a0d2dd84b331d171022122f173fe3bd282000fe9fbb9065390b2411e",
      "questionCount": 32
    },
    "sourcePin": {
      "id": "7b4be9f3-7473-59e1-9d82-39aff2d669ac",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:a26750f12dabfba9f5b74ea815c56b75982e8cfac3c11d49d288b670935cb68a",
      "questionCount": 32
    },
    "sourceCanonicalHash": "sha256:a26750f12dabfba9f5b74ea815c56b75982e8cfac3c11d49d288b670935cb68a",
    "definitionCanonicalHash": "sha256:e8ba2480a0d2dd84b331d171022122f173fe3bd282000fe9fbb9065390b2411e",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-via-r-social-intelligence-4",
    "title": "Социальная и эмоциональная осознанность (IPIP-VIA-R)",
    "pin": {
      "id": "2ea9404a-7749-809e-a831-aaf056f5c699",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:5d5bf97cd40a6879f15a26ffdb0a1193843cf328796186c477f3f198b1172db6",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "c1d1b8f4-7e06-53e2-a5f8-539874959f6d",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:c8287dd0a258e65d78008fe4a8750e2a9bb15f106b7e1fb97a486c3004dc2afc",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:c8287dd0a258e65d78008fe4a8750e2a9bb15f106b7e1fb97a486c3004dc2afc",
    "definitionCanonicalHash": "sha256:5d5bf97cd40a6879f15a26ffdb0a1193843cf328796186c477f3f198b1172db6",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-empathic-concern-10",
    "title": "Эмпатическая забота",
    "pin": {
      "id": "263a9420-6125-58bd-ad30-6d06c9ab23e4",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:9b7bc3c7dcba0ad975c3ba0c050b04cd653593e628a00f8071000ed12acbb2ff",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "608dce45-8984-51bc-9f1d-5dc8aa9eac8e",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:e8661dad68762e77e466943ab40231675c2447a6872176063c3a74165067558f",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:542c912371a0b2208dbdd3dea235dfd67dcd6eeeae2ae1b732f282e875b14834",
    "definitionCanonicalHash": "sha256:9b7bc3c7dcba0ad975c3ba0c050b04cd653593e628a00f8071000ed12acbb2ff",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-via-r-teamwork-4",
    "title": "Командная работа",
    "pin": {
      "id": "2a75a125-7102-58db-ade1-cd3b3c20ccdc",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:2b4691f1028b64ff98ecc2a62e1f151e808e82ece55ec9995f3abf1fe10c5d16",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "2aab919b-5283-586d-a2e5-380c8267812c",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:b850792cb8635c46151e3dd808f74412c60fb7446425a22c459ba47a52c3d44e",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:b850792cb8635c46151e3dd808f74412c60fb7446425a22c459ba47a52c3d44e",
    "definitionCanonicalHash": "sha256:2b4691f1028b64ff98ecc2a62e1f151e808e82ece55ec9995f3abf1fe10c5d16",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-via-r-fairness-4",
    "title": "Справедливость (IPIP-VIA-R)",
    "pin": {
      "id": "c5c66f4b-c397-87e7-80ba-b158386a5fa2",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:963465e01da8994bc8b95029f091fec328f1a37aba5682a1ca8d0693cb78cda8",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "25d4624c-2830-5180-adfc-a35c3215c638",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:22a111567e40a9aad6f40562fc4a9c993d262274d845933f72e960ddfe8d1b41",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:22a111567e40a9aad6f40562fc4a9c993d262274d845933f72e960ddfe8d1b41",
    "definitionCanonicalHash": "sha256:963465e01da8994bc8b95029f091fec328f1a37aba5682a1ca8d0693cb78cda8",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-aspect-assertiveness-10",
    "title": "Ассертивность (BFAS)",
    "pin": {
      "id": "a273eded-a503-896a-be5b-1c2db5d1ee2a",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:b4c44ca72a5c8c2cda7ffaad3112fe7a6591814685d583a879c8ca28f6ed4dac",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "8be9c7c3-f82b-440c-b3fb-073075fc5d08",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:0670dba0d23a348ff0b7d66dd5312c3a41ffcc2ed6ffeae42bab182432808b9b",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:0670dba0d23a348ff0b7d66dd5312c3a41ffcc2ed6ffeae42bab182432808b9b",
    "definitionCanonicalHash": "sha256:b4c44ca72a5c8c2cda7ffaad3112fe7a6591814685d583a879c8ca28f6ed4dac",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-negative-expressivity-10",
    "title": "Выражение отрицательных эмоций (IPIP)",
    "pin": {
      "id": "a8b0f673-7efe-8c1a-b3de-f3bc0bbb272b",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:eb82540b68df61e8375c3f082b5f894eda8405059c096f4581c3d120d495e784",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "15a996b5-1b78-5b97-afb2-b1c9ef2078b1",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:67982ec12cbd3608b12a25f900cda30916824da0f06b40e547ed4d7a22377021",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:67982ec12cbd3608b12a25f900cda30916824da0f06b40e547ed4d7a22377021",
    "definitionCanonicalHash": "sha256:eb82540b68df61e8375c3f082b5f894eda8405059c096f4581c3d120d495e784",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-via-r-forgiveness-4",
    "title": "Прощение (IPIP-VIA-R)",
    "pin": {
      "id": "826443fc-9e18-8894-b7b5-4b934c09e486",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:385669b6a4de09610dd425b1cb8423645c6b4f35b14adbe0ca735c47c75fde82",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "4599d220-c3c1-5a32-acbb-3fce95d4bb4c",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:8e7c130cd2eebf63ed2f63a1a618649c62023b61295be76928ae6d5fbf329828",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:8e7c130cd2eebf63ed2f63a1a618649c62023b61295be76928ae6d5fbf329828",
    "definitionCanonicalHash": "sha256:385669b6a4de09610dd425b1cb8423645c6b4f35b14adbe0ca735c47c75fde82",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "rses-10",
    "title": "Самооценка",
    "pin": {
      "id": "0e0dcb60-c959-5e7b-a970-f2258503fd9c",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:d41ab7050c5df999fa90a205aeca4da275912b8993dcc0b757de557b9674f816",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "cd9f2026-0005-5bc1-8e42-7a912a620005",
      "locale": "en",
      "version": "v1",
      "translationVersion": "official-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:12b7cf0a24a21f2b89eec5456fa46fc277ba800ffb3e14a0d51aa9d82212be7a",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:12b7cf0a24a21f2b89eec5456fa46fc277ba800ffb3e14a0d51aa9d82212be7a",
    "definitionCanonicalHash": "sha256:d41ab7050c5df999fa90a205aeca4da275912b8993dcc0b757de557b9674f816",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "gse-10",
    "title": "Общая самоэффективность (GSE)",
    "pin": {
      "id": "b6d07db1-5eb0-8008-b0f8-9996aa3e1e15",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:25369cddd0c52d8f07e4e3ab94e21d5695fa6983d7935b0cda56994e50725528",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "6b3e1ac6-397d-48a9-bfcd-29afec6f0410",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:77ecb7aa044ba29f753c1feb59a1792d9286007cccbcc0baede46413b0842406",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:77ecb7aa044ba29f753c1feb59a1792d9286007cccbcc0baede46413b0842406",
    "definitionCanonicalHash": "sha256:25369cddd0c52d8f07e4e3ab94e21d5695fa6983d7935b0cda56994e50725528",
    "stage": "review-candidate",
    "review": "compare-existing-author-translation",
    "releaseEvidence": {
      "source": "https://openscales.net/scale.php?code=GSE",
      "evidence": "Author grant to OpenScales in June 2026 is CC BY 4.0; retain source and encoding attribution. Own HH forward translation of exact pinned English edition.",
      "reviewedOn": "2026-12-09",
      "independentValidation": false
    }
  },
  {
    "key": "ipip-aspect-withdrawal-10",
    "title": "Склонность к отстранению (BFAS)",
    "pin": {
      "id": "30357976-8afe-8699-b617-7a8dec2271fc",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:3117471343ec62cc5b1e2a589be2962d592a2a8f95bc8c925195f41da61bcf9f",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "47f0cced-c738-560f-a260-f5c93c17042c",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:fd781447ecae0ac836db3c84281ce92fa880f1a9bf9954769de0a8876def884d",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:fd781447ecae0ac836db3c84281ce92fa880f1a9bf9954769de0a8876def884d",
    "definitionCanonicalHash": "sha256:3117471343ec62cc5b1e2a589be2962d592a2a8f95bc8c925195f41da61bcf9f",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "mini-ipip-20",
    "title": "Личностные черты Mini-IPIP",
    "pin": {
      "id": "38f0768b-075f-5c80-a0a3-a55d46fd6200",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:74a4ece80f7d209a9510e8b2a0ae70ceb09f9763c7f1f00b38c8aa51e9a80e5c",
      "questionCount": 20
    },
    "sourcePin": {
      "id": "921c3ba9-2c20-5763-867f-29553cd491cd",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:90b6a606ad9ff09a80379e983caf58be69d8a70072fde24c7172bb43aa0240eb",
      "questionCount": 20
    },
    "sourceCanonicalHash": "sha256:90b6a606ad9ff09a80379e983caf58be69d8a70072fde24c7172bb43aa0240eb",
    "definitionCanonicalHash": "sha256:74a4ece80f7d209a9510e8b2a0ae70ceb09f9763c7f1f00b38c8aa51e9a80e5c",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-via-r-curiosity-4",
    "title": "Любознательность",
    "pin": {
      "id": "62047ab8-2621-5e40-aa07-58a94263213a",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:243c5450ea27c9e05e9d4c8a121f10a6a291fcc2774ebb3b2b058aa57a038aac",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "a73591ea-aa21-5dbd-a524-ed04ecbe688f",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:164ea9630780cbf614116351683339437b5c28cd7076117b0c7478eca37a1b13",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:164ea9630780cbf614116351683339437b5c28cd7076117b0c7478eca37a1b13",
    "definitionCanonicalHash": "sha256:243c5450ea27c9e05e9d4c8a121f10a6a291fcc2774ebb3b2b058aa57a038aac",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-emotion-decision-making-9",
    "title": "Решения на основе эмоций (IPIP)",
    "pin": {
      "id": "50adcf87-68a4-800a-8bff-42750cf74ede",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:ec2a5de5d0f0985ee5ca8d5278fe82fafd6c370ba6972260f220ade696c6d445",
      "questionCount": 9
    },
    "sourcePin": {
      "id": "13deba1e-e350-5593-85c7-30f2c9815cbd",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:85ba815ae4a2a57da10a5fbf0136fc0bbfbe0e5a32fc3011fe8ef0a34003d35b",
      "questionCount": 9
    },
    "sourceCanonicalHash": "sha256:00b20d0d0629ee95ae20ee259fa578d2f8671b763b3d40c84f26a4a003bdd72f",
    "definitionCanonicalHash": "sha256:ec2a5de5d0f0985ee5ca8d5278fe82fafd6c370ba6972260f220ade696c6d445",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-via-r-bravery-4",
    "title": "Смелость (IPIP-VIA-R)",
    "pin": {
      "id": "5786b2f6-2421-84c7-b7f2-bd3c12213587",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:59d9be79d5708466e199649889c329049bd426308634ce5bb3d79a4e6af0d84e",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "c239828d-da4c-5de2-9e50-aa38fad4ad32",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:bc7261e9a3b92dcb97e1d89384f5246f1b692cf426dacaf6250bee772da4620b",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:bc7261e9a3b92dcb97e1d89384f5246f1b692cf426dacaf6250bee772da4620b",
    "definitionCanonicalHash": "sha256:59d9be79d5708466e199649889c329049bd426308634ce5bb3d79a4e6af0d84e",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-locus-of-control-internality-10",
    "title": "Внутренний локус контроля",
    "pin": {
      "id": "386cf491-f3a9-5a6d-aaa3-46b2becc5cca",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:cf134b9efc14f96cd8f2cf9d48ff4efd3c09eedbc6ad83293167b5f69979cc70",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "3cd0d016-d40e-5837-a90c-36fb9c794ace",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:4bab4e91124abd7a1034e4221dadbd2794f4ecf39a1192924c6a72e1e9b2f65c",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:4bab4e91124abd7a1034e4221dadbd2794f4ecf39a1192924c6a72e1e9b2f65c",
    "definitionCanonicalHash": "sha256:cf134b9efc14f96cd8f2cf9d48ff4efd3c09eedbc6ad83293167b5f69979cc70",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-locus-of-control-powerful-others-10",
    "title": "Локус контроля: влияние других (IPIP)",
    "pin": {
      "id": "f9fdddca-f742-80ec-92e7-67ecce6b55c8",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:c8e183cb9511c27fa708e39ae1ec2399320ebdfdf8debc4773b6b74d02dbe56f",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "60840db2-d128-5f62-82e5-3639499a218d",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:135162d59843a20ff512275d38966b8eac8f1bd3ded4e8ceb2a72103933bd2c8",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:135162d59843a20ff512275d38966b8eac8f1bd3ded4e8ceb2a72103933bd2c8",
    "definitionCanonicalHash": "sha256:c8e183cb9511c27fa708e39ae1ec2399320ebdfdf8debc4773b6b74d02dbe56f",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-via-r-honesty-4",
    "title": "Честность и порядочность (IPIP-VIA-R)",
    "pin": {
      "id": "31d89a46-c880-8d89-853b-b88b149e9ceb",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:36e6f7bb082e3b2da60012090662b69525d9f0c6f6c745cc8fe0e1acd2b3cecd",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "706d25e1-bab7-564c-8807-f11bd01d0dca",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:556d8c7ab1afd8fe270f86ba3e0cf07c45478775ee81ad6d123e11318d28463f",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:556d8c7ab1afd8fe270f86ba3e0cf07c45478775ee81ad6d123e11318d28463f",
    "definitionCanonicalHash": "sha256:36e6f7bb082e3b2da60012090662b69525d9f0c6f6c745cc8fe0e1acd2b3cecd",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-via-r-perspective-4",
    "title": "Мудрость и широкий взгляд (IPIP-VIA-R)",
    "pin": {
      "id": "83c59812-f20f-859e-8936-9526a115ac4f",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:b11c6419fe1686eb33a2d8f5a6eab3005c6bac63f0052cbdda4280e433e35441",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "11ebb81e-c150-5168-a235-c8d6ac948a0f",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:ad4652676d0ce2e1890ff30917656e529fcfef800cf1269702c9e6e92dfdad3e",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:ad4652676d0ce2e1890ff30917656e529fcfef800cf1269702c9e6e92dfdad3e",
    "definitionCanonicalHash": "sha256:b11c6419fe1686eb33a2d8f5a6eab3005c6bac63f0052cbdda4280e433e35441",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-via-r-judgment-4",
    "title": "Взвешенность суждений",
    "pin": {
      "id": "edf55e35-ea6d-5d46-a63e-72d1eddb8c14",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:34ee8522b09e302fdd387bbd2e92bcc3cb3ce316a9bb937841a8d8f756b615b5",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "ac939bcb-bfb1-51ba-bd84-ba22f6e45aa1",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:b17a253ce9f86ea60d57eaf24c3aafa71278536ab171ee3a4a2410291cecd638",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:b17a253ce9f86ea60d57eaf24c3aafa71278536ab171ee3a4a2410291cecd638",
    "definitionCanonicalHash": "sha256:34ee8522b09e302fdd387bbd2e92bcc3cb3ce316a9bb937841a8d8f756b615b5",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-neo120-c4-achievement-striving-4",
    "title": "Стремление к достижениям",
    "pin": {
      "id": "59b971e3-a7ba-5e93-a7a8-bdc7b6a226af",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:3722cbbe141b951f18be975bbaf54a95818ea1ddde001dc12fefd78d4422ba8a",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "d9cc6c57-7d74-4bd2-a6b0-fdf60bcb8854",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:ab068520ca055925759af636cd40039cafed6004b2891cf67a18cb9f3ae92a08",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:ab068520ca055925759af636cd40039cafed6004b2891cf67a18cb9f3ae92a08",
    "definitionCanonicalHash": "sha256:3722cbbe141b951f18be975bbaf54a95818ea1ddde001dc12fefd78d4422ba8a",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-aspect-industriousness-10",
    "title": "Трудолюбие",
    "pin": {
      "id": "ff188d3b-8998-5788-a1d0-32856f5b1a25",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:f8fa824e783e1c2a47bc5d24f32d53255f44575bed13ac3655fba7fa38fb23a2",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "674407f4-04f2-5cfc-a9a1-2ba8702fe8a4",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:04e6c71c699c983908c11b88dcb752c7482c30774b8a9978936b12a4b398071d",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:04e6c71c699c983908c11b88dcb752c7482c30774b8a9978936b12a4b398071d",
    "definitionCanonicalHash": "sha256:f8fa824e783e1c2a47bc5d24f32d53255f44575bed13ac3655fba7fa38fb23a2",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-optimism-10",
    "title": "Оптимизм",
    "pin": {
      "id": "d2fb5cb9-3ea6-5a17-aa62-1f053f6f0768",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:bb2cef909e5ca78a5cb40b8c63831f6d51c47ba4ac958947b35bb16973b2cd01",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "3bcd58c5-07d2-522a-ade3-ee97081c7915",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:9aad38d04d3e172962eb97080d8257bc94f23d1648e7e6d7eb1963e4fa3aaa32",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:9aad38d04d3e172962eb97080d8257bc94f23d1648e7e6d7eb1963e4fa3aaa32",
    "definitionCanonicalHash": "sha256:bb2cef909e5ca78a5cb40b8c63831f6d51c47ba4ac958947b35bb16973b2cd01",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-via-r-perseverance-4",
    "title": "Настойчивость",
    "pin": {
      "id": "e93732ba-dbeb-50cb-a1f6-f02cd0979ff9",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:b260f8ab4fc3d974e81b063b58e28258d7039fc0f6d110598387bb57c0a1db93",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "39bc7056-3b0e-5377-aac8-34f30bb26676",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:7fdef804146664b189154653d856946b7d275b192b4b5832442418c2a41fda9d",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:7fdef804146664b189154653d856946b7d275b192b4b5832442418c2a41fda9d",
    "definitionCanonicalHash": "sha256:b260f8ab4fc3d974e81b063b58e28258d7039fc0f6d110598387bb57c0a1db93",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-neo120-c5-self-discipline-4",
    "title": "Самодисциплина",
    "pin": {
      "id": "b843ed57-f053-50f8-a345-9be9486a502e",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:83162bcd9a3d27b393005720a426169a83d76bd7cafbf8536629d92b49f9c014",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "fb005b63-652d-4ac2-bf42-a83315431eb2",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:66dc3e501b6ef9a8024a3e8c36418b3bcb62b7223221e2c0d0140643b937f8bc",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:66dc3e501b6ef9a8024a3e8c36418b3bcb62b7223221e2c0d0140643b937f8bc",
    "definitionCanonicalHash": "sha256:83162bcd9a3d27b393005720a426169a83d76bd7cafbf8536629d92b49f9c014",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-via-r-self-regulation-4",
    "title": "Саморегуляция (IPIP-VIA-R)",
    "pin": {
      "id": "542fef80-b3d6-8076-82e5-8013fa2e7c4c",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:1974123ab8193e6d16bbf4510a27753100e721e52f3039f1b87d53e0abbfcb81",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "01939380-b360-5430-956d-bb2a198621cd",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:d0d166e71c1e2cf196e680b9d97a6e113bb59541d1ddedd214e993c6a1ebddf4",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:d0d166e71c1e2cf196e680b9d97a6e113bb59541d1ddedd214e993c6a1ebddf4",
    "definitionCanonicalHash": "sha256:1974123ab8193e6d16bbf4510a27753100e721e52f3039f1b87d53e0abbfcb81",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  },
  {
    "key": "ipip-aspect-orderliness-10",
    "title": "Организованность",
    "pin": {
      "id": "3578e5b0-bb86-5932-aaa8-7a8dc5c8b0db",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:a2e6037e3b2a5efb0c4b4ee877628b6949081abf7da264c21744a6fdfca6ce6c",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "918240af-eb81-514b-ad1f-a7d9d6f60bff",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:93f411874648fb1734db5bf18b0721a8341067635284f22c34f9c160a7b18e55",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:93f411874648fb1734db5bf18b0721a8341067635284f22c34f9c160a7b18e55",
    "definitionCanonicalHash": "sha256:a2e6037e3b2a5efb0c4b4ee877628b6949081abf7da264c21744a6fdfca6ce6c",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-neo120-c3-dutifulness-4",
    "title": "Ответственность",
    "pin": {
      "id": "99cbed8e-bafe-5dcc-a4b3-1e96265c2592",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:fed0adb06db6d5e2546038a4b4479f36e0610d09d414f919b08559375b322bf3",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "3c9c7617-f08c-4d9b-ba77-f7620826834f",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:1b0e49db6307ec09da7972fadafe079296a46e012949ea70d3ba2a64baf683ce",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:1b0e49db6307ec09da7972fadafe079296a46e012949ea70d3ba2a64baf683ce",
    "definitionCanonicalHash": "sha256:fed0adb06db6d5e2546038a4b4479f36e0610d09d414f919b08559375b322bf3",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-neo120-c6-cautiousness-4",
    "title": "Осмотрительность",
    "pin": {
      "id": "c4be6b82-a3be-5c3a-aedf-52a55fde50ce",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:feded673eda8a074e11f69ec117d6520a1abe09cb762626fd2928d9625f6bb4c",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "529b9a96-f759-4e7c-8b2f-8a3b9c9323d0",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:b92897c2cde20a06bc0d2866ff957c8d1b0d2f5570094a7d6c6eb32c2c611f06",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:b92897c2cde20a06bc0d2866ff957c8d1b0d2f5570094a7d6c6eb32c2c611f06",
    "definitionCanonicalHash": "sha256:feded673eda8a074e11f69ec117d6520a1abe09cb762626fd2928d9625f6bb4c",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-via-r-creativity-4",
    "title": "Креативность",
    "pin": {
      "id": "8f4e8a19-0491-50d8-acf0-0b192083c087",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:cced5e3edd2087ed6e878e937855cccc0f006bdb92a3dde50023a6d5839f580f",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "1833e942-2887-54cf-a1db-270e6c566b05",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:0abdbd7e8b1432dea5ad37eea960d71251284dcd59a0f25a702de0ec80687fef",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:0abdbd7e8b1432dea5ad37eea960d71251284dcd59a0f25a702de0ec80687fef",
    "definitionCanonicalHash": "sha256:cced5e3edd2087ed6e878e937855cccc0f006bdb92a3dde50023a6d5839f580f",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-via-r-love-of-learning-4",
    "title": "Любовь к обучению",
    "pin": {
      "id": "9493d11c-9514-50a8-a7f9-f5f065c788ba",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:410e76ea6df22e97c34ecb3bb1ea03ec8bc568d94b15f3aea8d7c220e650a993",
      "questionCount": 4
    },
    "sourcePin": {
      "id": "e374c379-af17-5668-a535-2b0c5b0800a7",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:8bebcb8c5cfc649029a153f8818eb70f1bab039bb7daf51ce79d673eec4f3bb9",
      "questionCount": 4
    },
    "sourceCanonicalHash": "sha256:8bebcb8c5cfc649029a153f8818eb70f1bab039bb7daf51ce79d673eec4f3bb9",
    "definitionCanonicalHash": "sha256:410e76ea6df22e97c34ecb3bb1ea03ec8bc568d94b15f3aea8d7c220e650a993",
    "stage": "dependency",
    "review": "protected-ci-and-registration"
  },
  {
    "key": "ipip-aspect-openness-10",
    "title": "Открытость опыту (BFAS)",
    "pin": {
      "id": "4f5d817a-2425-803d-a880-87cbd68ae533",
      "locale": "ru",
      "version": "v1",
      "translationVersion": "hh-ru-v16-v1-unvalidated",
      "scoringVersion": "v1",
      "contentHash": "sha256:1e6de8d0e72c7186826274bf8a37a506329553c546f772cf285a02b701223836",
      "questionCount": 10
    },
    "sourcePin": {
      "id": "0934a6ef-65e8-58ff-a897-ff021e4a863d",
      "locale": "en",
      "version": "v1",
      "translationVersion": "original-en-v1",
      "scoringVersion": "v1",
      "contentHash": "sha256:d5564f06da9690f2dbeb676a4b8aa2c19e4c2300a3930716d314f29975430838",
      "questionCount": 10
    },
    "sourceCanonicalHash": "sha256:d5564f06da9690f2dbeb676a4b8aa2c19e4c2300a3930716d314f29975430838",
    "definitionCanonicalHash": "sha256:1e6de8d0e72c7186826274bf8a37a506329553c546f772cf285a02b701223836",
    "stage": "review-candidate",
    "review": "bilingual-editorial-review"
  }
])
