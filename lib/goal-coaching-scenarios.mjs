import {EGYPTIAN_GOAL_PROGRAM} from './egyptian-goal-program.mjs';
const egyptianScenario=(locale,label)=>{
 const program=EGYPTIAN_GOAL_PROGRAM[locale];
 return [label,program.title,program.intro,...program.methodology.map(([,text])=>text)];
};
// Public descriptions. Only the Egyptian entry also has an existing eight-session syllabus.
export const GOAL_COACHING_SCENARIOS = [
 {
  id:'egyptian',
  ru:egyptianScenario('ru','Египетская традиция'),
  en:egyptianScenario('en','Egyptian tradition'),
  es:egyptianScenario('es','Tradición egipcia'),
 },
 {
  id:'spirit-kings',
  ru:['Короли Духов','Короли Духов',
   'Интенсивная программа энергетических практик: серия ритуалов и работа с образами Повелителей Духов.',
   'В центре программы — конкретная ситуация или запрос: личный, деловой или на пересечении двух сфер.'],
  en:['Spirit Kings','Spirit Kings',
   'An intensive program of energy practices built around a series of rituals and work with the figures of the Spirit Kings.',
   'The program focuses on a specific situation or question in your personal life, work or both.'],
  es:['Reyes de los Espíritus','Reyes de los Espíritus',
   'Un programa intensivo de prácticas energéticas basado en una serie de rituales y en el trabajo con las figuras de los Reyes de los Espíritus.',
   'Se centra en una situación o una pregunta concreta, ya sea personal, profesional o de ambos ámbitos.'],
 },
 {
  id:'sephirotic',
  ru:['Сефиротика','Сефиротическая коррекция',
   'Преимущество этого подхода — детализация. Роспись мандал и работа с глифами арканов помогают выделить конкретные параметры цели и сосредоточиться на них.',
   'Подходит тем, кто хочет надолго сохранить фокус на важных аспектах жизни или деятельности. Мандалы и глифы служат инструментами фиксации этого фокуса.'],
  en:['Sephirotic','Sephirotic Correction',
   'The strength of this approach is its detail. Painting mandalas and working with Arcana glyphs help you focus on specific aspects of a goal.',
   'For those who want to sustain attention on important areas of life or work. Mandalas and glyphs serve as symbols that help you hold that focus over time.'],
  es:['Sefirótica','Corrección sefirótica',
   'La ventaja de este enfoque es su nivel de detalle. Pintar mandalas y trabajar con los glifos de los arcanos ayuda a enfocar aspectos concretos de una meta.',
   'Para quienes desean mantener la atención en ámbitos importantes de su vida o trabajo. Los mandalas y los glifos sirven como símbolos para sostener ese enfoque a largo plazo.'],
 },
 {
  id:'norse-runes',
  ru:['Руны','Поддержка скандинавских рун',
   'Программа преодоления препятствий. Для задач, к которым нужно двигаться, даже когда на пути много сопротивления.',
   'В этой традиции руны формируют свой Договор: как стрела, он помогает удерживать чёткое направление к выбранной цели.'],
  en:['Norse runes','Support from the Norse Runes',
   'A program for overcoming obstacles, for when a goal is worth pursuing even if there is resistance along the way.',
   'In this tradition the runes form a Covenant: like an arrow, it symbolizes a clear direction toward the goal you have chosen.'],
  es:['Runas nórdicas','Apoyo de las runas nórdicas',
   'Un programa para afrontar obstáculos cuando vale la pena seguir hacia una meta, incluso si encuentras resistencia.',
   'En esta tradición las runas forman un Pacto: como una flecha, simboliza una dirección clara hacia la meta elegida.'],
 },
 {
  id:'elegua',
  ru:['Элегуа','Работа с каналом Элегуа в парадигме АКТ',
   'Для ситуаций, где нужны неожиданные решения и смелые, яркие возможности. Когда привычные способы уже испробованы и пора искать парадоксальный подход.',
   'Элегуа открывает двери. За ними начинается новый мир.'],
  en:['Elegua','Working with the Elegua Channel in the AKT Paradigm',
   'For situations that call for unexpected solutions and bold possibilities, when you have tried the familiar options and need a different approach.',
   'Elegua opens doors. Beyond them, a new world begins.'],
  es:['Eleguá','Trabajo con el canal de Eleguá en el paradigma AKT',
   'Para situaciones que piden soluciones inesperadas y posibilidades audaces, cuando ya has probado las opciones habituales y necesitas otro enfoque.',
   'Eleguá abre puertas. Detrás de ellas comienza un mundo nuevo.'],
 },
]
export const GOAL_COACHING_FRAMING = {
 ru:'Символические практики в рамках авторского коучинга, без гарантии внешнего результата.',
 en:'Symbolic practices in an authored coaching program; external outcomes are not guaranteed.',
 es:'Prácticas simbólicas de un programa de coaching de autor, sin resultados externos garantizados.',
}
