// HH original practical monitoring V2. No standardized scores or employment decisions.
export const VERSION=2;
export const METRICS=[
  {
    "id": "be.energy",
    "moduleId": "m1",
    "title": {
      "ru": "Энергия к концу дня",
      "en": "Energy after work",
      "es": "Energía al terminar"
    },
    "question": {
      "ru": "В сколько рабочих дней после смены у вас оставались силы на обычные личные дела?",
      "en": "On how many workdays did you have energy left for ordinary personal activities after work?",
      "es": "¿En cuántos días de trabajo te quedó energía para tus actividades personales habituales al terminar?"
    },
    "employee": {
      "ru": "Отметить спад энергии и выбрать одну доступную паузу.",
      "en": "Notice an energy dip and choose one feasible break.",
      "es": "Detectar una bajada de energía y elegir una pausa viable."
    },
    "organization": {
      "ru": "Пересмотреть распределение сложных задач, длительность смен и доступность перерывов.",
      "en": "Review the distribution of demanding tasks, shift length and access to breaks.",
      "es": "Revisar la distribución de tareas exigentes, la duración de turnos y el acceso a pausas."
    },
    "reflection": {
      "ru": "В один обычный день сравните нагрузку до и после выбранной паузы.",
      "en": "On an ordinary day, compare demands before and after your chosen break.",
      "es": "En un día normal, compara las demandas antes y después de la pausa elegida."
    },
    "direction": "positive",
    "activityIds": [
      "be.energy.a1",
      "be.energy.a2",
      "be.energy.a3"
    ]
  },
  {
    "id": "be.tension",
    "moduleId": "m1",
    "title": {
      "ru": "Напряжение, мешающее работе",
      "en": "Work-interfering tension",
      "es": "Tensión que dificulta el trabajo"
    },
    "question": {
      "ru": "В сколько рабочих дней напряжение мешало выполнять обычные задачи?",
      "en": "On how many workdays did tension interfere with ordinary tasks?",
      "es": "¿En cuántos días de trabajo la tensión dificultó las tareas habituales?"
    },
    "employee": {
      "ru": "Заметить конкретный триггер и сделать удобную короткую паузу.",
      "en": "Notice a specific trigger and take a comfortable short pause.",
      "es": "Identificar un desencadenante concreto y hacer una pausa breve y cómoda."
    },
    "organization": {
      "ru": "Устранить повторяющийся стрессор, конфликтующие требования или небезопасные условия.",
      "en": "Remove a recurring stressor, conflicting demands or unsafe conditions.",
      "es": "Eliminar un factor de estrés repetido, demandas contradictorias o condiciones inseguras."
    },
    "reflection": {
      "ru": "Вспомните нейтральный рабочий эпизод. Различите факт, ощущение и возможную причину.",
      "en": "Recall a neutral work episode. Separate the fact, your experience and a possible cause.",
      "es": "Recuerda un episodio laboral neutral. Distingue el hecho, tu experiencia y una posible causa."
    },
    "direction": "negative",
    "activityIds": [
      "be.tension.a1",
      "be.tension.a2",
      "be.tension.a3"
    ]
  },
  {
    "id": "be.recovery",
    "moduleId": "m1",
    "title": {
      "ru": "Восстановление между сменами",
      "en": "Recovery between workdays",
      "es": "Recuperación entre jornadas"
    },
    "question": {
      "ru": "В сколько рабочих дней вы приступали к работе с ощущением достаточного восстановления?",
      "en": "On how many workdays did you start feeling sufficiently recovered?",
      "es": "¿En cuántos días empezaste a trabajar sintiéndote suficientemente recuperado?"
    },
    "employee": {
      "ru": "Выбрать удобный ритуал завершения работы и доступное время отдыха.",
      "en": "Choose a feasible end-of-work ritual and rest period.",
      "es": "Elegir un ritual viable de fin de jornada y tiempo de descanso."
    },
    "organization": {
      "ru": "Сделать график предсказуемым и защитить согласованное время отдыха.",
      "en": "Make schedules predictable and protect agreed rest time.",
      "es": "Hacer predecible el horario y proteger el tiempo de descanso acordado."
    },
    "reflection": {
      "ru": "Найдите одно условие, которое помогает восстановлению. Если его нет, отметьте системный барьер.",
      "en": "Identify one condition that supports recovery. If none exists, identify the systemic barrier.",
      "es": "Identifica una condición que favorezca la recuperación. Si no existe, identifica la barrera sistémica."
    },
    "direction": "positive",
    "activityIds": [
      "be.recovery.a1",
      "be.recovery.a2",
      "be.recovery.a3"
    ]
  },
  {
    "id": "be.capacity",
    "moduleId": "m1",
    "title": {
      "ru": "Посильная нагрузка",
      "en": "Manageable workload",
      "es": "Carga de trabajo asumible"
    },
    "question": {
      "ru": "В сколько рабочих дней согласованный объём задач был выполним в рабочее время без пропуска положенных перерывов?",
      "en": "On how many workdays was the agreed workload feasible within working hours without missing entitled breaks?",
      "es": "¿En cuántos días la carga acordada fue viable dentro del horario sin omitir las pausas correspondientes?"
    },
    "employee": {
      "ru": "Перед новой задачей уточнять, какой приоритет или срок можно изменить.",
      "en": "Before taking a new task, clarify which priority or deadline can change.",
      "es": "Antes de asumir una tarea nueva, aclarar qué prioridad o plazo puede cambiar."
    },
    "organization": {
      "ru": "Планировать по реальной мощности, уменьшить перегрузку, проверить штат и график.",
      "en": "Plan for actual capacity, reduce overload and review staffing and schedules.",
      "es": "Planificar según la capacidad real, reducir la sobrecarga y revisar plantilla y horarios."
    },
    "reflection": {
      "ru": "Представьте две конфликтующие задачи. Определите, кто может пересогласовать объём.",
      "en": "Imagine two competing tasks. Identify who can renegotiate the scope.",
      "es": "Imagina dos tareas incompatibles. Identifica quién puede renegociar el alcance."
    },
    "direction": "positive",
    "activityIds": [
      "be.capacity.a1",
      "be.capacity.a2",
      "be.capacity.a3"
    ]
  },
  {
    "id": "be.priority",
    "moduleId": "m2",
    "title": {
      "ru": "Ясность целей и приоритетов",
      "en": "Clear goals and priorities",
      "es": "Claridad de objetivos y prioridades"
    },
    "question": {
      "ru": "В сколько применимых рабочих дней до главной задачи вы понимали нужный результат и срок?",
      "en": "On how many applicable workdays did you know the required outcome and deadline before starting the main task?",
      "es": "¿En cuántos días aplicables conocías el resultado esperado y el plazo antes de empezar la tarea principal?"
    },
    "employee": {
      "ru": "Записать один ближайший результат и уточнить критерий готовности.",
      "en": "Write one immediate outcome and clarify what counts as done.",
      "es": "Anotar un resultado próximo y aclarar el criterio de finalización."
    },
    "organization": {
      "ru": "Назначить владельца приоритетов, согласовать критерий готовности и правила изменения задач.",
      "en": "Assign a priority owner and agree on completion criteria and change rules.",
      "es": "Asignar un responsable de prioridades y acordar criterios de finalización y reglas de cambio."
    },
    "reflection": {
      "ru": "Возьмите одну обычную задачу и сформулируйте наблюдаемый результат.",
      "en": "Take one ordinary task and define an observable outcome.",
      "es": "Toma una tarea habitual y define un resultado observable."
    },
    "direction": "positive",
    "activityIds": [
      "be.priority.a1",
      "be.priority.a2",
      "be.priority.a3"
    ]
  },
  {
    "id": "be.focus",
    "moduleId": "m2",
    "title": {
      "ru": "Возможность концентрироваться",
      "en": "Opportunity to focus",
      "es": "Posibilidad de concentrarse"
    },
    "question": {
      "ru": "В сколько применимых рабочих дней удавалось выделить достаточный для вашей роли интервал без лишних отвлечений?",
      "en": "On how many applicable workdays could you get a role-appropriate period without unnecessary interruptions?",
      "es": "¿En cuántos días aplicables pudiste contar con un periodo adecuado a tu función sin interrupciones innecesarias?"
    },
    "employee": {
      "ru": "Выбрать один реалистичный интервал фокуса и договориться о срочных сообщениях.",
      "en": "Choose one realistic focus period and agree how urgent messages are handled.",
      "es": "Elegir un periodo realista de concentración y acordar cómo gestionar mensajes urgentes."
    },
    "organization": {
      "ru": "Убрать лишние встречи, согласовать правила срочности или обеспечить подмену.",
      "en": "Reduce unnecessary meetings, agree urgency rules or provide coverage.",
      "es": "Reducir reuniones innecesarias, acordar reglas de urgencia o proporcionar cobertura."
    },
    "reflection": {
      "ru": "Вспомните один случай лишнего переключения. Уточните, можно ли безопасно изменить условия.",
      "en": "Recall one unnecessary interruption. Check whether conditions can be safely changed.",
      "es": "Recuerda una interrupción innecesaria. Comprueba si las condiciones pueden cambiarse de forma segura."
    },
    "direction": "positive",
    "activityIds": [
      "be.focus.a1",
      "be.focus.a2",
      "be.focus.a3"
    ]
  },
  {
    "id": "be.blockers",
    "moduleId": "m2",
    "title": {
      "ru": "Ожидание решений и ресурсов",
      "en": "Waiting for decisions and resources",
      "es": "Espera de decisiones y recursos"
    },
    "question": {
      "ru": "В сколько применимых рабочих дней важная задача задерживалась из-за отсутствия решения, доступа, информации или инструмента?",
      "en": "On how many applicable workdays was important work blocked by a missing decision, access, information or tool?",
      "es": "¿En cuántos días aplicables se retrasó una tarea importante por falta de decisión, acceso, información o herramienta?"
    },
    "employee": {
      "ru": "Назвать зависимость и подготовить конкретный запрос на ресурс.",
      "en": "Identify the dependency and prepare a specific resource request.",
      "es": "Identificar la dependencia y preparar una petición concreta del recurso."
    },
    "organization": {
      "ru": "Назначить владельца решения, срок ответа и канал устранения блокеров.",
      "en": "Assign a decision owner, response time and a channel for removing blockers.",
      "es": "Asignar responsable, plazo de respuesta y canal para resolver bloqueos."
    },
    "reflection": {
      "ru": "Выберите один реальный блокер. Разделите доступные действия и то, что требует другого владельца.",
      "en": "Choose one real blocker. Separate your available actions from what needs another owner.",
      "es": "Elige un bloqueo real. Separa tus acciones posibles de lo que requiere otro responsable."
    },
    "direction": "negative",
    "activityIds": [
      "be.blockers.a1",
      "be.blockers.a2",
      "be.blockers.a3"
    ]
  },
  {
    "id": "be.delivery",
    "moduleId": "m2",
    "title": {
      "ru": "Завершение согласованных задач",
      "en": "Completing agreed tasks",
      "es": "Finalización de tareas acordadas"
    },
    "question": {
      "ru": "В сколько применимых рабочих дней вы завершили главный согласованный результат с нужным качеством или заранее пересогласовали его при изменении условий?",
      "en": "On how many applicable workdays did you deliver the agreed main outcome at the required quality or renegotiate it in advance when conditions changed?",
      "es": "¿En cuántos días aplicables entregaste el resultado acordado con la calidad requerida o lo renegociaste a tiempo cuando cambiaron las condiciones?"
    },
    "employee": {
      "ru": "Разбить задачу на следующий шаг и заранее сообщать о препятствии.",
      "en": "Break work into a next step and communicate blockers early.",
      "es": "Dividir la tarea en el siguiente paso y comunicar obstáculos con antelación."
    },
    "organization": {
      "ru": "Согласовать объём, сроки и критерии качества с учётом ресурсов.",
      "en": "Agree scope, deadlines and quality criteria based on available resources.",
      "es": "Acordar alcance, plazos y criterios de calidad según los recursos disponibles."
    },
    "reflection": {
      "ru": "Для одной задачи определите следующий шаг, зависимость и критерий готовности.",
      "en": "For one task, define the next step, dependency and completion criterion.",
      "es": "Para una tarea, define el siguiente paso, la dependencia y el criterio de finalización."
    },
    "direction": "positive",
    "activityIds": [
      "be.delivery.a1",
      "be.delivery.a2",
      "be.delivery.a3"
    ]
  },
  {
    "id": "be.role",
    "moduleId": "m3",
    "title": {
      "ru": "Ответственность и полномочия",
      "en": "Role and decision authority",
      "es": "Responsabilidad y autoridad"
    },
    "question": {
      "ru": "В сколько применимых рабочих дней было ясно, за что отвечаете вы, кто принимает решение и к кому обратиться при противоречии задач?",
      "en": "On how many applicable workdays was it clear what you owned, who decided and whom to ask when tasks conflicted?",
      "es": "¿En cuántos días aplicables estaba claro de qué eras responsable, quién decidía y a quién acudir ante tareas contradictorias?"
    },
    "employee": {
      "ru": "Уточнить зону ответственности на одном конкретном примере.",
      "en": "Clarify responsibility using one concrete example.",
      "es": "Aclarar la responsabilidad con un ejemplo concreto."
    },
    "organization": {
      "ru": "Определить владельца решения, границы роли и полномочия.",
      "en": "Define decision ownership, role boundaries and authority.",
      "es": "Definir responsables de decisiones, límites de funciones y autoridad."
    },
    "reflection": {
      "ru": "Вспомните безопасную ситуацию, где было неясно, кто должен принимать решение.",
      "en": "Recall a safe situation where decision ownership was unclear.",
      "es": "Recuerda una situación segura en la que no estaba claro quién debía decidir."
    },
    "direction": "positive",
    "activityIds": [
      "be.role.a1",
      "be.role.a2",
      "be.role.a3"
    ]
  },
  {
    "id": "be.support",
    "moduleId": "m3",
    "title": {
      "ru": "Своевременная помощь",
      "en": "Timely support",
      "es": "Apoyo oportuno"
    },
    "question": {
      "ru": "В сколько дней, когда требовалась помощь, вы получили её или понятный ответ к необходимому для работы сроку?",
      "en": "On how many days when help was needed did you receive help or a clear response by the time it was needed?",
      "es": "¿En cuántos días en que necesitabas ayuda la recibiste o tuviste una respuesta clara a tiempo?"
    },
    "employee": {
      "ru": "Подготовить запрос с контекстом, нужным ресурсом и сроком.",
      "en": "Prepare a request with context, needed resources and timing.",
      "es": "Preparar una petición con contexto, recurso necesario y plazo."
    },
    "organization": {
      "ru": "Организовать доступный канал поддержки, резервный контакт и сроки ответа.",
      "en": "Provide an accessible support channel, backup contact and response expectations.",
      "es": "Ofrecer un canal accesible de apoyo, contacto alternativo y plazos de respuesta."
    },
    "reflection": {
      "ru": "Выберите один запрос, который было бы безопасно сформулировать. Отправлять его не обязательно.",
      "en": "Choose one request that would be safe to formulate. Sending it is optional.",
      "es": "Elige una petición que sea segura de formular. No es obligatorio enviarla."
    },
    "direction": "positive",
    "activityIds": [
      "be.support.a1",
      "be.support.a2",
      "be.support.a3"
    ]
  },
  {
    "id": "be.safety",
    "moduleId": "m3",
    "title": {
      "ru": "Безопасность выражения мнения",
      "en": "Safety to speak up",
      "es": "Seguridad para expresar opiniones"
    },
    "question": {
      "ru": "В сколько дней, когда нужно было сообщить о проблеме или несогласии, вы считали, что можете сделать это без унижения или наказания за добросовестное сообщение?",
      "en": "On how many days when you needed to raise a concern or disagreement did you feel you could do so without humiliation or retaliation for a good-faith report?",
      "es": "¿En cuántos días en que necesitabas comunicar un problema o desacuerdo sentiste que podías hacerlo sin humillación ni represalias por comunicarlo de buena fe?"
    },
    "employee": {
      "ru": "Выбрать безопасный канал обращения или отказаться от действия при риске.",
      "en": "Choose a safe reporting channel or refrain from acting if there is risk.",
      "es": "Elegir un canal seguro o no actuar si existe riesgo."
    },
    "organization": {
      "ru": "Обеспечить независимый канал, защиту от репрессий и разбор причин без обвинений.",
      "en": "Provide independent reporting, protection from retaliation and non-blaming review.",
      "es": "Proporcionar un canal independiente, protección frente a represalias y revisión sin culpas."
    },
    "reflection": {
      "ru": "Рассмотрите вымышленный эпизод сообщения об ошибке. Что сделало бы его безопаснее?",
      "en": "Consider a fictional error-reporting episode. What would make it safer?",
      "es": "Considera una situación ficticia de comunicación de un error. ¿Qué la haría más segura?"
    },
    "direction": "positive",
    "activityIds": [
      "be.safety.a1",
      "be.safety.a2",
      "be.safety.a3"
    ]
  },
  {
    "id": "be.coordination",
    "moduleId": "m3",
    "title": {
      "ru": "Согласованность работы команды",
      "en": "Team coordination",
      "es": "Coordinación del equipo"
    },
    "question": {
      "ru": "В сколько применимых рабочих дней передача задачи или согласование прошли без повторных запросов из-за неполной информации или неразрешённого спора?",
      "en": "On how many applicable workdays did a handoff or coordination proceed without repeat requests caused by missing information or unresolved disagreement?",
      "es": "¿En cuántos días aplicables una entrega o coordinación se realizó sin peticiones repetidas por información incompleta o desacuerdos sin resolver?"
    },
    "employee": {
      "ru": "Уточнять результат, владельца и следующий шаг при передаче задачи.",
      "en": "Clarify the outcome, owner and next step during handoffs.",
      "es": "Aclarar resultado, responsable y siguiente paso al entregar una tarea."
    },
    "organization": {
      "ru": "Ввести единый шаблон передачи и доступный безопасный способ медиации.",
      "en": "Introduce a handoff standard and an accessible safe mediation channel.",
      "es": "Introducir un estándar de entrega y un canal accesible y seguro de mediación."
    },
    "reflection": {
      "ru": "На нейтральном примере проверьте, какой информации не хватало при передаче задачи.",
      "en": "Using a neutral example, identify information missing from a handoff.",
      "es": "Con un ejemplo neutral, identifica qué información faltaba al entregar una tarea."
    },
    "direction": "positive",
    "activityIds": [
      "be.coordination.a1",
      "be.coordination.a2",
      "be.coordination.a3"
    ]
  },
  {
    "id": "be.meaning",
    "moduleId": "m4",
    "title": {
      "ru": "Интерес и смысл работы",
      "en": "Interest and meaning",
      "es": "Interés y sentido"
    },
    "question": {
      "ru": "В сколько рабочих дней вы могли назвать конкретную пользу главной задачи и испытывали интерес хотя бы к части работы?",
      "en": "On how many workdays could you name a concrete benefit of your main task and felt interest in at least part of your work?",
      "es": "¿En cuántos días pudiste nombrar un beneficio concreto de tu tarea principal y sentiste interés por al menos parte del trabajo?"
    },
    "employee": {
      "ru": "Связать одну задачу с её полезным результатом или интересной частью.",
      "en": "Connect one task to its useful outcome or an interesting part.",
      "es": "Relacionar una tarea con su resultado útil o una parte interesante."
    },
    "organization": {
      "ru": "Объяснять пользу работы, давать обратную связь получателей и сокращать бессмысленные процессы.",
      "en": "Explain the value of work, provide feedback from recipients and reduce pointless processes.",
      "es": "Explicar el valor del trabajo, ofrecer comentarios de destinatarios y reducir procesos sin sentido."
    },
    "reflection": {
      "ru": "Сравните две обычные задачи: что делает одну из них более осмысленной или интересной?",
      "en": "Compare two ordinary tasks: what makes one more meaningful or interesting?",
      "es": "Compara dos tareas habituales: ¿qué hace que una tenga más sentido o interés?"
    },
    "direction": "positive",
    "activityIds": [
      "be.meaning.a1",
      "be.meaning.a2",
      "be.meaning.a3"
    ]
  },
  {
    "id": "be.autonomy",
    "moduleId": "m4",
    "title": {
      "ru": "Самостоятельность в работе",
      "en": "Work autonomy",
      "es": "Autonomía en el trabajo"
    },
    "question": {
      "ru": "В сколько применимых рабочих дней можно было выбрать разумный способ выполнения задачи в пределах правил безопасности и вашей роли?",
      "en": "On how many applicable workdays could you choose a reasonable way to do a task within safety rules and your role?",
      "es": "¿En cuántos días aplicables podías elegir una forma razonable de realizar una tarea dentro de las normas de seguridad y tu función?"
    },
    "employee": {
      "ru": "Предложить небольшое обратимое улучшение в пределах полномочий.",
      "en": "Suggest a small reversible improvement within your authority.",
      "es": "Proponer una mejora pequeña y reversible dentro de tus atribuciones."
    },
    "organization": {
      "ru": "Уточнить границы полномочий и уменьшить ненужные согласования.",
      "en": "Clarify decision limits and reduce unnecessary approvals.",
      "es": "Aclarar los límites de autoridad y reducir aprobaciones innecesarias."
    },
    "reflection": {
      "ru": "Выберите один безопасный процесс, где можно проверить другой способ работы.",
      "en": "Choose one safe process where a different approach could be explored.",
      "es": "Elige un proceso seguro donde se pueda probar otra forma de trabajar."
    },
    "direction": "positive",
    "activityIds": [
      "be.autonomy.a1",
      "be.autonomy.a2",
      "be.autonomy.a3"
    ]
  },
  {
    "id": "be.feedback",
    "moduleId": "m4",
    "title": {
      "ru": "Полезная обратная связь",
      "en": "Useful feedback",
      "es": "Retroalimentación útil"
    },
    "question": {
      "ru": "В сколько дней, когда вам требовалась обратная связь, вы получили конкретную информацию о результате или следующем шаге?",
      "en": "On how many days when you needed feedback did you receive specific information about the outcome or next step?",
      "es": "¿En cuántos días en que necesitabas retroalimentación recibiste información concreta sobre el resultado o siguiente paso?"
    },
    "employee": {
      "ru": "Подготовить конкретный запрос обратной связи на один результат.",
      "en": "Prepare a specific request for feedback on one outcome.",
      "es": "Preparar una petición concreta de retroalimentación sobre un resultado."
    },
    "organization": {
      "ru": "Давать регулярную конкретную обратную связь и применять прозрачные критерии признания.",
      "en": "Give regular specific feedback and apply transparent recognition criteria.",
      "es": "Dar retroalimentación concreta y regular y aplicar criterios transparentes de reconocimiento."
    },
    "reflection": {
      "ru": "На одном нейтральном примере определите, какая обратная связь была бы полезна.",
      "en": "For one neutral example, identify what feedback would be useful.",
      "es": "Para un ejemplo neutral, identifica qué retroalimentación sería útil."
    },
    "direction": "positive",
    "activityIds": [
      "be.feedback.a1",
      "be.feedback.a2",
      "be.feedback.a3"
    ]
  },
  {
    "id": "be.growth",
    "moduleId": "m4",
    "title": {
      "ru": "Доступ к развитию",
      "en": "Access to development",
      "es": "Acceso al desarrollo"
    },
    "question": {
      "ru": "В сколько дней, когда вы планировали освоить полезный навык, были доступные согласованные время, ресурс или возможность применить его?",
      "en": "On how many days when you planned to learn a useful skill did you have agreed time, resources or an opportunity to apply it?",
      "es": "¿En cuántos días en que planeabas aprender una habilidad útil disponías de tiempo acordado, recursos u oportunidad de aplicarla?"
    },
    "employee": {
      "ru": "Выбрать один навык, небольшую практику и точку пересмотра.",
      "en": "Choose one skill, a small practice and a review point.",
      "es": "Elegir una habilidad, una práctica pequeña y un punto de revisión."
    },
    "organization": {
      "ru": "Предоставить защищённое время обучения, ресурс или наставника.",
      "en": "Provide protected learning time, resources or a mentor.",
      "es": "Proporcionar tiempo protegido para aprender, recursos o un mentor."
    },
    "reflection": {
      "ru": "Определите доступную возможность применить выбранный навык без обещания повышения.",
      "en": "Identify a feasible chance to apply the chosen skill without promising promotion.",
      "es": "Identifica una oportunidad viable de aplicar la habilidad elegida sin prometer un ascenso."
    },
    "direction": "positive",
    "activityIds": [
      "be.growth.a1",
      "be.growth.a2",
      "be.growth.a3"
    ]
  }
];
export const MODULES=[
  {
    "id": "m1",
    "title": {
      "ru": "Энергия и самочувствие",
      "en": "Energy and wellbeing",
      "es": "Energía y bienestar"
    },
    "passport": {
      "ru": "Паспорт устойчивой работы",
      "en": "Sustainable Work Passport",
      "es": "Pasaporte de trabajo sostenible"
    },
    "metricIds": [
      "be.energy",
      "be.tension",
      "be.recovery",
      "be.capacity"
    ]
  },
  {
    "id": "m2",
    "title": {
      "ru": "Личная продуктивность",
      "en": "Work flow and productivity",
      "es": "Flujo de trabajo y productividad"
    },
    "passport": {
      "ru": "Паспорт рабочего процесса",
      "en": "Work Flow Passport",
      "es": "Pasaporte de flujo de trabajo"
    },
    "metricIds": [
      "be.priority",
      "be.focus",
      "be.blockers",
      "be.delivery"
    ]
  },
  {
    "id": "m3",
    "title": {
      "ru": "Рабочая среда и взаимодействие",
      "en": "Team and working conditions",
      "es": "Equipo y condiciones laborales"
    },
    "passport": {
      "ru": "Паспорт рабочей среды",
      "en": "Team Conditions Passport",
      "es": "Pasaporte de condiciones del equipo"
    },
    "metricIds": [
      "be.role",
      "be.support",
      "be.safety",
      "be.coordination"
    ]
  },
  {
    "id": "m4",
    "title": {
      "ru": "Мотивация и развитие",
      "en": "Motivation and growth",
      "es": "Motivación y desarrollo"
    },
    "passport": {
      "ru": "Паспорт развития",
      "en": "Growth & Motivation Passport",
      "es": "Pasaporte de desarrollo y motivación"
    },
    "metricIds": [
      "be.meaning",
      "be.autonomy",
      "be.feedback",
      "be.growth"
    ]
  }
];
export const BARRIERS={
  "time": {
    "ru": "Время или объём работы",
    "en": "Time or workload",
    "es": "Tiempo o carga"
  },
  "clarity": {
    "ru": "Неясные требования",
    "en": "Unclear requirements",
    "es": "Requisitos poco claros"
  },
  "resources": {
    "ru": "Нет ресурса или доступа",
    "en": "Missing resource or access",
    "es": "Falta de recurso o acceso"
  },
  "support": {
    "ru": "Не хватает поддержки",
    "en": "Insufficient support",
    "es": "Apoyo insuficiente"
  },
  "environment": {
    "ru": "Условия или правила работы",
    "en": "Conditions or work rules",
    "es": "Condiciones o normas"
  },
  "habit": {
    "ru": "Моя привычка или навык",
    "en": "My habit or skill",
    "es": "Mi hábito o habilidad"
  },
  "unknown": {
    "ru": "Пока не знаю",
    "en": "Not sure yet",
    "es": "Aún no lo sé"
  },
  "none": {
    "ru": "Нет явного препятствия",
    "en": "No clear barrier",
    "es": "Sin obstáculo claro"
  },
  "skip": {
    "ru": "Не хочу отвечать",
    "en": "Prefer not to answer",
    "es": "Prefiero no responder"
  }
};
export const ACTIONS={
  "employee": {
    "ru": "Моё действие",
    "en": "My action",
    "es": "Mi acción"
  },
  "organization": {
    "ru": "Безопасный запрос на изменение условий",
    "en": "Safe request to change conditions",
    "es": "Petición segura de cambio de condiciones"
  },
  "both": {
    "ru": "Оба направления",
    "en": "Both directions",
    "es": "Ambas vías"
  },
  "none": {
    "ru": "Пока без действия",
    "en": "No action for now",
    "es": "Por ahora sin acción"
  },
  "skip": {
    "ru": "Пропустить",
    "en": "Skip",
    "es": "Omitir"
  }
};
export const CHECKINS=[
  {
    "id": "energy",
    "title": {
      "ru": "Энергия в конце рабочего дня",
      "en": "Energy at the end of work",
      "es": "Energía al terminar"
    },
    "anchor": {
      "ru": "0 — нет сил; 10 — много сил",
      "en": "0 — no energy; 10 — plenty of energy",
      "es": "0 — sin energía; 10 — mucha energía"
    },
    "direction": "positive"
  },
  {
    "id": "tension",
    "title": {
      "ru": "Напряжение, мешающее работе",
      "en": "Work-interfering tension",
      "es": "Tensión que dificulta el trabajo"
    },
    "anchor": {
      "ru": "0 — не мешает; 10 — максимально мешает",
      "en": "0 — no interference; 10 — maximum interference",
      "es": "0 — no dificulta; 10 — dificulta al máximo"
    },
    "direction": "negative"
  },
  {
    "id": "recovery",
    "title": {
      "ru": "Ощущение восстановления перед сменой",
      "en": "Feeling recovered before work",
      "es": "Recuperación antes de trabajar"
    },
    "anchor": {
      "ru": "0 — нет восстановления; 10 — полное восстановление по ощущению",
      "en": "0 — not recovered; 10 — fully recovered by your own feeling",
      "es": "0 — sin recuperación; 10 — recuperación plena según tu sensación"
    },
    "direction": "positive"
  },
  {
    "id": "interest",
    "title": {
      "ru": "Интерес к работе",
      "en": "Interest in work",
      "es": "Interés por el trabajo"
    },
    "anchor": {
      "ru": "0 — нет интереса; 10 — высокий интерес",
      "en": "0 — no interest; 10 — strong interest",
      "es": "0 — sin interés; 10 — mucho interés"
    },
    "direction": "positive"
  }
];
export const ORG=[
  {
    "id": "org.load",
    "title": {
      "ru": "Посильная нагрузка",
      "en": "Manageable workload",
      "es": "Carga asumible"
    },
    "question": {
      "ru": "Объём работы позволял укладываться в согласованные часы без пропуска перерывов.",
      "en": "Workload fit within agreed hours without missing breaks.",
      "es": "La carga cabía en las horas acordadas sin omitir pausas."
    },
    "role": "operations",
    "kpi": {
      "ru": "Сверхурочные часы на 100 оплаченных часов",
      "en": "Overtime hours per 100 paid hours",
      "es": "Horas extra por 100 horas pagadas"
    },
    "kpiDirection": "lower",
    "action": {
      "ru": "Планировать по реальной мощности, уменьшить перегрузку, проверить штат и график.",
      "en": "Plan for actual capacity, reduce overload and review staffing and schedules.",
      "es": "Planificar según la capacidad real, reducir la sobrecarga y revisar plantilla y horarios."
    }
  },
  {
    "id": "org.schedule",
    "title": {
      "ru": "Предсказуемый график и отдых",
      "en": "Predictable schedule and rest",
      "es": "Horario predecible y descanso"
    },
    "question": {
      "ru": "График и правила связи позволяли пользоваться согласованным отдыхом.",
      "en": "Schedules and contact rules allowed agreed rest.",
      "es": "Los horarios y las reglas de contacto permitían el descanso acordado."
    },
    "role": "operations",
    "kpi": {
      "ru": "Незапланированные изменения графика за период",
      "en": "Unplanned schedule changes per period",
      "es": "Cambios imprevistos de horario por periodo"
    },
    "kpiDirection": "lower",
    "action": {
      "ru": "Сделать график предсказуемым и защитить согласованное время отдыха.",
      "en": "Make schedules predictable and protect agreed rest time.",
      "es": "Hacer predecible el horario y proteger el tiempo de descanso acordado."
    }
  },
  {
    "id": "org.priority",
    "title": {
      "ru": "Ясность приоритетов",
      "en": "Clear priorities",
      "es": "Claridad de prioridades"
    },
    "question": {
      "ru": "При изменении задач своевременно объясняли, что теперь важнее и почему.",
      "en": "When tasks changed, the new priorities and reasons were explained in time.",
      "es": "Cuando cambiaban las tareas, se explicaban a tiempo las prioridades y motivos."
    },
    "role": "product",
    "kpi": {
      "ru": "Переделки из-за неясных требований на 100 задач",
      "en": "Rework due to unclear requirements per 100 tasks",
      "es": "Retrabajos por requisitos poco claros por 100 tareas"
    },
    "kpiDirection": "lower",
    "action": {
      "ru": "Назначить владельца приоритетов, согласовать критерий готовности и правила изменения задач.",
      "en": "Assign a priority owner and agree on completion criteria and change rules.",
      "es": "Asignar un responsable de prioridades y acordar criterios de finalización y reglas de cambio."
    }
  },
  {
    "id": "org.focus",
    "title": {
      "ru": "Условия для концентрации",
      "en": "Conditions for focus",
      "es": "Condiciones de concentración"
    },
    "question": {
      "ru": "Условия позволяли сосредоточиться на задачах, требующих внимания.",
      "en": "Working conditions allowed focus on tasks requiring attention.",
      "es": "Las condiciones permitían concentrarse en tareas que requerían atención."
    },
    "role": "manager",
    "kpi": {
      "ru": "Часы необязательных встреч команды за период",
      "en": "Team hours in nonessential meetings per period",
      "es": "Horas del equipo en reuniones no esenciales por periodo"
    },
    "kpiDirection": "lower",
    "action": {
      "ru": "Убрать лишние встречи, согласовать правила срочности или обеспечить подмену.",
      "en": "Reduce unnecessary meetings, agree urgency rules or provide coverage.",
      "es": "Reducir reuniones innecesarias, acordar reglas de urgencia o proporcionar cobertura."
    }
  },
  {
    "id": "org.resources",
    "title": {
      "ru": "Информация и инструменты",
      "en": "Information and tools",
      "es": "Información y herramientas"
    },
    "question": {
      "ru": "Нужные доступы, информация и инструменты были доступны в момент работы.",
      "en": "Required access, information and tools were available when needed.",
      "es": "Los accesos, la información y las herramientas estaban disponibles al necesitarlos."
    },
    "role": "it",
    "kpi": {
      "ru": "Медиана часов ожидания ресурса",
      "en": "Median hours waiting for a resource",
      "es": "Mediana de horas de espera de recursos"
    },
    "kpiDirection": "lower",
    "action": {
      "ru": "Назначить владельца решения, срок ответа и канал устранения блокеров.",
      "en": "Assign a decision owner, response time and a channel for removing blockers.",
      "es": "Asignar responsable, plazo de respuesta y canal para resolver bloqueos."
    }
  },
  {
    "id": "org.role",
    "title": {
      "ru": "Ответственность и полномочия",
      "en": "Clear roles and authority",
      "es": "Funciones y autoridad claras"
    },
    "question": {
      "ru": "Было ясно, кто принимает решение и за что отвечает.",
      "en": "Decision ownership and responsibilities were clear.",
      "es": "Estaba claro quién decidía y de qué era responsable."
    },
    "role": "manager",
    "kpi": {
      "ru": "Нерешённые конфликты ответственности за период",
      "en": "Unresolved responsibility conflicts per period",
      "es": "Conflictos de responsabilidad sin resolver por periodo"
    },
    "kpiDirection": "lower",
    "action": {
      "ru": "Определить владельца решения, границы роли и полномочия.",
      "en": "Define decision ownership, role boundaries and authority.",
      "es": "Definir responsables de decisiones, límites de funciones y autoridad."
    }
  },
  {
    "id": "org.support",
    "title": {
      "ru": "Доступная помощь",
      "en": "Available support",
      "es": "Apoyo disponible"
    },
    "question": {
      "ru": "При рабочем вопросе была доступна своевременная помощь.",
      "en": "Timely support was available for work questions.",
      "es": "Había apoyo oportuno ante dudas laborales."
    },
    "role": "manager",
    "kpi": {
      "ru": "Медиана часов до рабочего ответа",
      "en": "Median hours to a work response",
      "es": "Mediana de horas hasta una respuesta laboral"
    },
    "kpiDirection": "lower",
    "action": {
      "ru": "Организовать доступный канал поддержки, резервный контакт и сроки ответа.",
      "en": "Provide an accessible support channel, backup contact and response expectations.",
      "es": "Ofrecer un canal accesible de apoyo, contacto alternativo y plazos de respuesta."
    }
  },
  {
    "id": "org.safety",
    "title": {
      "ru": "Безопасность и уважение",
      "en": "Safety and respect",
      "es": "Seguridad y respeto"
    },
    "question": {
      "ru": "Можно было добросовестно сообщить о проблеме без унижения или наказания.",
      "en": "Good-faith concerns could be raised without humiliation or retaliation.",
      "es": "Se podían comunicar problemas de buena fe sin humillación ni represalias."
    },
    "role": "people",
    "kpi": {
      "ru": "Выполненные меры защиты и устранения причин, % от плана",
      "en": "Completed protection and root-cause actions, % of plan",
      "es": "Medidas de protección y corrección completadas, % del plan"
    },
    "kpiDirection": "higher",
    "action": {
      "ru": "Обеспечить независимый канал, защиту от репрессий и разбор причин без обвинений.",
      "en": "Provide independent reporting, protection from retaliation and non-blaming review.",
      "es": "Proporcionar un canal independiente, protección frente a represalias y revisión sin culpas."
    }
  },
  {
    "id": "org.coordination",
    "title": {
      "ru": "Координация и передача задач",
      "en": "Coordination and handoffs",
      "es": "Coordinación y entregas"
    },
    "question": {
      "ru": "При передаче задач были понятны результат, владелец и следующий шаг.",
      "en": "Handoffs had a clear outcome, owner and next step.",
      "es": "Las entregas tenían resultado, responsable y siguiente paso claros."
    },
    "role": "operations",
    "kpi": {
      "ru": "Возвраты из-за неполных данных на 100 передач",
      "en": "Returns due to incomplete data per 100 handoffs",
      "es": "Devoluciones por datos incompletos por 100 entregas"
    },
    "kpiDirection": "lower",
    "action": {
      "ru": "Ввести единый шаблон передачи и доступный безопасный способ медиации.",
      "en": "Introduce a handoff standard and an accessible safe mediation channel.",
      "es": "Introducir un estándar de entrega y un canal accesible y seguro de mediación."
    }
  },
  {
    "id": "org.autonomy",
    "title": {
      "ru": "Полномочия выбирать способ работы",
      "en": "Autonomy over work methods",
      "es": "Autonomía sobre métodos de trabajo"
    },
    "question": {
      "ru": "В пределах роли можно было влиять на способ выполнения работы.",
      "en": "Within the role, people could influence how work was done.",
      "es": "Dentro de la función se podía influir en cómo realizar el trabajo."
    },
    "role": "manager",
    "kpi": {
      "ru": "Ненужные согласования на 100 задач",
      "en": "Unnecessary approvals per 100 tasks",
      "es": "Aprobaciones innecesarias por 100 tareas"
    },
    "kpiDirection": "lower",
    "action": {
      "ru": "Уточнить границы полномочий и уменьшить ненужные согласования.",
      "en": "Clarify decision limits and reduce unnecessary approvals.",
      "es": "Aclarar los límites de autoridad y reducir aprobaciones innecesarias."
    }
  },
  {
    "id": "org.fairness",
    "title": {
      "ru": "Справедливые критерии признания",
      "en": "Fair recognition criteria",
      "es": "Criterios justos de reconocimiento"
    },
    "question": {
      "ru": "Критерии оценки вклада были ясными и последовательно применялись.",
      "en": "Contribution criteria were clear and consistently applied.",
      "es": "Los criterios de contribución eran claros y se aplicaban de forma coherente."
    },
    "role": "people",
    "kpi": {
      "ru": "Согласованные улучшения процедуры, % от плана",
      "en": "Agreed process improvements, % completed",
      "es": "Mejoras de procedimiento acordadas, % completado"
    },
    "kpiDirection": "higher",
    "action": {
      "ru": "Давать регулярную конкретную обратную связь и применять прозрачные критерии признания.",
      "en": "Give regular specific feedback and apply transparent recognition criteria.",
      "es": "Dar retroalimentación concreta y regular y aplicar criterios transparentes de reconocimiento."
    }
  },
  {
    "id": "org.growth",
    "title": {
      "ru": "Возможности обучения",
      "en": "Learning opportunities",
      "es": "Oportunidades de aprendizaje"
    },
    "question": {
      "ru": "При потребности в обучении были доступные время или ресурс.",
      "en": "When learning was needed, time or resources were available.",
      "es": "Cuando se necesitaba formación, había tiempo o recursos disponibles."
    },
    "role": "learning",
    "kpi": {
      "ru": "Выполненные мероприятия по доступу к обучению, % плана",
      "en": "Completed learning-access actions, % of plan",
      "es": "Acciones de acceso al aprendizaje realizadas, % del plan"
    },
    "kpiDirection": "higher",
    "action": {
      "ru": "Предоставить защищённое время обучения, ресурс или наставника.",
      "en": "Provide protected learning time, resources or a mentor.",
      "es": "Proporcionar tiempo protegido para aprender, recursos o un mentor."
    }
  }
];
export const roles={
  "manager": {
    "ru": "Руководитель команды",
    "en": "Team manager",
    "es": "Responsable del equipo"
  },
  "operations": {
    "ru": "Операции / планирование",
    "en": "Operations / scheduling",
    "es": "Operaciones / planificación"
  },
  "it": {
    "ru": "IT / инфраструктура",
    "en": "IT / infrastructure",
    "es": "TI / infraestructura"
  },
  "people": {
    "ru": "People / независимая функция этики",
    "en": "People / independent ethics function",
    "es": "Personas / función independiente de ética"
  },
  "learning": {
    "ru": "Обучение и развитие",
    "en": "Learning and development",
    "es": "Aprendizaje y desarrollo"
  },
  "product": {
    "ru": "Владелец продукта / процесса",
    "en": "Product / process owner",
    "es": "Responsable de producto / proceso"
  }
};
export const days=[
  {
    "ru": "Выберите действие и условие безопасности.",
    "en": "Choose the action and a safety condition.",
    "es": "Elige la acción y una condición de seguridad."
  },
  {
    "ru": "Понаблюдайте за конкретным препятствием.",
    "en": "Observe the specific barrier.",
    "es": "Observa el obstáculo concreto."
  },
  {
    "ru": "Репетируйте действие в нейтральной ситуации.",
    "en": "Rehearse in a neutral situation.",
    "es": "Ensaya en una situación neutral."
  },
  {
    "ru": "Попробуйте действие, если это безопасно и доступно.",
    "en": "Try it if safe and feasible.",
    "es": "Pruébalo si es seguro y viable."
  },
  {
    "ru": "Проверьте, нужна ли поддержка организации.",
    "en": "Check whether organizational support is needed.",
    "es": "Comprueba si necesitas apoyo de la organización."
  },
  {
    "ru": "Повторите или измените подход.",
    "en": "Repeat or adapt the approach.",
    "es": "Repite o adapta el enfoque."
  },
  {
    "ru": "Повторите измерение по непересекающимся рабочим дням и выберите следующий шаг.",
    "en": "Repeat the measure over non-overlapping workdays and choose the next step.",
    "es": "Repite la medición en días laborales no solapados y elige el siguiente paso."
  }
];
export const COPY={
  "ru": {
    "title": "Бизнес-эффективность",
    "sub": "Продуктивность и благополучие сотрудника",
    "intro": "16 измеримых показателей · 4 модуля · 48 практических шагов",
    "privacy": "Добровольная личная рефлексия, не кадровая оценка или диагностика. Ответы не отправляются работодателю или на сервер. Данные остаются в памяти страницы, пока вы её не закроете. Для продолжения сохраните зашифрованный файл. Не вводите чужие или личные сведения. Если изменение небезопасно, его можно пропустить.",
    "orgPrivacy": "Отдельный инструмент для руководителя: вводите только уже проверенные обезличенные групповые итоги независимого опроса, без исходных ответов, идентификаторов, названий малых групп или личных данных. Здесь нет сбора ответов, корпоративной авторизации, серверного хранения или связи с личным курсом. Не используйте показатели для кадровых решений. Не вводите итоги, если возможна идентификация.",
    "back": "Все программы",
    "newWave": "Новый замер",
    "date": "Дата замера",
    "wave": "Замер",
    "add": "Добавить",
    "selectWave": "Выберите или создайте замер",
    "period": "Последние пять отработанных дней в пределах 14 календарных дней. Учитывайте только дни, когда ситуация была применима.",
    "applicable": "Применимых рабочих дней",
    "count": "Дней с указанным явлением",
    "saveNext": "Сохранить и продолжить",
    "skip": "Пропустить",
    "na": "Не применимо",
    "unknown": "Не помню",
    "backStep": "Назад",
    "modules": "Модули",
    "progress": "Шагов отмечено",
    "resume": "Продолжить",
    "open": "Открыть",
    "passport": "Мой паспорт",
    "overview": "Моя карта",
    "checkin": "Личный check-in (0–10)",
    "checkinTime": "Отмечайте состояние в указанном контексте, в сопоставимое время. Это не тест.",
    "choose": "Выберите вариант",
    "none": "Нет измерения",
    "lower": "Меньше дней — лучше",
    "higher": "Больше дней — лучше",
    "rare": "Редко получалось",
    "part": "Получалось в части дней",
    "often": "Получалось в большинстве дней",
    "descriptive": "Менее 3 применимых дней: только описание, без сравнения.",
    "frequency": "Доля дней с указанным явлением",
    "barrier": "Что могло мешать? Это ваша гипотеза, не установленная причина.",
    "action": "Выберите доступное действие",
    "employee": "В зоне моего влияния",
    "employer": "Изменение условий",
    "focus": "Выбрать фокус",
    "unfocus": "Убрать из фокуса",
    "focusLimit": "Выберите до двух направлений, которые важны именно вам.",
    "focusNeedsAction": "Сначала выберите действие в занятии.",
    "plan": "Мой план на 7 дней",
    "repeat": "Повторный замер",
    "compare": "Сравнить с",
    "noCompare": "Нет сопоставимого замера",
    "confirmCompare": "Подтверждаю: рабочие дни не пересекаются, ситуации сопоставимы",
    "delta": "Изменение доли дней с явлением",
    "points": "п.п.",
    "download": "Скачать личный план (обычный текст)",
    "backup": "Зашифрованная копия",
    "password": "Пароль не короче 12 символов",
    "confirmPassword": "Повторите пароль для сохранения",
    "saveBackup": "Сохранить зашифрованный файл",
    "restore": "Открыть зашифрованный файл",
    "backupInfo": "Храните файл и пароль отдельно. Пароль не восстанавливается. Открытие файла заменит текущий личный замер и историю; обычный текстовый план не шифруется.",
    "backupError": "Не удалось сохранить или открыть файл. Проверьте пароль и формат.",
    "backupOk": "Файл подготовлен или открыт",
    "busy": "Обработка…",
    "reset": "Очистить личную историю",
    "resetConfirm": "Очистить всю историю на этой странице? Сохранённые файлы не удаляются.",
    "invalidDate": "Выберите дату не позже сегодняшней; даты не должны повторяться.",
    "maxWaves": "Максимум 52 замера в одной копии.",
    "orgTitle": "Рабочая среда: план улучшений",
    "orgSub": "12 организационных условий · только обезличенные итоги",
    "orgWindow": "Одинаковый период: последние 4 рабочие недели, одна и та же заранее определённая группа. Не делите на малые подгруппы.",
    "orgScale": "Ни разу / редко / примерно в половине случаев / в большинстве / практически всегда / не применимо / не хочу отвечать. Положительный ответ — два последних содержательных варианта.",
    "baseline": "Исходный замер",
    "latest": "Повторный замер",
    "validN": "Применимых ответов (n)",
    "positiveN": "Положительных ответов",
    "suppressed": "Недостаточная защита группы или малые ячейки: не отображается.",
    "invalidCounts": "Укажите целые согласованные числа (0 ≤ положительные ≤ применимые).",
    "target": "Целевая доля положительных, %",
    "owner": "Ответственная роль",
    "due": "Срок",
    "status": "Статус действия",
    "statuses": {
      "planned": "Запланировано",
      "doing": "В работе",
      "done": "Выполнено"
    },
    "kpi": "Командный рабочий показатель",
    "kpiBase": "Исходное значение",
    "kpiLatest": "Повторное значение",
    "quality": "Не увеличивайте нагрузку, не снижайте качество и безопасность ради показателя. Сравнение не доказывает причинность.",
    "report": "Скачать только безопасные агрегаты и план",
    "orgCompare": "Подтверждаю сопоставимость непересекающихся периодов и отсутствие раскрытия",
    "noOrgDelta": "Сравнение недоступно или подавлено",
    "noLicense": "Дополнительные стандартизированные тесты и AI-коучинг не подключены до допуска прав, языков и безопасности.",
    "role": "Не для оценки пригодности сотрудников",
    "goal": "Личная цель: дней с указанным явлением при том же числе применимых дней",
    "goalNone": "Цель не выбрана",
    "targetAt": "Цель при том же знаменателе",
    "favorable": "Дней без указанного препятствия",
    "orgSave": "Сохранить безопасные агрегаты и план (JSON)",
    "orgOpen": "Открыть сохранённые агрегаты (JSON)",
    "orgFileInfo": "Файл содержит только допустимые групповые итоги и план, без малых ячеек. Храните его в защищённом месте. Открытие заменит текущий план; сопоставимость периодов нужно подтвердить заново.",
    "orgFileOk": "Агрегаты открыты или файл подготовлен",
    "orgFileError": "Неверный формат или небезопасные данные. Файл не открыт.",
    "orgFileReplace": "Заменить текущий организационный план содержимым файла?",
    "comparisonNote": "Изменение — наблюдение, не доказательство причины. Сравнивайте одинаковые условия и непересекающиеся дни.",
    "accountOpen": "Открыть защищённый личный кабинет",
    "accountLoading": "Проверяем личный аккаунт…",
    "accountSignIn": "Войдите в личный аккаунт Holistic House",
    "accountLoadError": "Не удалось проверить или загрузить личную историю. Данные аккаунта не показаны.",
    "accountRetry": "Проверить аккаунт заново",
    "accountPrivacy": "Ваши изменения не отправляются автоматически. Сохранение выполняется только по вашему выбору в личном аккаунте. Хранение зашифровано на сервере; работодатель не получает личных ответов. При смене или выходе из аккаунта несохранённые данные этого экрана очищаются.",
    "accountSave": "Сохранить личную историю в аккаунте",
    "accountReload": "Загрузить сохранённую историю",
    "accountRemove": "Удалить историю из аккаунта",
    "accountReloadConfirm": "Заменить текущую историю сохранённой версией аккаунта? Несохранённые изменения исчезнут.",
    "accountDeleteConfirm": "Удалить сохранённую личную историю из аккаунта? Зашифрованные файлы на вашем устройстве останутся.",
    "accountSaved": "Сохранено в личном аккаунте",
    "accountWriteError": "Сохранение не подтверждено. История на экране пока остаётся; загрузите сохранённую версию перед повторной записью.",
    "accountConflict": "Версия истории изменилась. Сохраните локальную копию при необходимости и загрузите актуальную историю.",
    "accountOffline": "Продолжить без сохранения в аккаунте",
    "orgQuestionnaire": "Скачать 12 вопросов опроса условий труда",
    "orgQuestionnaireNote": "Авторский опрос для отдельного добровольного сбора после проверки конфиденциальности; не валидированный тест. Не привязывать ответы к аккаунтам личного курса."
  },
  "en": {
    "title": "Business Effectiveness",
    "sub": "Employee productivity and wellbeing",
    "intro": "16 measurable indicators · 4 modules · 48 practical steps",
    "privacy": "Voluntary personal reflection, not an employment assessment or diagnosis. Answers are not sent to an employer or server. They remain in page memory until you leave. Save an encrypted file to continue later. Do not enter personal data. Skip any unsafe action.",
    "orgPrivacy": "Separate manager tool: enter only already verified de-identified group totals from an independent survey. No raw responses, identifiers, small-group names or personal information. No response collection, corporate authentication, server storage or connection to the personal course. Not for employment decisions. Do not enter data if people could be identified.",
    "back": "All programs",
    "newWave": "New measurement",
    "date": "Measurement date",
    "wave": "Measurement",
    "add": "Add",
    "selectWave": "Choose or create a measurement",
    "period": "Last five worked days within 14 calendar days. Include only days when the situation applied.",
    "applicable": "Applicable worked days",
    "count": "Days with the stated event",
    "saveNext": "Save and continue",
    "skip": "Skip",
    "na": "Not applicable",
    "unknown": "Don't remember",
    "backStep": "Back",
    "modules": "Modules",
    "progress": "Steps marked",
    "resume": "Continue",
    "open": "Open",
    "passport": "My passport",
    "overview": "My map",
    "checkin": "Personal check-in (0–10)",
    "checkinTime": "Record how you feel in the indicated context at a comparable time. This is not a test.",
    "choose": "Choose an option",
    "none": "No measurement",
    "lower": "Fewer days is better",
    "higher": "More days is better",
    "rare": "Rarely possible",
    "part": "Possible on some days",
    "often": "Possible on most days",
    "descriptive": "Fewer than 3 applicable days: description only, no comparison.",
    "frequency": "Share of days with the stated event",
    "barrier": "What might have been in the way? This is your hypothesis, not an established cause.",
    "action": "Choose a feasible action",
    "employee": "Within my influence",
    "employer": "Change working conditions",
    "focus": "Choose focus",
    "unfocus": "Remove focus",
    "focusLimit": "Choose up to two areas that matter to you.",
    "focusNeedsAction": "First choose an action in the lesson.",
    "plan": "My 7-day plan",
    "repeat": "Repeat measurement",
    "compare": "Compare with",
    "noCompare": "No comparable measurement",
    "confirmCompare": "I confirm the workdays do not overlap and the situations are comparable",
    "delta": "Change in share of days with the event",
    "points": "pp",
    "download": "Download personal plan (plain text)",
    "backup": "Encrypted backup",
    "password": "Password of at least 12 characters",
    "confirmPassword": "Repeat password to save",
    "saveBackup": "Save encrypted file",
    "restore": "Open encrypted file",
    "backupInfo": "Keep file and password separately. Passwords cannot be recovered. Opening a file replaces current personal data and history; the plain-text plan is not encrypted.",
    "backupError": "Could not save or open the file. Check the password and format.",
    "backupOk": "File prepared or opened",
    "busy": "Processing…",
    "reset": "Clear personal history",
    "resetConfirm": "Clear all history on this page? Saved files are not deleted.",
    "invalidDate": "Select a date no later than today, with no duplicate dates.",
    "maxWaves": "At most 52 measurements per backup.",
    "orgTitle": "Working conditions: improvement plan",
    "orgSub": "12 organizational conditions · de-identified totals only",
    "orgWindow": "Same period: last 4 worked weeks, same predefined group. Do not split into small subgroups.",
    "orgScale": "Never / rarely / about half of applicable occasions / most / almost always / not applicable / prefer not to answer. Positive responses are the last two substantive options.",
    "baseline": "Baseline",
    "latest": "Repeat measurement",
    "validN": "Applicable responses (n)",
    "positiveN": "Positive responses",
    "suppressed": "Insufficient group protection or small cells: hidden.",
    "invalidCounts": "Enter consistent whole numbers (0 ≤ positive ≤ applicable).",
    "target": "Target positive share, %",
    "owner": "Responsible role",
    "due": "Due date",
    "status": "Action status",
    "statuses": {
      "planned": "Planned",
      "doing": "In progress",
      "done": "Done"
    },
    "kpi": "Team operational measure",
    "kpiBase": "Baseline value",
    "kpiLatest": "Repeat value",
    "quality": "Do not increase workload or sacrifice quality or safety for a metric. Comparison does not establish causation.",
    "report": "Download safe totals and action plan only",
    "orgCompare": "I confirm comparable non-overlapping periods and no disclosure risk",
    "noOrgDelta": "Comparison unavailable or suppressed",
    "noLicense": "Additional standardized tests and AI coaching are not connected pending rights, language and safety review.",
    "role": "Not for assessing employee suitability",
    "goal": "Personal target: days with the stated event at the same number of applicable days",
    "goalNone": "No target selected",
    "targetAt": "Target at the same denominator",
    "favorable": "Days without the stated barrier",
    "orgSave": "Save safe totals and plan (JSON)",
    "orgOpen": "Open saved totals (JSON)",
    "orgFileInfo": "The file contains only permitted group totals and the plan, with small cells omitted. Store it securely. Opening replaces the current plan; confirm period comparability again.",
    "orgFileOk": "Totals opened or file prepared",
    "orgFileError": "Invalid format or unsafe data. The file was not opened.",
    "orgFileReplace": "Replace the current organization plan with the file?",
    "comparisonNote": "Change is an observation, not proof of cause. Compare similar conditions and non-overlapping days.",
    "accountOpen": "Open protected personal account",
    "accountLoading": "Checking your personal account…",
    "accountSignIn": "Sign in to your Holistic House account",
    "accountLoadError": "Could not verify or load personal history. Account data is not displayed.",
    "accountRetry": "Verify account again",
    "accountPrivacy": "Changes are not sent automatically. Saving is your explicit choice in your own account. Server storage is encrypted; employers do not receive personal answers. Signing out or switching accounts clears unsaved data on this screen.",
    "accountSave": "Save personal history to my account",
    "accountReload": "Load saved history",
    "accountRemove": "Delete history from my account",
    "accountReloadConfirm": "Replace current history with the account's saved version? Unsaved changes will disappear.",
    "accountDeleteConfirm": "Delete saved personal history from the account? Encrypted files on your device remain.",
    "accountSaved": "Saved in your personal account",
    "accountWriteError": "Saving was not confirmed. On-screen history remains for now; reload the saved version before retrying.",
    "accountConflict": "The history version has changed. Save a local copy if needed and load the current history.",
    "accountOffline": "Continue without account storage",
    "orgQuestionnaire": "Download the 12 working-condition questions",
    "orgQuestionnaireNote": "Original questionnaire for separate voluntary collection after a privacy review; not a validated test. Do not link answers to personal-course accounts."
  },
  "es": {
    "title": "Eficacia empresarial",
    "sub": "Productividad y bienestar de las personas",
    "intro": "16 indicadores medibles · 4 módulos · 48 pasos prácticos",
    "privacy": "Reflexión personal voluntaria, no evaluación laboral ni diagnóstico. Las respuestas no se envían a la empresa ni al servidor. Permanecen en la memoria de la página hasta salir. Guarda un archivo cifrado para continuar después. No introduzcas datos personales. Omite cualquier acción insegura.",
    "orgPrivacy": "Herramienta separada para responsables: introduce solo totales grupales ya verificados y desidentificados de una encuesta independiente. Sin respuestas originales, identificadores, nombres de grupos pequeños ni datos personales. Sin recogida de respuestas, autenticación corporativa, almacenamiento en servidor ni vínculo con el curso personal. No usar en decisiones laborales. No introducir datos si alguien puede ser identificado.",
    "back": "Todos los programas",
    "newWave": "Nueva medición",
    "date": "Fecha de medición",
    "wave": "Medición",
    "add": "Añadir",
    "selectWave": "Elige o crea una medición",
    "period": "Últimos cinco días trabajados dentro de 14 días naturales. Incluye solo días en que la situación era aplicable.",
    "applicable": "Días trabajados aplicables",
    "count": "Días con el hecho indicado",
    "saveNext": "Guardar y continuar",
    "skip": "Omitir",
    "na": "No aplicable",
    "unknown": "No recuerdo",
    "backStep": "Atrás",
    "modules": "Módulos",
    "progress": "Pasos registrados",
    "resume": "Continuar",
    "open": "Abrir",
    "passport": "Mi pasaporte",
    "overview": "Mi mapa",
    "checkin": "Registro personal (0–10)",
    "checkinTime": "Registra cómo te sientes en el contexto indicado, en un momento comparable. No es una prueba.",
    "choose": "Elige una opción",
    "none": "Sin medición",
    "lower": "Menos días es mejor",
    "higher": "Más días es mejor",
    "rare": "Rara vez fue posible",
    "part": "Fue posible algunos días",
    "often": "Fue posible la mayoría de los días",
    "descriptive": "Menos de 3 días aplicables: solo descripción, sin comparación.",
    "frequency": "Proporción de días con el hecho indicado",
    "barrier": "¿Qué pudo dificultarlo? Es tu hipótesis, no una causa demostrada.",
    "action": "Elige una acción viable",
    "employee": "Dentro de mi influencia",
    "employer": "Cambiar las condiciones laborales",
    "focus": "Elegir enfoque",
    "unfocus": "Quitar enfoque",
    "focusLimit": "Elige hasta dos áreas importantes para ti.",
    "focusNeedsAction": "Primero elige una acción en la lección.",
    "plan": "Mi plan de 7 días",
    "repeat": "Repetir medición",
    "compare": "Comparar con",
    "noCompare": "Sin medición comparable",
    "confirmCompare": "Confirmo que los días no se solapan y las situaciones son comparables",
    "delta": "Cambio en la proporción de días con el hecho",
    "points": "pp",
    "download": "Descargar plan personal (texto sin cifrar)",
    "backup": "Copia cifrada",
    "password": "Contraseña de al menos 12 caracteres",
    "confirmPassword": "Repite la contraseña para guardar",
    "saveBackup": "Guardar archivo cifrado",
    "restore": "Abrir archivo cifrado",
    "backupInfo": "Guarda el archivo y la contraseña por separado. La contraseña no se puede recuperar. Abrir un archivo sustituye los datos personales actuales y su historial; el plan de texto no está cifrado.",
    "backupError": "No se pudo guardar o abrir el archivo. Comprueba la contraseña y el formato.",
    "backupOk": "Archivo preparado o abierto",
    "busy": "Procesando…",
    "reset": "Borrar historial personal",
    "resetConfirm": "¿Borrar todo el historial de esta página? No se borran los archivos guardados.",
    "invalidDate": "Elige una fecha no posterior a hoy, sin fechas duplicadas.",
    "maxWaves": "Como máximo 52 mediciones por copia.",
    "orgTitle": "Condiciones laborales: plan de mejora",
    "orgSub": "12 condiciones organizativas · solo totales desidentificados",
    "orgWindow": "Mismo periodo: últimas 4 semanas trabajadas, mismo grupo predefinido. No dividir en subgrupos pequeños.",
    "orgScale": "Nunca / rara vez / aproximadamente la mitad de ocasiones aplicables / la mayoría / casi siempre / no aplicable / prefiero no responder. Las respuestas positivas son las dos últimas opciones sustantivas.",
    "baseline": "Medición inicial",
    "latest": "Medición repetida",
    "validN": "Respuestas aplicables (n)",
    "positiveN": "Respuestas positivas",
    "suppressed": "Protección insuficiente del grupo o celdas pequeñas: oculto.",
    "invalidCounts": "Introduce números enteros coherentes (0 ≤ positivas ≤ aplicables).",
    "target": "Objetivo de respuestas positivas, %",
    "owner": "Rol responsable",
    "due": "Fecha límite",
    "status": "Estado de la acción",
    "statuses": {
      "planned": "Planificado",
      "doing": "En curso",
      "done": "Hecho"
    },
    "kpi": "Indicador operativo del equipo",
    "kpiBase": "Valor inicial",
    "kpiLatest": "Valor repetido",
    "quality": "No aumentes la carga ni sacrifiques calidad o seguridad por un indicador. Comparar no demuestra causalidad.",
    "report": "Descargar solo totales seguros y plan",
    "orgCompare": "Confirmo periodos comparables no solapados y ausencia de riesgo de divulgación",
    "noOrgDelta": "Comparación no disponible u oculta",
    "noLicense": "Las pruebas estandarizadas adicionales y el coaching IA no están conectados hasta revisar derechos, idioma y seguridad.",
    "role": "No sirve para evaluar la idoneidad de empleados",
    "goal": "Meta personal: días con el hecho indicado con el mismo número de días aplicables",
    "goalNone": "Sin meta elegida",
    "targetAt": "Meta con el mismo denominador",
    "favorable": "Días sin el obstáculo indicado",
    "orgSave": "Guardar totales seguros y plan (JSON)",
    "orgOpen": "Abrir totales guardados (JSON)",
    "orgFileInfo": "El archivo contiene solo totales grupales permitidos y el plan, sin celdas pequeñas. Guárdalo de forma segura. Abrirlo sustituye el plan actual; confirma de nuevo la comparabilidad de periodos.",
    "orgFileOk": "Totales abiertos o archivo preparado",
    "orgFileError": "Formato no válido o datos inseguros. No se abrió el archivo.",
    "orgFileReplace": "¿Sustituir el plan organizativo actual por el archivo?",
    "comparisonNote": "El cambio es una observación, no prueba de causa. Compara condiciones similares y días no solapados.",
    "accountOpen": "Abrir cuenta personal protegida",
    "accountLoading": "Verificando tu cuenta personal…",
    "accountSignIn": "Inicia sesión en tu cuenta de Holistic House",
    "accountLoadError": "No se pudo verificar o cargar el historial personal. No se muestran datos de la cuenta.",
    "accountRetry": "Verificar de nuevo la cuenta",
    "accountPrivacy": "Los cambios no se envían automáticamente. Guardar es una elección explícita en tu cuenta personal. El almacenamiento en el servidor está cifrado; la empresa no recibe respuestas personales. Al cerrar sesión o cambiar de cuenta se borran los datos no guardados de esta pantalla.",
    "accountSave": "Guardar historial personal en mi cuenta",
    "accountReload": "Cargar historial guardado",
    "accountRemove": "Eliminar historial de mi cuenta",
    "accountReloadConfirm": "¿Sustituir el historial actual por la versión guardada en la cuenta? Se perderán los cambios no guardados.",
    "accountDeleteConfirm": "¿Eliminar el historial personal guardado en la cuenta? Los archivos cifrados en tu dispositivo se conservarán.",
    "accountSaved": "Guardado en tu cuenta personal",
    "accountWriteError": "No se confirmó el guardado. El historial en pantalla permanece por ahora; carga la versión guardada antes de reintentar.",
    "accountConflict": "La versión del historial cambió. Guarda una copia local si hace falta y carga el historial actual.",
    "accountOffline": "Continuar sin guardar en la cuenta",
    "orgQuestionnaire": "Descargar las 12 preguntas de condiciones laborales",
    "orgQuestionnaireNote": "Cuestionario original para recogida voluntaria separada después de revisar la privacidad; no es una prueba validada. No vincular respuestas a cuentas del curso personal."
  }
};
const metricById=Object.fromEntries(METRICS.map(m=>[m.id,m]));
export function own(obj,key){return Object.prototype.hasOwnProperty.call(obj,key)}

