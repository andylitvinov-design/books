import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = name => readFileSync(new URL('../components/app/' + name, import.meta.url), 'utf8')

test('a localized native star disclosure keeps translation provenance and methodology accessible', () => {
  const ui = read('assessment-translation-note.jsx')
  for (const copy of ['Перевод Holistic House','Translation by Holistic House','Traducción de Holistic House']) assert.ok(ui.includes(copy))
  assert.ok(ui.includes('<details className={styles.root} data-assessment-translation-note>'))
  assert.ok(ui.includes('<summary aria-label={copy.translation} title={copy.translation}>*</summary>'))
  assert.ok(ui.includes('<details className={styles.methodology}>'))
  assert.ok(ui.includes('{languageNote || copy.limitation}'))
  assert.ok(!ui.includes('defaultOpen'))
  const css = read('assessment-translation-note.module.css')
  assert.ok(css.includes(':focus-visible'))
  assert.ok(css.includes('min-height: 28px'))
})

test('shared questionnaire runner and course intro replace unconditional caveats, not instrument or safety text', () => {
  const runner = read('app-workspace.jsx')
  assert.ok(runner.includes("def.source?.translationStatus==='hh-forward-translation-unvalidated'&&<AssessmentTranslationNote"))
  assert.ok(runner.includes('languageNote={def.source.languageNote} noteLocale={def.instrumentLocale}'))
  const inlineNote = '<p className="hh-fine" lang={def.instrumentLocale}>{def.source.languageNote}</p>'
  assert.equal(runner.split(inlineNote).length, 2)
  assert.ok(runner.includes('compactCompletion&&translated&&' + inlineNote))
  assert.ok(runner.includes('{hasTraumaAdministration(def) && <p lang="en">{def.safetyText}</p>}'))
  assert.ok(runner.includes('{!completionOnly&&def.instructions'))
  const intro = read('personality-v13-lesson-player.jsx')
  assert.ok(intro.includes("pin?.translationVersion.includes('unvalidated')&&<AssessmentTranslationNote"))
  assert.ok(!intro.includes('<small>{intro.unvalidated}</small>'))
  assert.ok(intro.includes("next.slot.definitionKey==='phq-9'"))
})

test('course enrollment and passports use the same disclosure while report methodology retains evidence', () => {
  assert.ok(read('personality-v16-russian-hub.jsx').includes('<AssessmentTranslationNote locale="ru"'))
  assert.ok(read('personality-v16-passports.jsx').includes("r.translationVersion.includes('unvalidated')&&<AssessmentTranslationNote"))
  const report = read('compact-assessment-report.jsx')
  assert.ok(report.includes('data-assessment-methodology'))
  assert.ok(report.includes('data-assessment-language-caveat'))
})
