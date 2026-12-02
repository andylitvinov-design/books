import {ChevronDown} from 'lucide-react'
import {antiStressMiniScenario} from '@/lib/coaching/anti-stress-course.mjs'
import covers from './my-coach-program-comparison.module.css'
import styles from './my-coach-greeting-gate.module.css'

const copy = {
  en: {
    minutes: 'min', free: 'Free', preview: 'Session outline',
    availability: 'Voice demo in closed testing',
    description: 'Notice how you feel, choose something that supports you, and try a short grounding practice.'
  },
  ru: {
    minutes: 'мин', free: 'Бесплатно', preview: 'План сессии',
    availability: 'Голосовая демоверсия в закрытом тестировании',
    description: 'Заметь, как ты себя чувствуешь, выбери то, что тебя поддерживает, и попробуй короткую практику опоры.'
  },
  es: {
    minutes: 'min', free: 'Gratis', preview: 'Plan de la sesión',
    availability: 'Demo de voz en prueba cerrada',
    description: 'Observa cómo te sientes, elige algo que te sirva de apoyo y prueba un breve ejercicio de conexión con el presente.'
  }
}

function timeLabel(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

export default function AntiStressMiniPreview({locale,previewRef,nativeVoiceEntry=false}) {
  const t = copy[locale] ?? copy.en
  const scenario = antiStressMiniScenario(locale)
  return <details ref={previewRef} id={previewRef?'coach-anti-stress-mini-preview':undefined} className={styles.miniPreview} data-anti-stress-mini-preview>
    <summary>
      <span className={covers.art} data-art="anti-stress" aria-hidden="true"/>
      <span className={styles.miniCopy}>
        <strong>{scenario.title}</strong>
        <span>{scenario.durationSeconds / 60} {t.minutes} · {t.free}</span>
        <span>{nativeVoiceEntry?({ru:'Gemini Live — проверка при запуске',en:'Gemini Live — verified on start',es:'Gemini Live — comprobación al iniciar'})[locale]||t.availability:t.availability}</span>
      </span>
      <ChevronDown size={20} aria-hidden="true"/>
    </summary>
    <div className={styles.miniOutline}>
      <p>{t.description}</p>
      <ol aria-label={t.preview}>
        {scenario.stages.map(stage => <li key={stage.id}>
          <span>{timeLabel(stage.from)}–{timeLabel(stage.to)}</span> {stage.label}
        </li>)}
      </ol>
    </div>
  </details>
}