export function plain(x){return x!==null&&typeof x==="object"&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)}

export function exact(x,keys){return plain(x)&&Object.keys(x).length===keys.length&&keys.every(k=>own(x,k))}

export function integer(n,min,max){return Number.isInteger(n)&&n>=min&&n<=max}

export function validDate(date){if(typeof date!=="string"||!/^\d{4}-\d\d-\d\d$/.test(date))return false;const parsed=new Date(date+"T00:00:00Z");return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date}

export function localDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}

export function dateGap(a,b){return validDate(a)&&validDate(b)?(Date.parse(b+"T00:00:00Z")-Date.parse(a+"T00:00:00Z"))/86400000:null}

export function addDays(date,n){if(!validDate(date)||!integer(n,0,90))return null;return new Date(Date.parse(date+"T00:00:00Z")+86400000*n).toISOString().slice(0,10)}

export function validMeasurement(value){return exact(value,["status"])&&["na","skip","unknown"].includes(value.status)||exact(value,["status","count","eligible"])&&value.status==="measured"&&integer(value.eligible,1,5)&&integer(value.count,0,value.eligible)}

export function blankState(){return {version:2,waves:[]}}

export function makeWave(date){if(!validDate(date))throw Error("INVALID_DATE");return {date,entries:{},checkins:{},focus:[]}}

