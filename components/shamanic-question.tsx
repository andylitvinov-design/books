"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sparkles } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import type { ShamanicServiceId } from "@/lib/shamanica-personal-catalog";
import { getShamanicServiceHint } from "@/lib/shamanica-service-hints";
import styles from "./shamanic-service.module.css";

const labels = {
  en: { question: "What would you like to ask?", example: "Try a question", submit: "Get a hint", result: "Your hint", privacy: "Your question stays on this device.", placeholder: "Write your question in your own words…" },
  ru: { question: "О чём вы хотите спросить?", example: "Примеры вопросов", submit: "Получить подсказку", result: "Ваша подсказка", privacy: "Вопрос остаётся на вашем устройстве.", placeholder: "Напишите вопрос своими словами…" },
  es: { question: "¿Qué te gustaría preguntar?", example: "Preguntas de ejemplo", submit: "Recibir una sugerencia", result: "Tu sugerencia", privacy: "Tu pregunta se queda en este dispositivo.", placeholder: "Escribe la pregunta con tus propias palabras…" },
};

export function ShamanicQuestion({ locale, service, examples }: {
  locale: PublicLocale;
  service: ShamanicServiceId;
  examples: readonly string[];
}) {
  const t = labels[locale];
  const [question, setQuestion] = useState("");
  const [hint, setHint] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);

  const answer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (hint) answer.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [hint]);

  function edit(value: string) {
    setQuestion(value);
    setHint("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim()) return;
    setHint(getShamanicServiceHint(service, locale, question));
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor="shamanic-question">{t.question}</label>
      <textarea id="shamanic-question" data-shamanic-question ref={input}
        value={question} onChange={event => edit(event.target.value)} rows={3}
        maxLength={500} required aria-describedby="shamanic-privacy" placeholder={t.placeholder} />
      <small id="shamanic-privacy">{t.privacy}</small>
      <div className={styles.examples} role="group" aria-label={t.example}>
        {examples.map(example => <button key={example} type="button" data-shamanic-example
          onClick={() => { edit(example); input.current?.focus(); }}>{example}</button>)}
      </div>
      <button className={styles.submit} type="submit" disabled={!question.trim()}>
        <Sparkles size={17} aria-hidden="true" />{t.submit}
      </button>
      <div role="status" aria-live="polite" aria-atomic="true">
        {hint && <div ref={answer} className={styles.answer} data-shamanic-hint>
          <strong>{t.result}</strong><p>{hint}</p>
        </div>}
      </div>
    </form>
  );
}
