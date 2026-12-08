import {coachCourseTitle} from '../coaching/course-catalog.mjs'
// Fixed first-party Services offer registry. No external text, identity or AI consent in a URL.
export const TELEGRAM_SERVICE_OPTIONS=Object.freeze({
 "reiki_remote": {
  "service": "reiki",
  "titles": {
   "ru": "Рейки · дистанционная сессия",
   "en": "Reiki · remote session",
   "es": "Reiki · sesión a distancia"
  }
 },
 "reiki_tantra": {
  "service": "general",
  "titles": {
   "ru": "Тантра Рейки · бесплатное введение",
   "en": "Tantra Reiki · free introduction",
   "es": "Tantra Reiki · introducción gratuita"
  }
 },
 "reiki_yggdrasil": {
  "service": "general",
  "titles": {
   "ru": "Рейки Иггдрасиль · обучение",
   "en": "Reiki Yggdrasil · learning",
   "es": "Reiki Yggdrasil · formación"
  }
 },
 "browse_tests": {
  "service": "general",
  "titles": {
   "ru": "Тесты самочувствия",
   "en": "Wellbeing self-checks",
   "es": "Pruebas de bienestar"
  }
 },
 "browse_situation": {
  "service": "general",
  "titles": {
   "ru": "Письменный разбор ситуации",
   "en": "Written situation review",
   "es": "Revisión escrita de la situación"
  }
 },
 "browse_wuxing": {
  "service": "general",
  "titles": {
   "ru": "Профиль ресурсов У-Син",
   "en": "Wu Xing resource profile",
   "es": "Perfil de recursos Wu Xing"
  }
 },
 "reading_iching": {
  "service": "general",
  "titles": {
   "ru": "Бесплатная подсказка И-Цзин",
   "en": "Free I Ching reflection",
   "es": "Reflexión I Ching gratuita"
  }
 },
 "reading_tao": {
  "service": "general",
  "titles": {
   "ru": "Даосское чтение с мастером",
   "en": "Taoist reading with a master",
   "es": "Lectura taoísta con un maestro"
  }
 },
 "reading_tarot": {
  "service": "general",
  "titles": {
   "ru": "Таро · персональное чтение",
   "en": "Tarot · personal reading",
   "es": "Tarot · lectura personal"
  }
 },
 "consultation_free": {
  "service": "general",
  "titles": {
   "ru": "Бесплатный письменный разбор",
   "en": "Free written review",
   "es": "Revisión escrita gratuita"
  }
 },
 "consultation_express": {
  "service": "coaching",
  "titles": {
   "ru": "Экспресс-сессия · 30 минут",
   "en": "Express session · 30 minutes",
   "es": "Sesión exprés · 30 minutos"
  }
 },
 "consultation_full": {
  "service": "coaching",
  "titles": {
   "ru": "Личная сессия · 60 минут",
   "en": "Personal session · 60 minutes",
   "es": "Sesión personal · 60 minutos"
  }
 },
 "services_imagery": {
  "service": "coaching",
  "titles": {
   "ru": "Отношения · образная психотерапия",
   "en": "Relationships · guided imagery",
   "es": "Relaciones · imágenes guiadas"
  }
 },
 "services_constellations": {
  "service": "constellations",
  "titles": {
   "ru": "Семейные и системные расстановки",
   "en": "Family & systemic constellations",
   "es": "Constelaciones familiares y sistémicas"
  }
 },
 "services_business": {
  "service": "business",
  "titles": {
   "ru": "Бизнес-расстановки и командные роли",
   "en": "Business constellations & team roles",
   "es": "Constelaciones empresariales y roles"
  }
 },
 "video_intention": {
  "service": "general",
  "titles": {
   "ru": "Видео-настрой",
   "en": "Video intention",
   "es": "Vídeo de intención"
  }
 },
 "video_meditation": {
  "service": "general",
  "titles": {
   "ru": "Видео-медитация",
   "en": "Video meditation",
   "es": "Vídeo meditación"
  }
 },
 "video_message": {
  "service": "general",
  "titles": {
   "ru": "Персональное видео-послание",
   "en": "Personal video message",
   "es": "Vídeo mensaje personal"
  }
 },
 "courses_opora": {
  "service": "general",
  "titles": {
   "ru": coachCourseTitle('anti-stress-skills', 'ru'),
   "en": coachCourseTitle('anti-stress-skills', 'en'),
   "es": coachCourseTitle('anti-stress-skills', 'es')
  }
 },
 "courses_practitioner": {
  "service": "general",
  "titles": {
   "ru": "Бесплатный курс практикующего Рейки",
   "en": "Free Reiki Practitioner Course",
   "es": "Curso gratuito de Reiki"
  }
 },
 "courses_meditations": {
  "service": "general",
  "titles": {
   "ru": "Медитации и практики",
   "en": "Meditations & practices",
   "es": "Meditaciones y prácticas"
  }
 },
 "courses_personal-video": {
  "service": "general",
  "titles": {
   "ru": "Персональное видео",
   "en": "Personal video",
   "es": "Vídeo personal"
  }
 },
 "courses_yggdrasil": {
  "service": "general",
  "titles": {
   "ru": "Обучение Рейки Иггдрасиль",
   "en": "Reiki Yggdrasil training",
   "es": "Formación Reiki Yggdrasil"
  }
 },
 "coach_diagnostic": {
  "service": "general",
  "titles": {
   "ru": "Бесплатная коучинг-анкета",
   "en": "Free coaching intake",
   "es": "Formulario gratuito de coaching"
  }
 },
 "coach_ai": {
  "service": "general",
  "titles": {
   "ru": "Диалог с ИИ-коучем",
   "en": "Dialogue with AI coach",
   "es": "Diálogo con coach IA"
  }
 },
 "coach_human": {
  "service": "coaching",
  "titles": {
   "ru": "Личная сессия с коучем",
   "en": "Personal coaching session",
   "es": "Sesión con coach personal"
  }
 },
 "magical_wellbeing": {
  "service": "general",
  "titles": {
   "ru": "Мандала · самочувствие",
   "en": "Mandala · wellbeing",
   "es": "Mandala · bienestar"
  }
 },
 "magical_money": {
  "service": "general",
  "titles": {
   "ru": "Мандала · денежная тема",
   "en": "Mandala · money theme",
   "es": "Mandala · tema de dinero"
  }
 },
 "magical_talisman": {
  "service": "general",
  "titles": {
   "ru": "Персональный талисман",
   "en": "Personal talisman",
   "es": "Talismán personal"
  }
 },
 "homeopathy_free": {
  "service": "general",
  "titles": {
   "ru": "Бесплатный разбор ситуации",
   "en": "Free situation review",
   "es": "Revisión gratuita de situación"
  }
 },
 "homeopathy_express": {
  "service": "homeopathy",
  "titles": {
   "ru": "Алхимия души · экспресс",
   "en": "Alchemy of the Soul · express",
   "es": "Alquimia del Alma · exprés"
  }
 },
 "homeopathy_full": {
  "service": "homeopathy",
  "titles": {
   "ru": "Алхимия души · полная сессия",
   "en": "Alchemy of the Soul · full session",
   "es": "Alquimia del Alma · sesión completa"
  }
 },
 "business_review": {"service":"general","titles":{"ru":"Разбор деловой ситуации","en":"Business situation review","es":"Revisión de situación empresarial"}},
 "business_consult": {"service":"business","titles":{"ru":"Бизнес-консультация","en":"Business consultation","es":"Consulta empresarial"}},
 "business_team": {"service":"business","titles":{"ru":"Команды и бизнес-расстановки","en":"Teams & business constellations","es":"Equipos y constelaciones empresariales"}},
 "personal_express_review": {
  "service":"general", "businessServiceKey":"personal_review",
  "scenario":"express_review", "type":"written_review", "channels":["telegram_business"],
  "sourcePath":"/services", "format":"written",
  "price":{"kind":"free","amount":0,"currency":null,"labels":{"ru":"Бесплатно","en":"Free","es":"Gratis"}},
  "titles":{"ru":"Экспресс-диагностика","en":"Express review","es":"Revisión exprés"}
 },
 "personal_extended_review": {
  "service":"general", "businessServiceKey":"personal_review",
  "scenario":"extended_review", "type":"remote_photo_review", "channels":["telegram_business"],
  "sourcePath":"/services", "format":"remote_photo",
  "price":{"kind":"quote","amount":null,"currency":null,"labels":{"ru":"По запросу","en":"Price on request","es":"Precio a consultar"}},
  "titles":{"ru":"Расширенная диагностика","en":"Extended review","es":"Revisión ampliada"}
 },
});
export function telegramServiceOption(id,locale='en'){
 if(!['ru','en','es'].includes(locale)||typeof id!=='string'||
   !/^[a-z]+(?:_[a-z0-9-]+)+$/.test(id)||!Object.hasOwn(TELEGRAM_SERVICE_OPTIONS,id))return null;
 const row=TELEGRAM_SERVICE_OPTIONS[id];
 return {id,locale,title:row.titles[locale],...row};
}
export function telegramServiceOptionStart(text){
 const m=/^\/start(?:@[A-Za-z0-9_]{5,32})?\s+hhitem_([a-z]+(?:_[a-z0-9-]+)+)_(ru|en|es)$/i.exec(String(text||'').trim());
 const offer=m&&telegramServiceOption(m[1].toLowerCase(),m[2].toLowerCase());
 if(offer&&offer.channels&&!offer.channels.includes('telegram_bot'))return null;
 return offer?{service:offer.service,locale:offer.locale,offerId:offer.id}:null;
}
/** A native HTTPS Telegram app link avoids an intermediary 307 on iOS/in-app browsers.
 * The public allowlist is authoritative: arbitrary client-supplied offer ids never
 * produce a Telegram URL. Telegram still requires an explicit Start and consent.
 */
export function telegramServiceOptionDirectBotUrl(id,locale){
 const option=telegramServiceOption(id,locale);
 return option&&(!option.channels||option.channels.includes('telegram_bot'))
  ?'https://t.me/holistichouse_bot?start=hhitem_'+option.id+'_'+option.locale:null;
}
export function telegramServiceOptionRequestUrl(id,locale){
 const option=telegramServiceOption(id,locale);
 return option&&(!option.channels||option.channels.includes('telegram_bot'))
  ?'/api/public/telegram-option-entry?offer='+id+'&locale='+locale:null;
}