export function validEntry(e){return plain(e)&&Object.keys(e).every(k=>["measurement","barrier","action","goal"].includes(k))&&(!own(e,"measurement")||validMeasurement(e.measurement))&&(!own(e,"barrier")||own(BARRIERS,e.barrier))&&(!own(e,"action")||own(ACTIONS,e.action))&&(!own(e,"goal")||e.measurement?.status==="measured"&&e.measurement.eligible>=3&&integer(e.goal,0,e.measurement.eligible))}

export function validateWave(w){return exact(w,["date","entries","checkins","focus"])&&validDate(w.date)&&plain(w.entries)&&Object.keys(w.entries).every(k=>own(metricById,k)&&validEntry(w.entries[k]))&&plain(w.checkins)&&Object.keys(w.checkins).every(k=>CHECKINS.some(c=>c.id===k)&&(w.checkins[k]==="skip"||integer(w.checkins[k],0,10)))&&Array.isArray(w.focus)&&w.focus.length<=2&&new Set(w.focus).size===w.focus.length&&w.focus.every(k=>own(metricById,k)&&["employee","organization","both"].includes(w.entries[k]?.action)&&validEntry(w.entries[k]))}

export function validateState(state,today=localDate()){return exact(state,["version","waves"])&&state.version===2&&Array.isArray(state.waves)&&state.waves.length<=52&&state.waves.every(w=>validateWave(w)&&w.date<=today)&&new Set(state.waves.map(w=>w.date)).size===state.waves.length}

