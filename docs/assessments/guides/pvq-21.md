# Ценностные приоритеты — ESS8 / PVQ21 / Human Values Scale — ESS8 / PVQ21

**Instrument ID:** `pvq-21` · **Version:** `v1` · **Questions:** 21 · **Time:** ~6 min

## Что исследует тест / What this test explores

**RU:** Относительную значимость десяти базовых ценностей: какие ориентиры получают больший или меньший приоритет в сравнении с вашим общим уровнем ответов. Это краткая портретная методика Шалома Шварца в редакции European Social Survey, Round 8 (2016), раздел H. Она не измеряет нравственность, здоровье, успешность, качество отношений или соответствие «правильному» типу личности. Период «за неделю» или «за месяц» не добавляется.

**EN:** The relative importance of ten basic values: which orientations receive greater or lesser priority compared with your own overall response level. This is Shalom Schwartz’s brief portrait measure in the European Social Survey, Round 8 (2016), Section H edition. It does not measure moral worth, health, success, relationship quality or conformity to a preferred personality type. There is no added past-week or past-month recall window.

**Editions:** English `ess8-en-H1-H2-paired-display-20261214-v1`; Russian `ess8-ru-CESSI2016-H1-H2-paired-display-20261214-v1`. Русские формулировки взяты из опубликованной анкеты ESS8, подготовленной ЦЕССИ в 2016 году. Это не новый редакционный перевод пунктов. Совместная цифровая подача двух исходных грамматических форм отдельно не валидирована. / Russian wording comes from the published ESS8 national questionnaire prepared by CESSI in 2016, rather than a new editorial item translation. The combined digital display of the two original grammatical forms has not been independently validated.

## Как отвечать / How to answer

Каждое описание показано в двух исходных формах H1/H2 с короткими пометками «Он» и «Она». Читайте удобную для вас форму и выбирайте **один ответ на описание**. Это 21 вопрос, а не 42. Пол участника не запрашивается и не определяется автоматически; дополнительного вопроса для выбора формы нет. Инструкция для интервьюера переработана для самостоятельного заполнения. / Each portrait displays both original H1/H2 forms with short “He/him” and “She/her” labels. Read whichever form is comfortable and give **one answer per portrait**. There are 21 questions, not 42. The participant’s gender is neither requested nor inferred; there is no extra branching question. Interviewer instructions have been adapted for self-completion.

| Код / Code | Русская опора из ESS8 / Russian ESS8 anchor | English ESS8 anchor |
| --- | --- | --- |
| 1 | Очень похож на меня | Very much like me |
| 2 | В значительной степени похож на меня | Like me |
| 3 | Немного похож на меня | Somewhat like me |
| 4 | Совсем чуть-чуть похож на меня | A little like me |
| 5 | Не похож на меня | Not like me |
| 6 | Совсем не похож на меня | Not like me at all |

Для расчёта необходимы все 21 ответа целыми числами от 1 до 6. Исходные служебные коды интервьюера 7 («отказ») и 8 («затрудняюсь ответить») обозначают пропуск: они не являются баллами, не разворачиваются и не заменяются средним. Можно прекратить заполнение; неполная форма не получает профиль. / Scoring requires all 21 integer responses from 1 to 6. Original interviewer codes 7 (refusal) and 8 (do not know) are missing responses, not scores. They are never recoded or replaced with an average. Participants may stop; an incomplete form does not receive a profile.

## Шкалы, наблюдение и добровольная работа / Scales, monitoring and optional practice

### Ключ и расчёт / Key and scoring

Все ответы сначала разворачиваются одинаково: **значимость = 7 − исходный ответ**. Это преобразование всей шкалы; отдельного списка обратных пунктов нет. Затем рассчитываются среднее по каждому набору пунктов и личное среднее по всем 21 пунктам. / All response codes are first recoded in the same way: **importance = 7 − raw response**. This is a scale-wide transformation, not a separate reverse-item subset. Calculate the mean of each value’s items and the person’s mean across all 21 items.

**Relative priority / Относительный приоритет = mean(value’s recoded items) − mean(all 21 recoded items).**

Округляется только окончательная разность, до двух десятичных знаков. Средние до вычитания не округляются. Отчёт содержит ровно десять относительных приоритетов; исходные средние остаются данными расчёта, а не десятью дополнительными результатами. Общего балла нет. / Round only the final difference to two decimal places. Do not round component means before subtraction. The report contains exactly ten relative priorities; raw means remain calculation evidence rather than ten additional outcomes. There is no overall score.

