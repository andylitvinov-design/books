"use client";

import {useState} from "react";
import type {FormEvent} from "react";
import {ArrowRight, CalendarCheck, CheckCircle2, ClipboardCopy} from "lucide-react";
import {MandatoryMessengerActions} from "@/components/mandatory-messenger-actions";
import {whatsappEnquiryUrl} from "@/lib/whatsapp-enquiry";
import {telegramBusinessServiceTitle,telegramServiceRequestUrl} from "@/lib/assist/telegram-business-request.mjs";
import type {PublicLocale} from "@/lib/public-locales";
import styles from "./page.module.css";

const copy = {
  en:{title:"Book the business program",subtitle:"Eight sessions · individual work",intro:"Tell Andrey what you want to achieve and when it is convenient to meet. Agree on the schedule and terms in a messenger.",name:"Your name",goal:"Your business goal",placeholder:"What would you like to develop or change?",format:"Meeting format",formats:["To be discussed","Online","In person"],availability:"Preferred day, time and time zone (optional)",timePlaceholder:"e.g. Tuesday afternoon, Toronto time",prepare:"Prepare my request",request:"I would like to discuss joining the 8-session business program.",preview:"Your prepared request",copy:"Copy request",copied:"Copied",copyFallback:"Select and copy the request above.",telegram:"For Telegram, copy your request and paste it into the chat. WhatsApp opens with your prepared text.",edit:"You can edit the fields before sending.",note:"Please avoid confidential business or medical information. Send the message in your chosen app; a date and payment are not confirmed yet."},
  ru:{title:"Записаться на бизнес-программу",subtitle:"8 сессий · индивидуальная работа",intro:"Расскажите Андрею о своей цели и удобном времени. Согласуйте график и условия в мессенджере.",name:"Ваше имя",goal:"Ваша бизнес-цель",placeholder:"Что вы хотите развить или изменить?",format:"Формат встречи",formats:["Обсудим","Онлайн","Лично"],availability:"Удобный день, время и часовой пояс (необязательно)",timePlaceholder:"Например, вторник после обеда, Торонто",prepare:"Подготовить заявку",request:"Хочу обсудить запись на бизнес-программу из 8 сессий.",preview:"Ваша заявка",copy:"Скопировать заявку",copied:"Скопировано",copyFallback:"Выделите и скопируйте текст заявки выше.",telegram:"Для Telegram скопируйте заявку и вставьте её в чат. В WhatsApp откроется готовый текст.",edit:"Перед отправкой можно изменить заполненные поля.",note:"Не указывайте конфиденциальные деловые или медицинские данные. Отправьте сообщение в выбранном приложении. Дата и оплата пока не подтверждены."},
  es:{title:"Reserva el programa empresarial",subtitle:"8 sesiones · trabajo individual",intro:"Cuéntale a Andrey qué quieres lograr y cuándo te conviene reunirte. Acuerda los horarios y las condiciones por mensajería.",name:"Tu nombre",goal:"Tu objetivo empresarial",placeholder:"¿Qué deseas desarrollar o cambiar?",format:"Modalidad de reunión",formats:["Por acordar","En línea","Presencial"],availability:"Día, hora y zona horaria preferidos (opcional)",timePlaceholder:"p. ej., martes por la tarde, hora de Toronto",prepare:"Preparar mi solicitud",request:"Quisiera hablar sobre la inscripción en el programa empresarial de 8 sesiones.",preview:"Tu solicitud preparada",copy:"Copiar solicitud",copied:"Copiado",copyFallback:"Selecciona y copia el texto de arriba.",telegram:"Para Telegram, copia y pega la solicitud en el chat. WhatsApp abre el mensaje preparado.",edit:"Puedes editar los campos antes de enviar.",note:"No incluyas información comercial confidencial ni médica. Envía el mensaje en la aplicación elegida. La fecha y el pago aún no están confirmados."}
} as const;

export function BusinessGoalBooking({locale}:{locale:PublicLocale}) {
  const t=copy[locale];
  const [prepared,setPrepared]=useState("");
  const [copyStatus,setCopyStatus]=useState("");
  const [invalid,setInvalid]=useState(false);
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const name=String(data.get("name")||"").trim();
    const goal=String(data.get("goal")||"").trim();
    const format=Number(data.get("format"));
    const availability=String(data.get("availability")||"").trim();
    if(!name||!goal){setInvalid(true);return;}
    setPrepared([t.request,t.name+": "+name,t.goal+": "+goal,t.format+": "+(t.formats[format]||t.formats[0]),availability?t.availability+": "+availability:""].filter(Boolean).join("\n"));
    setInvalid(false);setCopyStatus("");
  }
  async function copyRequest(){
    try{await navigator.clipboard.writeText(prepared);setCopyStatus(t.copied);}
    catch{setCopyStatus(t.copyFallback);}
  }
  return <section className={styles.booking} data-business-booking aria-labelledby="business-booking-title">
    <header className={styles.bookingHero}>
      <CalendarCheck size={29} aria-hidden="true"/><p>{t.subtitle}</p><h1 id="business-booking-title">{t.title}</h1>
      <p>{t.intro}</p>
    </header>
    <form method="post" className={styles.bookingForm} data-business-booking-form onSubmit={submit} onChange={()=>{setPrepared("");setCopyStatus("");setInvalid(false);}}>
      <label>{t.name}<input name="name" required autoComplete="name" maxLength={60} data-business-booking-field="name"/></label>
      <label>{t.goal}<textarea name="goal" required rows={3} maxLength={220} placeholder={t.placeholder} data-business-booking-field="goal"/></label>
      <label>{t.format}<select name="format" defaultValue="0" data-business-booking-field="format">
        {t.formats.map((value,index)=><option key={value} value={index}>{value}</option>)}
      </select></label>
      <label>{t.availability}<input name="availability" maxLength={75} placeholder={t.timePlaceholder} data-business-booking-field="availability"/></label>
      <p className={styles.bookingNote}>{t.note}</p>
      {invalid&&<p role="alert">{t.name} · {t.goal}</p>}
      <button type="submit" className={styles.bookingSubmit} data-business-prepare-request>{t.prepare}<ArrowRight size={19} aria-hidden="true"/></button>
    </form>
    {prepared&&<section className={styles.bookingPreview} data-business-booking-preview>
      <h2><CheckCircle2 size={22} aria-hidden="true"/>{t.preview}</h2>
      <textarea aria-label={t.preview} rows={6} readOnly value={prepared} data-business-request-text/>
      <button type="button" className={styles.copyRequest} onClick={copyRequest}><ClipboardCopy size={17} aria-hidden="true"/>{t.copy}</button>
      <p role="status">{copyStatus}</p>
      <p>{t.telegram}</p>
      <MandatoryMessengerActions locale={locale} compact label={t.preview}
        whatsappUrl={whatsappEnquiryUrl({locale,service:telegramBusinessServiceTitle("business",locale) ?? t.title,request:t.request,context:prepared})}
        telegramUrl={telegramServiceRequestUrl("business",locale) ?? undefined}/>
      <p>{t.edit}</p>
    </section>}
  </section>;
}