export function addWave(state,date,today=localDate()){if(!validateState(state,today)||!validDate(date)||date>today||state.waves.length>=52||state.waves.some(w=>w.date===date))return null;return {...state,waves:[...state.waves,makeWave(date)].sort((a,b)=>a.date.localeCompare(b.date))}}

export function updateWave(state,date,fn){const w=state.waves.find(x=>x.date===date);if(!w)return state;const next=fn(w);return validateWave(next)?{...state,waves:state.waves.map(x=>x.date===date?next:x)}:state}

export function recordStep(w,id,key,value){if(!own(metricById,id)||!["measurement","barrier","action"].includes(key))return w;const entry={...w.entries[id],[key]:value};if(key==="measurement")delete entry.goal;if(!validEntry(entry))return w;return {...w,entries:{...w.entries,[id]:entry},focus:key==="action"&&!["employee","organization","both"].includes(value)?w.focus.filter(k=>k!==id):w.focus}}

export function setGoal(w,id,count){
 if(!own(metricById,id)||!w.focus.includes(id))return w;
 const e=w.entries[id],m=e?.measurement;
 if(!e||m?.status!=="measured"||m.eligible<3||count!==null&&!integer(count,0,m.eligible))return w;
 const next={...e};if(count===null)delete next.goal;else next.goal=count;
 return {...w,entries:{...w.entries,[id]:next}};
}