| Ценность / Value | Scale ID | Пункты / Items | Достижимый диапазон / Attainable range |
| --- | --- | --- | --- |
| Самостоятельность / Self-direction | `values.pvq21.self_direction` | 1, 11 | −4.52 … +4.52 |
| Стимуляция / Stimulation | `values.pvq21.stimulation` | 6, 15 | −4.52 … +4.52 |
| Гедонизм / Hedonism | `values.pvq21.hedonism` | 10, 21 | −4.52 … +4.52 |
| Достижение / Achievement | `values.pvq21.achievement` | 4, 13 | −4.52 … +4.52 |
| Власть / Power | `values.pvq21.power` | 2, 17 | −4.52 … +4.52 |
| Безопасность / Security | `values.pvq21.security` | 5, 14 | −4.52 … +4.52 |
| Конформность / Conformity | `values.pvq21.conformity` | 7, 16 | −4.52 … +4.52 |
| Традиция / Tradition | `values.pvq21.tradition` | 9, 20 | −4.52 … +4.52 |
| Благожелательность / Benevolence | `values.pvq21.benevolence` | 12, 18 | −4.52 … +4.52 |
| Универсализм / Universalism | `values.pvq21.universalism` | 3, 8, 19 | −4.29 … +4.29 |

Диапазоны следуют из формулы, а не из популяционных норм. С учётом округления у двухпунктовой ценности 363 достижимых значения, у трёхпунктового универсализма — 181. Это не непрерывная сетка с шагом 0.01: например, 0.01 недостижимо. Программа и компилятор отчётов используют одинаковое точное множество. / These ranges follow mathematically from the formula, not from population norms. With final rounding, a two-item value has 363 attainable values and three-item universalism has 181. This is not a continuous 0.01-step grid: 0.01 itself is unattainable. The scorer and report compiler use the same exact finite domain.

**Пример / Example:** Если оба ответа по самостоятельности — 1, а остальные 19 ответов — 6, преобразованные значения равны 6, 6 и девятнадцати единицам. Среднее по всем пунктам — 31/21. Самостоятельность: 6 − 31/21 = 4.523809…, в отчёте **4.52**. Остальные девять приоритетов отрицательны, около **−0.48**. Это результат относительного сравнения, а не вывод об отсутствии остальных ценностей. / If both self-direction responses are 1 and the remaining 19 responses are 6, the recoded values are 6, 6 and nineteen ones. The person mean is 31/21. Self-direction is 6 − 31/21 = 4.523809…, reported as **4.52**. The other nine priorities are negative, around **−0.48**. This follows from a relative comparison and does not imply that the other values are absent.

## Как читать результат / How to read the result

- **Выше нуля / Above zero:** относительный приоритет выше вашего среднего по 21 описанию. / The value has higher priority than your mean across the 21 portraits.
- **Ниже нуля / Below zero:** относительный приоритет ниже вашего общего среднего. Это не отрицательная характеристика и не отсутствие ценности. / The priority is below your overall mean. This is neither a negative character judgment nor an absence of the value.
- **Ноль / Zero:** среднее по ценности совпало с личным средним. Одинаковые ответы на все вопросы дают десять нулей при любом выбранном варианте. Такой профиль не доказывает «сбалансированную личность». / The value mean equals the person mean. Uniform answers produce ten zeros at every response category; this does not prove a “balanced personality.”
- **Взаимозависимость / Interdependence:** изменение одного ответа влияет на все десять приоритетов через общий центр. До округления взвешенная по числу пунктов сумма приоритетов равна нулю; обычная невзвешенная сумма десяти приоритетов не обязана быть нулевой. / Changing one response affects all ten priorities through the common mean. Before rounding, the item-count-weighted sum of priorities is zero; the unweighted sum of ten priorities need not be zero.

Нет клинических порогов, категорий «низкая/высокая норма», процентилей, общего «процента хороших ценностей» или требуемого профиля. Отрицательные числа не выделяются как дефициты, положительные — как достижения. Не нужно максимизировать все десять показателей: они используют одно общее среднее. Сходство с описанием не доказывает конкретного поведения в любой ситуации. / There are no clinical cutoffs, low/high norm categories, percentiles, a percentage of good values or a required profile. Negative numbers are not labelled deficits and positive numbers are not labelled achievements. Do not try to maximise all ten scores: they share one centering mean. Resemblance to a portrait does not establish behaviour in every situation.

