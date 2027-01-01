-- Keep the original two editions visible during staged deployments and rollbacks.
-- Restrictive only: the existing account_active() AND enabled check still applies.
CREATE POLICY tarot_rws_1909_assets ON app_private.hh_coach_tarot_deck_releases
 AS RESTRICTIVE FOR SELECT TO hh_app_backend
 USING (deck_id <> 'rws-1909' OR release_version <> 1
        OR current_setting('hh.tarot_rws_1909',true) = 'ready');

INSERT INTO app_private.hh_coach_tarot_deck_releases
 (deck_id,release_version,manifest,enabled,is_default,sort_order)
 VALUES ('rws-1909',1,$deck${
  "id": "rws-1909",
  "version": 1,
  "style": "image",
  "title": {
    "ru": "Уэйт — Смит · 1909",
    "en": "Waite–Smith · 1909",
    "es": "Waite–Smith · 1909"
  },
  "licenseRef": "Pamela Colman Smith, Roses & Lilies (1909). Scans by Saskia Jansen, Public Domain Mark 1.0. https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck_(Roses_%26_Lilies)",
  "artwork": {
    "tarot.fool": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/fool.webp",
      "sha256": "a429ffc31103e39fdfe6dd12ca2db1e5dc65632adce61b30bd2cb0b823e600c9"
    },
    "tarot.magician": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/magician.webp",
      "sha256": "536b37291625c547d5db0516fdb59fae8efcf3037138a39460c488364be7e54d"
    },
    "tarot.high-priestess": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/high-priestess.webp",
      "sha256": "17d6f4dd429720c8a6b1810fd8bc55ef1c055bbbb2d99edc180f57eb5ee6f8ec"
    },
    "tarot.empress": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/empress.webp",
      "sha256": "308a7545156d3fea773cd0a52a958bc09b380441386af1404e3cbc301842e42c"
    },
    "tarot.emperor": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/emperor.webp",
      "sha256": "6b7080e84eb26bc15acbe557c83175f1793517a40f42f1ee33310323ff087182"
    },
    "tarot.hierophant": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/hierophant.webp",
      "sha256": "368a4e6441314a1ebdc886446ec03e7a702920943d64cfbf883c95849814766d"
    },
    "tarot.lovers": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/lovers.webp",
      "sha256": "bd5028d775fbaa0e33de132fda47fa9f8e70bf8448edfd3e4d6ce5fe98534785"
    },
    "tarot.chariot": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/chariot.webp",
      "sha256": "638dce4a57788448be6d4e25cac894105da6085643e8348fb34bf3cf74e2934c"
    },
    "tarot.strength": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/strength.webp",
      "sha256": "53f0a780e07c10cab49ae0ad6dcf0a066388f368ee84fe6e41c4c4030d7aadc6"
    },
    "tarot.hermit": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/hermit.webp",
      "sha256": "483abc36eaba21a9491ff2e85a2a02679928b07222194ca023320d96f6c5b898"
    },
    "tarot.wheel-of-fortune": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wheel-of-fortune.webp",
      "sha256": "9f947402f106965bfe08fea516e23229a01236645debec83811958c13c1bd2bd"
    },
    "tarot.justice": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/justice.webp",
      "sha256": "42f56d707de248e5395f99064165ed8808799a38aa59d34978350980d03cf4a4"
    },
    "tarot.hanged-man": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/hanged-man.webp",
      "sha256": "e781f75e5afab1c12624be10734c7d8b709cd94512e43dcf65ea147ef1e03dd5"
    },
    "tarot.death": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/death.webp",
      "sha256": "43295ce46fb97a4c9835f484614c4a72471156503b49be29077194c3bfbe43ca"
    },
    "tarot.temperance": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/temperance.webp",
      "sha256": "492e607025b1cc1d2fd29a1ce480f4d568523c93c745db3371840cb779522991"
    },
    "tarot.devil": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/devil.webp",
      "sha256": "a3686540e8ce8fdfafd77c42a63ed9031f6b8a9d5651d79b629ffe7ab5edbfe0"
    },
    "tarot.tower": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/tower.webp",
      "sha256": "d2c56680e43c197b200c65be681132664a904aacbcda8fe9c9466bb8328a137a"
    },
    "tarot.star": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/star.webp",
      "sha256": "17bb086882b9383d6211bc1bfa27f9abeb7223e4e03c8b33c82ff19923679ad4"
    },
    "tarot.moon": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/moon.webp",
      "sha256": "685f22c3c2631f038bdfb88a2c7e50916a05651247bebf0e98cdc2465a3ab391"
    },
    "tarot.sun": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/sun.webp",
      "sha256": "8b9dd402169e90b5b35c5dfe3beb6b0fbff32e645e5c1da9ef24d70ec8a43f2e"
    },
    "tarot.judgement": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/judgement.webp",
      "sha256": "12627886a3a29967fbf6845c542863df797e71b85e03bf3d053487ef7f1e9e53"
    },
    "tarot.world": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/world.webp",
      "sha256": "b4b26924d3101b464707312e2a2af9d66658486ae841c4cf793c2c8a4403b253"
    },
    "tarot.wands-ace": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-ace.webp",
      "sha256": "77dfd7704f8efe78d9105365578987e53baecbc2d35d2b5fb5b1522ed1165944"
    },
    "tarot.wands-two": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-two.webp",
      "sha256": "3b715d13856840d6278f47fa1b55c53da773efbb4c3da6bf11e4a392100c972c"
    },
    "tarot.wands-three": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-three.webp",
      "sha256": "d1ba4304126bb2797ea3df2ec1adf1cbd0c4bc1b52468d1bc8efc21260a5b9cc"
    },
    "tarot.wands-four": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-four.webp",
      "sha256": "8ee76fa654a0db28fbe2c009b70e59e78e05c0c24a36eb53b24c0896db046359"
    },
    "tarot.wands-five": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-five.webp",
      "sha256": "6f5902f6fa81b22177e291093d8abc21295e1da76627e9edcd091d86c8abc052"
    },
    "tarot.wands-six": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-six.webp",
      "sha256": "32502e39a0e48fbb2314dc28ec17678fa73e7fd560e75b69f423e69729d0575f"
    },
    "tarot.wands-seven": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-seven.webp",
      "sha256": "d6d74ec1f6e7fbd716552e421d22a7ee182e5efed1e8424516dc1a593c64b4a8"
    },
    "tarot.wands-eight": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-eight.webp",
      "sha256": "2978e9194271355307d30e34d13355dceb2e01c2f0927a2e8b192c1b70b783ad"
    },
    "tarot.wands-nine": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-nine.webp",
      "sha256": "3c589a88e74a294e7e2511b8c57992ac2f7fd5d58dda7f7dc4b5e7894a9e6c54"
    },
    "tarot.wands-ten": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-ten.webp",
      "sha256": "89bc6b9959fba3e1387b06790af809e386dbc9b284c710b307d0b9ceef1b61f8"
    },
    "tarot.wands-page": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-page.webp",
      "sha256": "cfb786292ba2a98deb7288e584baf08d94e5e32b798fe396cb272a90c99b24b2"
    },
    "tarot.wands-knight": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-knight.webp",
      "sha256": "eb120f9b164b0c89d36e53f9917e60b38327cb9f1eb0fc224f5a99f28d3d6706"
    },
    "tarot.wands-queen": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-queen.webp",
      "sha256": "23e1c06ebc50c912eaa42064496e3bf1fffb0eef6fa2795072c1f71a7bce1f56"
    },
    "tarot.wands-king": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/wands-king.webp",
      "sha256": "892f70380e6fe2b6445f2c029f19fde84c2d9244b623c68002406eaf0bbfcc15"
    },
    "tarot.cups-ace": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-ace.webp",
      "sha256": "cf290a31531cdbf48ae30ad81829a670fba7fd4ab34f0e19c3b53b6be11a7eba"
    },
    "tarot.cups-two": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-two.webp",
      "sha256": "2b47ebd36838ae30d0b92e216cb919e4789538f1a21bd6962e996f538677f965"
    },
    "tarot.cups-three": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-three.webp",
      "sha256": "dd303382b6300569d62dd51a8e996d6d2eff380ff73d83e4b839e8159717e315"
    },
    "tarot.cups-four": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-four.webp",
      "sha256": "408741345ef1b91f8fdd7a5a509fbc18c565d4f76c410ee23c7c2c83ea15c0a9"
    },
    "tarot.cups-five": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-five.webp",
      "sha256": "35c2609c78c609d2a9315beb679b332cfee9c7e974ac572765d5706d95d337e3"
    },
    "tarot.cups-six": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-six.webp",
      "sha256": "bc73b90767d35452570a3db1aa9a4529d668bf2375c177367f8c3f27893e0e4c"
    },
    "tarot.cups-seven": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-seven.webp",
      "sha256": "2cbd3b6c6bdb9666c165ae15fe4670e9b726acfa390a34a6a5a925ac33235ddf"
    },
    "tarot.cups-eight": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-eight.webp",
      "sha256": "f35f50936977bc2185112fce09410f0581c4438d080f7281ea34fe33e56e66aa"
    },
    "tarot.cups-nine": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-nine.webp",
      "sha256": "2e2ce627ad48085f0122723ac13fcb6e51da161160c58dd83e95e24ff1b68772"
    },
    "tarot.cups-ten": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-ten.webp",
      "sha256": "1081590423771ea71788863012a4972c6cf095bcdb8ca28cac390d2865a685b8"
    },
    "tarot.cups-page": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-page.webp",
      "sha256": "c52eb2e1a8a71d97082a9079a4f65f6767869df2877159dbb509d6a87edfad0c"
    },
    "tarot.cups-knight": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-knight.webp",
      "sha256": "0f4f108a7eb665bb680e2f9a8c12ba20df520ea5e4884b7ff37dd7b9fceecea3"
    },
    "tarot.cups-queen": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-queen.webp",
      "sha256": "3b23ecbd1aa4cab737500b7ace5a6f3f62d50db299b54fbe08a756ed82926776"
    },
    "tarot.cups-king": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/cups-king.webp",
      "sha256": "418de16fe4f76c032d38440a673a76fbee87bf7d78c2fae9cc5c07cd4cec7fc1"
    },
    "tarot.swords-ace": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-ace.webp",
      "sha256": "7b411b214fcbdcf95a2432d377769bbd625aa7d9b48ba920a6e8e18545b17042"
    },
    "tarot.swords-two": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-two.webp",
      "sha256": "095ac8348833ac241af3b2998d1938f9ca772c744ec940b0f9ff09f180fb3f1e"
    },
    "tarot.swords-three": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-three.webp",
      "sha256": "7ebc41ceaddede32e15e79fd48bd9dc0d203d73462d95e22261fc95e3b0150de"
    },
    "tarot.swords-four": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-four.webp",
      "sha256": "4ab5dca85b444ac15a81867cc78f4c2b15a2d99be1de2b2c2c9e9f0cc8f9322c"
    },
    "tarot.swords-five": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-five.webp",
      "sha256": "1394c6aeded7bc7811168718214e13dd752225ea61faf6342b51c6167d1a6d41"
    },
    "tarot.swords-six": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-six.webp",
      "sha256": "8429a3d90fa18289d14ccef5ed8864906e84cccceb31368489616a7f92515108"
    },
    "tarot.swords-seven": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-seven.webp",
      "sha256": "620f885236686aabb7b839e40efc4111a176c7567737247926afc00ebcd1d742"
    },
    "tarot.swords-eight": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-eight.webp",
      "sha256": "d0739c5eece20100cf43d627b783de8f75ce98e94922c5a640553509565bcd37"
    },
    "tarot.swords-nine": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-nine.webp",
      "sha256": "57ff124d4455bc57edb7763e28624ef6bff0ad87d11b403321285df3b3a9ec66"
    },
    "tarot.swords-ten": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-ten.webp",
      "sha256": "db9d042aeb0a55634a380b8e2fdf29b10aa9a7ec15ee98bb64d6b349cb4f69a1"
    },
    "tarot.swords-page": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-page.webp",
      "sha256": "b4e9943b125876591f41fb9e687c29d47e45ddccd65106537681586973861e5f"
    },
    "tarot.swords-knight": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-knight.webp",
      "sha256": "89a02c794da456edddafd7dfb92d65006872fff26cfcbc6040b01d87c657d883"
    },
    "tarot.swords-queen": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-queen.webp",
      "sha256": "d7e0e0615e24901631039c0ae48ba1ad2d96316da2b9f669ab8a8d42b93db9b9"
    },
    "tarot.swords-king": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/swords-king.webp",
      "sha256": "f45302afd85d6684ea20799c81ae74bc26349b361133401d73c09de7f2513799"
    },
    "tarot.pentacles-ace": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-ace.webp",
      "sha256": "62f72bd737576b95f1fd8a23274de5b6c7f2d01c3487ddf8d269afef88f9d171"
    },
    "tarot.pentacles-two": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-two.webp",
      "sha256": "d2531c1cf21abd342f065406ff23dd320b95812fc6e4fbc00a163285af752865"
    },
    "tarot.pentacles-three": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-three.webp",
      "sha256": "dfbe5c13f13ad789cb1f89d465812bd452892acf669ca05f8156e12536116b7c"
    },
    "tarot.pentacles-four": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-four.webp",
      "sha256": "7a70acf2cd54b54cbbad9b4a6614b140a4d2d8f15a4746b707ec55db04e7edf2"
    },
    "tarot.pentacles-five": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-five.webp",
      "sha256": "22e79b7866a9f4f4c51fbde5f176ca8bc58a88fc1c3323d5f8b15bba8100a3ea"
    },
    "tarot.pentacles-six": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-six.webp",
      "sha256": "e969210d992905d1d31982d921754f785d8505607ee15329c8126d38d05c42dc"
    },
    "tarot.pentacles-seven": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-seven.webp",
      "sha256": "468613916cfd1cb14deea0980881d7aa564474fccb271c90cea7b4646224dfa0"
    },
    "tarot.pentacles-eight": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-eight.webp",
      "sha256": "fb18d873f8fcd93726f92464c1813e22eac3eed34968fbc7556fdc78ba7a0457"
    },
    "tarot.pentacles-nine": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-nine.webp",
      "sha256": "b8fb371bf5e140d6954bd31fe493787d20910360bcd76cdc26c9839da3f9940a"
    },
    "tarot.pentacles-ten": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-ten.webp",
      "sha256": "e0a86b7b3ef8b620848193a05cde2c1df69cbeddcf523ee9f9f81c83469c396b"
    },
    "tarot.pentacles-page": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-page.webp",
      "sha256": "3ea7b4cc14d26f8ec8d7c4877776d211f8d46f3cd06585dfc0d21662b0324af3"
    },
    "tarot.pentacles-knight": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-knight.webp",
      "sha256": "6ce2bb8f491d571a51033d98ee5ee582e502c6688298ebe146a74290352a702d"
    },
    "tarot.pentacles-queen": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-queen.webp",
      "sha256": "26c36851b4120fba2ab94ba15a94a586930399400ef70b3a56fb623f81659512"
    },
    "tarot.pentacles-king": {
      "asset": "/images/holistic-house/coach-cards/published/rws1909/pentacles-king.webp",
      "sha256": "eb3707b35fc21c699e5192b9e5f3c4248490f08bfad745e8bee2c9d7bae43e59"
    }
  }
}$deck$::jsonb,true,false,3);