export function recordCheckin(w,id,value){if(!CHECKINS.some(c=>c.id===id)||!(value==="skip"||integer(value,0,10)))return w;return {...w,checkins:{...w.checkins,[id]:value}}}

export function toggleFocus(w,id){if(w.focus.includes(id))return {...w,focus:w.focus.filter(k=>k!==id)};if(w.focus.length>=2||!["employee","organization","both"].includes(w.entries[id]?.action)||!own(metricById,id))return w;return {...w,focus:[...w.focus,id]}}

export function steps(module){return module.metricIds.flatMap(id=>["measurement","barrier","action"].map(key=>({id,key})))}

export function moduleProgress(module,w){const s=steps(module),first=s.findIndex(({id,key})=>!own(w.entries[id]||{},key));return {reviewed:s.filter(({id,key})=>own(w.entries[id]||{},key)).length,total:s.length,first}}

export function frequency(metric,m){if(!validMeasurement(m)||m.status!=="measured")return null;const favorable=metric.direction==="negative"?m.eligible-m.count:m.count;return {count:m.count,eligible:m.eligible,rate:m.count/m.eligible*100,favorable,descriptive:m.eligible<3,band:m.eligible===5?favorable<=1?"rare":favorable<=3?"part":"often":null}}

export function compareFrequency(metric,older,newer,confirmed){if(confirmed!==true||dateGap(older?.date,newer?.date)<7)return null;const a=frequency(metric,older?.entries[metric.id]?.measurement),b=frequency(metric,newer?.entries[metric.id]?.measurement);if(!a||!b||a.descriptive||b.descriptive)return null;return {delta:b.rate-a.rate,beneficial:(b.rate-a.rate)*(metric.direction==="negative"?-1:1)}}

