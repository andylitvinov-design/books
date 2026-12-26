# Трёхпунктная шкала одиночества / Three-Item Loneliness Scale

**Instrument ID:** `three-item-loneliness` · **Version:** `v1` · **Questions:** 3 · **Time:** ~1 min

## Что исследует тест / What this test explores

**RU:** Частоту субъективного чувства нехватки общения, исключённости и изоляции. Это редакция ONS для взрослых с тремя вариантами ответа, а не четырёхпунктная шкала и не подсчёт числа социальных контактов. В оригинальных вопросах нет фиксированного периода воспоминаний; при заполнении не добавляется условие «за неделю» или «за месяц».

**EN:** Frequency of feeling a lack of companionship, left out, and isolated. This is the ONS adult three-point response edition of the Hughes et al. Three-Item Loneliness Scale. The source wording does not specify a recall period. A fourth direct loneliness question, used separately in ONS surveys, is not included in this score.

**Editions:** English `ons-adult-en-2018-v1`; Russian `hh-ru-editorial-20261214-v1-unvalidated`. Русская форма — редакционный перевод Holistic House, психометрическая валидизация которого не проводилась. / The Russian form is an editorial translation, not a validated Russian adaptation. Each language has its own immutable definition and content hash; the Russian definition pins the exact English source.

## Шкалы, наблюдение и добровольная работа / Scales, monitoring and optional practice

### Частота чувства одиночества / Frequency of feelings of loneliness

- **Scale ID:** `state.loneliness.three_item_total`
- **Расчёт / scoring:** Сумма трёх ответов от 1 до 3, диапазон 3–9, без обратных пунктов. / Sum of three responses from 1 to 3; range 3–9; no reversed items.
- **Якоря / anchors:** «Почти никогда или никогда», «Иногда», «Часто» / “Hardly ever or never”, “Some of the time”, “Often”.
- **Как читать значение / interpreting the score:** Большее значение описывает более частые указанные переживания. Нет универсального порога одиночества, диагноза или процентиля. / A higher score describes more frequent reported feelings. It is not a diagnosis, population percentile, or universally accepted loneliness threshold.
- **Что наблюдать / what to notice:** Какое общение помогает почувствовать связь; чем уединение по выбору отличается от нежелательной изоляции. / Notice which kinds of contact feel connecting and distinguish chosen time alone from unwanted isolation.
- **Что можно попробовать / one practical step:** Выберите один комфортный способ контакта с человеком, с которым вам достаточно безопасно общаться; не ставьте целью определённый балл. / Choose one comfortable way to connect with someone you feel sufficiently safe with; a particular score is not a required goal.

Все три ответа нужны для расчёта. Пропуск не заменяется нулём; весь опросник можно не проходить. Для наблюдения за изменениями сравнивайте совместимые редакции и условия. / All three integer responses are required. Missing responses are not scored as zero, and the whole form may be skipped. Compare compatible editions and circumstances over time.

## Источники и ограничения / Sources and limitations

- Hughes, Waite, Hawkley & Cacioppo (2004), [original study](https://pmc.ncbi.nlm.nih.gov/articles/PMC2394670/), *Research on Aging*, 26(6), 655–672, DOI 10.1177/0164027504268574.
- ONS, [guidance and exact adult three-point wording](https://www.ons.gov.uk/peoplepopulationandcommunity/wellbeing/methodologies/measuringlonelinessguidanceforuseofthenationalindicatorsonsurveys). The 2025 name correction is applied: Three-Item Loneliness Scale.
- CMU Common Cold Project [copyright and edition information](https://www.cmu.edu/common-cold-project/measures-by-study/psychological-and-social-constructs/social-relationships-loneliness-measures/loneliness.html) identifies the short scale as not copyrighted. The four-point PCS3 edition described there is not the response edition implemented here.
- Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/), Office for National Statistics. Items and anchors follow ONS; the introduction and Russian translation are editorial. This does not imply ONS endorsement.

English source-study findings do not validate every population, delivery mode, this product, or the Russian translation. Saved reports remain descriptive in both display languages. Exact scoring definitions: `data/assessments/native-loneliness-three-v1.mjs`.
