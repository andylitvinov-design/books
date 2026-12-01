import type { PublicLocale } from "./public-locales";
import type { ShamanicServiceId } from "./shamanica-personal-catalog";

type SlideCopy = {
  title: string;
  summary: string;
  description: string;
  action: string;
};

type LandingSlide = {
  id: string;
  shelf: ShamanicServiceId;
  image: string;
  destination: string;
  copy: Record<PublicLocale, SlideCopy>;
};

export const shamanicLandingSlides = [
  {
    id: "taoist-advice",
    shelf: "guidance",
    image: "/videos/holistic-house/film-collection-v3/lake-mist-dawn.jpg",
    destination: "holistic-support#dao-guidance",
    copy: {
      en: {
        title: "AI Taoist Advice", summary: "Ask the I Ching",
        description: "Bring a question about a change in your life. Draw an I Ching hexagram on your device and read the author’s interpretation from the collection.",
        action: "Ask the I Ching",
      },
      ru: {
        title: "Даосский ИИ-советник", summary: "Вопрос к И-Цзин",
        description: "Сформулируйте вопрос о переменах в жизни и вытяните гексаграмму И-Цзин. На вашем устройстве откроется готовое авторское толкование из сборника.",
        action: "Задать вопрос И-Цзин",
      },
      es: {
        title: "Orientación taoísta con IA", summary: "Consulta el I Ching",
        description: "Formula una pregunta sobre un cambio en tu vida. Obtén un hexagrama del I Ching en tu dispositivo y lee su interpretación en la colección del autor.",
        action: "Consultar el I Ching",
      },
    },
  },
  {
    id: "homeopath-advice",
    shelf: "remedies",
    image: "/media/remedies/natrum-muriaticum/message49-1.jpg",
    destination: "shamanica/remedies",
    copy: {
      en: {
        title: "AI Homeopath Advice", summary: "Explore remedy portraits",
        description: "Explore the imagery of psycho-homeopathy. Search the author’s educational archive by keyword on your device, then open a matched portrait to read it in context.",
        action: "Explore remedy portraits",
      },
      ru: {
        title: "ИИ-советник по гомеопатии", summary: "Образы препаратов",
        description: "Познакомьтесь с образами психогомеопатии. Введите ключевые слова и найдите созвучные описания в авторской библиотеке. Поиск работает на вашем устройстве и ведёт к исходным текстам.",
        action: "Изучить образы препаратов",
      },
      es: {
        title: "Orientación homeopática con IA", summary: "Retratos de remedios",
        description: "Descubre las imágenes de la psicohomeopatía. Busca por palabras clave en el archivo educativo del autor desde tu dispositivo y abre el texto original de cada coincidencia.",
        action: "Explorar los retratos",
      },
    },
  },
  {
    id: "live-reading",
    shelf: "mysteries",
    image: "/images/holistic-house/andy-about.png",
    destination: "services/spiritual-reading#spiritual-tao",
    copy: {
      en: {
        title: "Live Reading", summary: "A reading with a person",
        description: "Bring a decision or a question to a practitioner. Choose a personal Taoist or Tarot reading, then contact the practitioner to arrange a time.",
        action: "Request a reading",
      },
      ru: {
        title: "Личное чтение с мастером", summary: "И-Цзин или Таро",
        description: "Какой вопрос хочется обсудить с мастером? Выберите личное даосское чтение или расклад Таро и свяжитесь с мастером, чтобы договориться о встрече.",
        action: "Запросить личное чтение",
      },
      es: {
        title: "Lectura en vivo", summary: "Una sesión personal",
        description: "Lleva una decisión o una pregunta a una sesión personal. Elige una lectura taoísta o de Tarot y contacta con el especialista para acordar una cita.",
        action: "Solicitar una lectura",
      },
    },
  },
  {
    id: "shamanic-artifacts",
    shelf: "rituals",
    image: "/images/holistic-house/hero-olive-incense.webp",
    destination: "#shamanic-artifact-list",
    copy: {
      en: {
        title: "Shamanic Artifacts", summary: "Talismans, Fu and mandalas",
        description: "Choose a symbol for an intention you want to return to. Open the catalogue to explore a personal talisman, a Daoist Fu or a mandala.",
        action: "Explore artifacts",
      },
      ru: {
        title: "Шаманские артефакты", summary: "Талисманы, Фу и мандалы",
        description: "Выберите символ, который будет напоминать о вашем намерении. В каталоге можно рассмотреть личный талисман, даосский Фу и мандалу.",
        action: "Открыть каталог артефактов",
      },
      es: {
        title: "Artefactos chamánicos", summary: "Talismanes, Fu y mandalas",
        description: "Elige un símbolo que te recuerde una intención. En el catálogo puedes explorar un talismán personal, un Fu taoísta o un mandala.",
        action: "Explorar los artefactos",
      },
    },
  },
] as const satisfies readonly LandingSlide[];

export type ShamanicLandingSlide = (typeof shamanicLandingSlides)[number];
