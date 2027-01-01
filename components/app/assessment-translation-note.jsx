import styles from './assessment-translation-note.module.css'

const COPY = {
  ru: { translation: 'Перевод Holistic House', methodology: 'Сведения о методике', limitation: 'Независимая психометрическая валидация данной языковой версии не подтверждена.' },
  en: { translation: 'Translation by Holistic House', methodology: 'About this version', limitation: 'Independent psychometric validation of this language version has not been established.' },
  es: { translation: 'Traducción de Holistic House', methodology: 'Acerca de esta versión', limitation: 'No se ha confirmado la validación psicométrica independiente de esta versión lingüística.' },
}

// Presentation only. Registered wording, language/version pins, scoring and
// evidence stay unchanged. The native disclosure works with touch and keyboard.
export default function AssessmentTranslationNote({ locale, languageNote, noteLocale = locale }) {
  const copy = COPY[locale] || COPY.en
  return <details className={styles.root} data-assessment-translation-note>
    <summary aria-label={copy.translation} title={copy.translation}>*</summary>
    <div className={styles.content}>
      <strong>{copy.translation}</strong>
      <details className={styles.methodology}>
        <summary>{copy.methodology}</summary>
        <p lang={languageNote ? noteLocale : (COPY[locale] ? locale : 'en')}>{languageNote || copy.limitation}</p>
      </details>
    </div>
  </details>
}