export function compareCheckin(metric,older,newer,confirmed){if(confirmed!==true||dateGap(older?.date,newer?.date)<7)return null;const a=older?.checkins[metric.id],b=newer?.checkins[metric.id];if(!integer(a,0,10)||!integer(b,0,10))return null;return {delta:b-a,beneficial:(b-a)*(metric.direction==="negative"?-1:1)}}

export function selectedActions(w,id,lang){const m=metricById[id],value=w.entries[id]?.action;if(!m)return [];return [(["employee","both"].includes(value)?m.employee[lang]:null),(["organization","both"].includes(value)?m.organization[lang]:null)].filter(Boolean)}

export function planFor(w,id,lang){if(!w.focus.includes(id)||!own(COPY,lang))return null;const m=metricById[id],actions=selectedActions(w,id,lang);if(!actions.length)return null;const observation=frequency(m,w.entries[id]?.measurement);return {title:m.title[lang],actions,reviewDate:addDays(w.date,7),days:days.map(d=>d[lang]),baseline:observation?{count:observation.count,eligible:observation.eligible}:null,target:own(w.entries[id],"goal")?{count:w.entries[id].goal,eligible:observation.eligible}:null}}

export function personalReport(w,lang){const t=COPY[lang];return [t.title,t.role,w.date,t.privacy,"",...MODULES.flatMap(module=>[module.passport[lang],...module.metricIds.map(id=>{const m=metricById[id],v=frequency(m,w.entries[id]?.measurement);const status=w.entries[id]?.measurement?.status;return m.title[lang]+": "+(v?v.count+"/"+v.eligible:status&&t[status]?t[status]:t.none)+(v?" ("+t[m.direction==="negative"?"lower":"higher"]+")":"")}),""]),t.checkin,...CHECKINS.map(c=>c.title[lang]+": "+(integer(w.checkins[c.id],0,10)?w.checkins[c.id]+"/10":t.none)),"",...w.focus.flatMap(id=>{const p=planFor(w,id,lang);return p?[p.title,...p.actions,...(p.target?[t.targetAt+": "+p.target.count+"/"+p.target.eligible]:[]),t.repeat+": "+p.reviewDate,...p.days.map((d,i)=>(i+1)+". "+d),""]:[]})].join("\n")}