## Что можно попробовать / Reflection and optional practice

**RU:** Вспомните недавний выбор, в котором сталкивались две важные для вас ценности: например, самостоятельность и безопасность или достижение и забота о близких. Что вы предпочли именно в той ситуации? Какие обстоятельства сделали другой выбор менее подходящим? При желании запишите один небольшой поступок, который помог бы яснее выразить выбранный ориентир. Это повод исследовать свои решения, а не назначение исправить балл. Повторное прохождение не требует клинически заданного интервала; сравнение результатов учитывает язык, редакцию, ситуацию и способ заполнения.

**EN:** Recall a recent decision involving two values that both mattered to you, such as independence and security, or achievement and care for close others. What did you prioritise in that situation? Which circumstances made the alternative less suitable? If useful, identify one small action that would express the chosen orientation more clearly. This is an invitation to understand decisions, not a prescription to fix a score. No clinical retest interval is supplied; comparisons should account for language, edition, context and mode of completion.

## Источники, права и пределы доказательств / Sources, rights and evidence limits

- [ESS Round 8 source questionnaire](https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS8_source_questionnaires.pdf), Section H, H1/H2, pp. 80–87. Original English portraits and response categories.
- [ESS8 Russian Federation questionnaire](https://stessrelpubprodwe.blob.core.windows.net/data/round8/fieldwork/russian_federation/ESS8_questionnaires_RU.pdf), CESSI, document ac16121 (2016), pp. 43–46. Published Russian H1/H2 forms and response categories.
- Schwartz, S. H., Breyer, B., & Danner, D. (2015). [Human Values Scale (ESS), DOI 10.6102/zis234](https://zis.gesis.org/s/skala/Schwartz-Breyer-Danner-Human-Values-Scale-%28ESS%29?lang=en). Author-associated item allocation, 7-minus-response recoding and person-mean centering. This source is used for scoring facts; its own terms are not represented as the questionnaire-reproduction grant.
- Schwartz, S. H. (2003). [A proposal for measuring value orientations across nations](https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS_core_questionnaire_human_values.pdf), ESS core questionnaire development, Chapter 7. Background on the value framework; this does not validate the current combined online presentation.
- [ESS disclaimer and reuse terms](https://www.europeansocialsurvey.org/contact/disclaimer): ESS documentation is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The separate noncommercial licence for survey datasets is not used as the questionnaire licence. No separate exclusion was found in the reproduced ESS8 H pages. This decision concerns the pinned ESS8 documentation edition; it is not blanket clearance of every PVQ version.

**Attribution / Атрибуция:** Adapted from European Social Survey (ESS ERIC), ESS Round 8 source questionnaire (2016), Section H, H1/H2, Shalom H. Schwartz Human Values Scale. Russian national questionnaire: CESSI (Institute for Comparative Social Research), document ac16121 (2016). Holistic House combined online presentation (2026). Questionnaire data, this credited presentation adaptation and the associated adapted guide are shared under CC BY-SA 4.0; this is not a licence statement for unrelated application code. No ESS endorsement is claimed. ESS datasets are freely available through the [ESS Data Portal](https://ess.sikt.no/); no survey participant data are reproduced here.

**Changes / Изменения:** The two source grammatical forms are displayed together with one response. Interviewer instructions are adapted for self-completion. PDF whitespace, footnote numerals and dotted response leaders are removed; a mixed-script accented character in Russian «признáют» is normalized to Cyrillic «призна́ют». Item meaning and response categories are preserved. The separate GESIS noncommercial terms and GVSU CC BY-NC-ND terms for their own instrument packages remain documented in the definition’s rights-conflict note; neither is used as this edition’s reproduction licence.

**Technical source / Точная версия:** `data/assessments/native-pvq21-ess8-v1.mjs` contains the immutable forms, both original strings for every portrait, source-file SHA-256 values and the Russian-to-English provenance pin. `lib/assessments/pvq21-scoring.mjs` implements the centered scores and exact attainable domain. The published Russian wording should not be confused with independent validation of the combined online administration, and ESS population statistics are not imported as individual clinical norms.
