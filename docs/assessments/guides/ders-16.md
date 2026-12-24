# Трудности регуляции эмоций — DERS-16 / Difficulties in Emotion Regulation Scale — DERS-16

**Instrument ID:** `ders-16` · **Version:** `v1` · **Questions:** 16 · **Time:** ~4 min

## Что исследует тест / What this test explores

**RU:** Как часто возникают трудности с пониманием и принятием эмоций, действиями ради целей, контролем поведения и доступными способами совладания. Ответы касаются обычной частоты; фиксированный период «за неделю» или «за месяц» не добавляется.

**EN:** Usual frequency of reported difficulties understanding and accepting emotions, pursuing goals, controlling behavior, and accessing emotion-regulation strategies. There is no fixed recall window. Higher scores describe greater reported difficulty, not a diagnosis or a personal defect.

**Editions:** English `published-table-en-visted2023-v1`; Russian `hh-ru-editorial-20261214-v1-unvalidated`. Русский текст — редакционный перевод Holistic House без проведённой психометрической валидизации. / The Russian text is an editorial translation without psychometric validation. Its definition pins the exact English source edition.

## Шкалы, наблюдение и добровольная работа / Scales, monitoring and optional practice

Each response is an integer from 1 to 5: almost never (0–10%), sometimes (11–35%), about half the time (36–65%), most of the time (66–90%), almost always (91–100%). There are no reversed items. All 16 responses are required; there is no imputation or prorating. / Каждый ответ оценивается от 1 до 5; обратных пунктов нет. Для расчёта нужны все 16 ответов, без замены пропусков или пересчёта неполной формы.

| Шкала / scale | Scale ID | Пункты / items | Диапазон / range |
| --- | --- | --- | --- |
| Общие трудности / Overall difficulties | `state.ders16.total` | 1–16 | 16–80 |
| Ясность эмоций / Clarity difficulties | `state.ders16.clarity` | 1, 2 | 2–10 |
| Действия ради целей / Goal-directed difficulties | `state.ders16.goals` | 3, 7, 15 | 3–15 |
| Контроль импульсов / Impulse-control difficulties | `state.ders16.impulse` | 4, 8, 11 | 3–15 |
| Непринятие эмоций / Nonacceptance | `state.ders16.nonacceptance` | 9, 10, 13 | 3–15 |
| Доступ к стратегиям / Limited access to strategies | `state.ders16.strategies` | 5, 6, 12, 14, 16 | 5–25 |

Пять компонентов распределяют те же 16 пунктов; их сумма равна общему баллу. Не прибавляйте общий балл к компонентам. Шкалы Awareness в этой форме нет. / The five components partition the same 16 items and sum to the overall total. Do not add the total to its components. There is no Awareness subscale in DERS-16.

**Как читать значение / interpreting the score:** Все шесть результатов описательные, без клинического порога или процентиля. Компоненты не являются пятью отдельно нормированными тестами. / All six results are descriptive, with no clinical cutoff or percentile. The five components are not independently normed tests.

**Что наблюдать / what to notice:** Рассмотрите один недавний эмоционально трудный эпизод: насколько понятны были чувства, что мешало действовать и какая поддержка помогла. Сравнивайте компоненты с учётом разного числа пунктов, а не по абсолютной сумме. / Consider one recent emotionally difficult situation: how clear the feelings were, what interfered with action, and what support helped. Different component sums contain different numbers of items and should not be ranked by raw total alone.

**Что можно попробовать / one practical step:** Выберите одну добровольную практику: назвать чувство и его телесные признаки; разбить задачу на небольшой шаг; сделать паузу перед импульсивным действием; описать переживание без самообвинения; заранее записать подходящий способ поддержки. / Choose one optional practice: name the feeling and bodily cues; identify a small next action; pause before an impulsive response; describe the emotion without self-blame; or list an accessible source of support. A target score is not prescribed.

## Источники и ограничения / Sources and limitations

- Bjureberg et al. (2016), [development and validation of DERS-16](https://pmc.ncbi.nlm.nih.gov/articles/PMC4882111/), *Journal of Psychopathology and Behavioral Assessment*, 38, 284–296, DOI 10.1007/s10862-015-9514-x. Original DERS: Gratz & Roemer (2004).
- Visted, Solbakken, Mæland et al. (2023), [published English item table and factor allocation, Table 2](https://link.springer.com/content/pdf/10.1007/s10433-023-00775-w.pdf#page=5), *European Journal of Ageing*, 20, 26, DOI 10.1007/s10433-023-00775-w.
- The [article licence statement](https://link.springer.com/article/10.1007/s10433-023-00775-w#rightslink) includes Table 2 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with no separate exclusion on that table. Attribution is to the cited article and original scale authors. Changes: restored original item-number order from the factor-grouped table, editorial online instruction, and editorial Russian translation. No English item content was changed.

The original brief-scale study primarily supports the overall total. Factor structure and component reliability vary by population. Findings from older Norwegian adults in Visted et al. do not validate this Russian translation or supply Russian norms. Reuse of the licensed item table is not a claim to an unpublished official Russian adaptation or an unrelated proprietary manual. Exact definitions and source-file hash: `data/assessments/native-ders-sixteen-v1.mjs`.