export function parseAggregate(n,p){if(!["string","number"].includes(typeof n)||!["string","number"].includes(typeof p))return null;if(typeof n==="string"&&!/^\d{1,6}$/.test(n)||typeof p==="string"&&!/^\d{1,6}$/.test(p)||n===null||p===null||n===undefined||p===undefined||n===""||p==="")return null;const total=Number(n),positive=Number(p);return integer(total,0,999999)&&integer(positive,0,total)?{total,positive}:null}

export function safeAggregate(n,p){const a=parseAggregate(n,p);if(!a)return {status:"missing"};if(a.total<10||a.positive<5||a.total-a.positive<5)return {status:"suppressed"};return {status:"shown",total:a.total,percent:a.positive/a.total*100}}

export function orgDelta(a,b,confirmed,baseDate,latestDate){if(confirmed!==true||!validDate(baseDate)||!validDate(latestDate)||dateGap(baseDate,latestDate)<28||a.status!=="shown"||b.status!=="shown")return null;return b.percent-a.percent}

export function optionalNumber(value,max=1000000){if(typeof value==="string"&&!/^\d+(?:\.\d+)?$/.test(value))return null;if(value===""||value===null||value===undefined||typeof value!=="number"&&typeof value!=="string")return null;const n=Number(value);return Number.isFinite(n)&&n>=0&&n<=max?n:null}

