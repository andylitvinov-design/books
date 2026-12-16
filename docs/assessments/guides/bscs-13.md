# Краткая шкала самоконтроля — BSCS-13 / Brief Self-Control Scale — BSCS-13

**Instrument ID:** `bscs-13` · **Version:** `v1` · **Questions:** 13 · **Time:** ~3 min

## Что исследует тест / What this test explores

**RU:** Общие особенности самоконтроля: как человек описывает свои привычки, способность противостоять соблазнам, сосредоточиваться и следовать долгосрочным намерениям. Это описание личностной тенденции, без оценки человека как «хорошего», «плохого» или «недисциплинированного». Фиксированного периода воспоминаний нет.

**EN:** General self-reported tendencies in self-control, including habits, resisting temptation, concentration, and acting toward longer-term intentions. The score describes a trait tendency, not character worth, a diagnosis, or a requirement to increase a score. The instructions concern how the person generally is, with no fixed recall window.

**Editions:** English `published-table-en-torres2024-v1`; Russian `hh-ru-editorial-20261214-v1-unvalidated`. Русская редакция — собственный перевод Holistic House без проведённой психометрической валидизации. / The Russian edition is a separately pinned Holistic House editorial translation without psychometric validation; it is not the published Spanish adaptation or an official Russian adaptation.

## Шкалы, наблюдение и добровольная работа / Scales, monitoring and optional practice

### Общий самоконтроль / General trait self-control

- **Scale ID:** `trait.bscs13.total`
- **Ответы / responses:** Целые значения 1–5, от «Совсем на меня не похоже» до «Очень на меня похоже». Позиции 2–4 остаются числовыми, без придуманных словесных якорей. / Integers 1–5, from “Not at all like me” to “Very much like me”. Intermediate positions 2–4 remain numeric without invented verbal anchors.
- **Прямые пункты / direct items:** 1, 6, 8, 11.
- **Обратные пункты / reversed items:** 2, 3, 4, 5, 7, 9, 10, 12, 13. Вклад равен `6 − ответ`. / Each contributes `6 − response`.
- **Расчёт / scoring:** Одна сумма всех 13 вкладов, диапазон 13–65. / One sum of all 13 keyed contributions, range 13–65. No factor scores or additional total are generated.
- **Как читать значение / interpreting the score:** Большее значение описывает больше сообщаемого самоконтроля. Клинических порогов, процентилей и обязательных целей коррекции нет. / Higher scores describe greater reported self-control. There are no clinical thresholds, percentiles, or mandatory correction goals.
- **Что наблюдать / what to notice:** В каких обстоятельствах следовать выбранному намерению проще, а где мешают усталость, конкурирующие задачи или привычная среда. / Notice which settings make acting on a chosen intention easier and which involve fatigue, competing demands, or habitual cues.
- **Что можно попробовать / one practical step:** Если это полезно, выберите одно изменение условий — например, подготовьте материалы заранее или уберите один отвлекающий сигнал — и посмотрите, помогает ли это вашему намерению. / If useful, change one practical condition, such as preparing needed materials or removing one distraction, and observe whether it supports your intention.

Все 13 ответов нужны для расчёта; пропуски не заменяются нулём и не пересчитываются пропорционально. Весь тест можно пропустить. Сравнение повторов требует совместимой редакции и условий. / All 13 responses are required, without zero substitution or prorating. The whole form may be skipped. Repeated comparisons require compatible editions and conditions.

## Источники, порядок пунктов и ограничения / Sources, item order, and limitations

Original scale: Tangney, J. P., Baumeister, R. F., & Boone, A. L. (2004). *High self-control predicts good adjustment, less pathology, better grades, and interpersonal success.* *Journal of Personality*, 72(2), 271–324. DOI [10.1111/j.0022-3506.2004.00263.x](https://doi.org/10.1111/j.0022-3506.2004.00263.x).

Reproduced English item text: Torres-Marín, J., Gómez-Benito, J., Guerrero, E., Guilera, G., & Barrios, M. (2024). [*Testing the latent structure, factorial equivalence, and external correlates of the brief self-control scale in a community sample of Spanish adults*](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0296719), *PLOS ONE*, 19(2), e0296719, Table 1. Licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [PLOS reuse policy](https://journals.plos.org/plosone/s/licenses-and-copyright) permits credited reuse and adaptation, including commercial use, and requires compatible permissions for third-party material. Table 1 has no separate exclusion.

The 2024 table moves the temptation statement to row 7. This implementation restores conventional BSCS-13 numbering using table rows **7, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13**, preserving every English statement. The conventional order and polarity are also documented in [the independent psychometric study’s Table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC7261631/). Online instructions and Russian wording are editorial changes. This rights decision covers the attributed published table, without declaring every BSCS document public domain or implying author endorsement.

**RU:** Статья 2024 года не подтверждает универсальную однофакторность суммы из 13 пунктов: обе модели с 13 пунктами плохо соответствовали данным испанской выборки, а предпочтение получила сокращённая двухфакторная модель из семи пунктов. Здесь сохранена предусмотренная курсом исходная форма из 13 пунктов с описательной суммой; результаты сокращённой испанской модели и её нормы не переносятся на эту форму или русский перевод.

**EN:** The 2024 study found poor fit for both 13-item models and favored a refined seven-item two-factor model. It supplies the licensed item text and does not establish universal unidimensionality of the 13-item total or validity of the Russian edition. This course retains the originally planned 13-item descriptive total without importing the shortened model’s factors or Spanish reference values.

Exact definitions, source-file hash, item-order map, reverse key, and Russian-to-English source pin: `data/assessments/native-bscs-thirteen-v1.mjs`.