export function orgReport(rows,lang,{baseDate="",latestDate="",confirmed=false}={}){const t=COPY[lang],fmt=x=>x.status==="shown"?x.percent.toFixed(1)+"% (n="+x.total+")":x.status==="suppressed"?t.suppressed:t.none;return [t.orgTitle,t.orgPrivacy,t.orgWindow,t.quality,t.baseline+": "+(validDate(baseDate)?baseDate:t.none),t.latest+": "+(validDate(latestDate)?latestDate:t.none),"",...ORG.flatMap(m=>{const r=rows[m.id]||{},a=safeAggregate(r.bn,r.bp),b=safeAggregate(r.ln,r.lp),delta=orgDelta(a,b,confirmed,baseDate,latestDate),target=optionalNumber(r.target,100);const owner=own(roles,r.owner)?r.owner:m.role,status=own(t.statuses,r.status)?r.status:"planned";return [m.title[lang],t.baseline+": "+fmt(a),t.latest+": "+fmt(b),t.delta+": "+(delta===null?t.noOrgDelta:delta.toFixed(1)+" "+t.points),t.target+": "+(target===null?t.none:target+"%"),m.action[lang],t.owner+": "+roles[owner][lang],t.due+": "+(validDate(r.due)?r.due:t.none),t.status+": "+t.statuses[status],t.kpi+": "+m.kpi[lang]+" ("+(m.kpiDirection==="lower"?"↓":"↑")+")",t.kpiBase+": "+(optionalNumber(r.kb)??t.none),t.kpiLatest+": "+(optionalNumber(r.kl)??t.none), ""]})].join("\n")}

export function safeOrgSnapshot(rows,baseDate="",latestDate=""){
 const sanitized={};
 for(const metric of ORG){
  const r=rows[metric.id];if(!plain(r))continue;
  const out={};
  for(const prefix of ["b","l"]){
   const n=r[prefix+"n"],p=r[prefix+"p"];
   if(safeAggregate(n,p).status==="shown"){const a=parseAggregate(n,p);out[prefix+"n"]=a.total;out[prefix+"p"]=a.positive}
  }
  for(const key of ["target","kb","kl"]){const n=optionalNumber(r[key],key==="target"?100:1000000);if(n!==null)out[key]=n}
  if(typeof r.owner==="string"&&own(roles,r.owner))out.owner=r.owner;
  if(validDate(r.due))out.due=r.due;
  if(["planned","doing","done"].includes(r.status))out.status=r.status;
  if(Object.keys(out).length)sanitized[metric.id]=out;
 }
 return {format:"hh-work-conditions",version:2,baseDate:validDate(baseDate)?baseDate:"",latestDate:validDate(latestDate)?latestDate:"",rows:sanitized};
}
export function validateOrgSnapshot(value){
 if(!exact(value,["format","version","baseDate","latestDate","rows"])||value.format!=="hh-work-conditions"||value.version!==2||!plain(value.rows)||![value.baseDate,value.latestDate].every(d=>d===""||validDate(d)))return false;
 const ids=new Set(ORG.map(m=>m.id));
 for(const [id,r] of Object.entries(value.rows)){
  if(!ids.has(id)||!plain(r)||!Object.keys(r).length||!Object.keys(r).every(k=>["bn","bp","ln","lp","target","kb","kl","owner","due","status"].includes(k)))return false;
  for(const prefix of ["b","l"]){
   const n=prefix+"n",p=prefix+"p";
   if(own(r,n)||own(r,p)){if(!Number.isInteger(r[n])||!Number.isInteger(r[p])||safeAggregate(r[n],r[p]).status!=="shown")return false}
  }
  for(const k of ["target","kb","kl"])if(own(r,k)&&(typeof r[k]!=="number"||optionalNumber(r[k],k==="target"?100:1000000)===null))return false;
  if(own(r,"owner")&&(typeof r.owner!=="string"||!own(roles,r.owner)))return false;
  if(own(r,"due")&&!validDate(r.due))return false;
  if(own(r,"status")&&!["planned","doing","done"].includes(r.status))return false;
 }
 return true;
}

export function orgQuestionnaireText(lang){
 const t=COPY[lang];if(!t)throw Error("INVALID_LOCALE");
 return [t.orgTitle,t.orgQuestionnaireNote,t.orgWindow,t.orgScale,"",...ORG.map((m,i)=>(i+1)+". "+m.question[lang])].join("\n");
}
