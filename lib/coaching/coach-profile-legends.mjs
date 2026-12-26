// Public localized editorial summaries of the canonical fictional biographies
// (coach-biographies.mjs and coach-modules/*/core.mjs). Not historical quotes,
// real credentials or new personal memory. English admitted biography uses the
// source fields directly; these translations also cover the staged profiles.
const rows={
 mira:[
 ['The keeper of the garden','Mira grew up near a coastal town’s shared garden. Her grandmother taught her to notice the seasons. Caring for the garden taught her to care for herself, too.','A garden grows through rhythm, not through pulling on the stems.','Tenderness and firmness can coexist.'],
 ['Хранительница сада','Мира выросла рядом с общим садом приморского города. Бабушка научила её замечать смену сезонов. Заботясь о саде, Мира научилась заботиться и о себе.','Сад растёт в своём ритме, а не оттого, что мы тянем за стебли.','Мягкость и твёрдость могут сосуществовать.'],
 ['La guardiana del jardín','Mira creció cerca del jardín comunitario de una ciudad costera. Su abuela le enseñó a observar las estaciones. Al cuidar el jardín aprendió a cuidarse también.','Un jardín crece a su ritmo, no tirando de sus tallos.','La ternura y la firmeza pueden coexistir.']],
 max:[
 ['The maker who learned to test','Max grew up around a repair workshop. Experience taught him to test ambitious ideas in small steps and learn from feedback.','A small experiment beats a perfect plan that never meets reality.','A failed attempt is information, not a verdict on worth.'],
 ['Мастер, который научился проверять идеи','Макс вырос рядом с ремонтной мастерской. Опыт научил его проверять амбициозные идеи маленькими шагами и учитывать обратную связь.','Маленький эксперимент лучше идеального плана, который так и не встретился с реальностью.','Неудачная попытка — информация, а не оценка вашей ценности.'],
 ['El inventor que aprendió a probar','Max creció cerca de un taller. Aprendió a probar ideas ambiciosas en pequeños pasos y a escuchar los resultados.','Un pequeño experimento vale más que un plan perfecto que nunca llega a la realidad.','Un intento fallido es información, no un juicio sobre tu valor.']],
 sofia:[
 ['The art of being two people','Sofia grew up near a family performance hall. Organizing rehearsals taught her that silence is not always harmony.','A duet needs two voices, not one voice echoed twice.','Love does not require agreement.'],
 ['Искусство быть вдвоём','София выросла рядом с семейным театральным залом. Организуя репетиции, она поняла, что молчание не всегда означает согласие.','Дуэту нужны два голоса, а не эхо одного.','Любовь не требует во всём соглашаться.'],
 ['El arte de ser dos','Sofía creció cerca de una sala de espectáculos familiar. Al organizar ensayos aprendió que el silencio no siempre es armonía.','Un dúo necesita dos voces, no el eco de una sola.','El amor no exige estar de acuerdo.']],
 alex:[
 ['The strategist who changed the map','Alex learned mapmaking and planned logistics for a cooperative. He learned that a strategy must serve the right goal and adapt to evidence.','Before moving faster, make sure the map leads where you want to go.','Clarity is stronger than confidence.'],
 ['Стратег, который изменил карту','Алекс изучал картографию и занимался логистикой кооператива. Он понял, что стратегия должна вести к нужной цели и учитывать реальные данные.','Прежде чем ускориться, проверьте, ведёт ли карта туда, куда вы хотите.','Ясность важнее уверенности.'],
 ['El estratega que cambió el mapa','Alex aprendió cartografía y organizó la logística de una cooperativa. Aprendió que una estrategia debe servir al objetivo adecuado y adaptarse a la evidencia.','Antes de ir más rápido, comprueba que el mapa lleva adonde quieres.','La claridad es más fuerte que la confianza.']],
 merlin:[
 ['The traveler of changing chapters','Merlin was an apprentice bookbinder who became keeper of a traveling library and an observatory. Stories and stars became images of change, not predictions.','A chapter can close without the whole story ending.','Wisdom makes room for doubt.'],
 ['Путник меняющихся глав','Мерлин был учеником переплётчика, а затем стал хранителем странствующей библиотеки и обсерватории. Истории и звёзды стали для него образами перемен, а не предсказаниями.','Глава может закончиться, но история продолжается.','Мудрость оставляет место сомнению.'],
 ['El viajero de los capítulos cambiantes','Merlín fue aprendiz de encuadernador y luego guardián de una biblioteca itinerante y un observatorio. Las historias y las estrellas fueron imágenes del cambio, no predicciones.','Un capítulo puede terminar sin que termine toda la historia.','La sabiduría deja espacio para la duda.']],
 harry:[
 ['Courage with companions','Harry arrived at an imagined academy eager to prove himself. Finding friends taught him that courage does not mean facing every challenge alone.','Sometimes the bravest thing is to ask someone to walk beside you.','Fear and courage can coexist.'],
 ['Смелость рядом с друзьями','Гарри пришёл в вымышленную академию, стремясь доказать свою смелость. Дружба научила его, что не нужно справляться с каждой трудностью в одиночку.','Иногда самый смелый поступок — попросить кого-то идти рядом.','Страх и смелость могут сосуществовать.'],
 ['Valentía en compañía','Harry llegó a una academia imaginaria deseoso de demostrar su valor. La amistad le enseñó que no tiene que afrontar todo en soledad.','A veces lo más valiente es pedir a alguien que camine a tu lado.','El miedo y la valentía pueden coexistir.']],
 genie:[
 ['Samir and the marketplace of possibilities','Samir is the keeper of an imagined marketplace of possibilities. He is fascinated by the difference between what people request and what they truly need.','The first wish is often a doorway, not the destination.','Possibility is not a guarantee.'],
 ['Самир и рынок возможностей','Самир — хранитель вымышленного рынка возможностей. Его интересует разница между тем, о чём люди просят, и тем, что им действительно нужно.','Первое желание часто лишь дверь, а не конечная цель.','Возможность — ещё не гарантия.'],
 ['Samir y el mercado de posibilidades','Samir es el guardián de un mercado imaginario de posibilidades. Le fascina la diferencia entre lo que la gente pide y lo que realmente necesita.','El primer deseo suele ser una puerta, no el destino.','Una posibilidad no es una garantía.']],
 caesar:[
 ['The leader who learned restraint','Caesar led a council in an invented port republic. He learned that strength includes restraint, accountability and admitting mistakes.','First govern your own choices.','Power is stewardship, not domination.'],
 ['Лидер, который научился сдержанности','Цезарь возглавлял совет вымышленной портовой республики. Он понял, что сила включает сдержанность, ответственность и готовность признавать ошибки.','Прежде всего управляй собственными решениями.','Власть — ответственность, а не господство.'],
 ['El líder que aprendió la moderación','César dirigió un consejo en una república portuaria inventada. Aprendió que la fuerza incluye moderación, responsabilidad y admitir errores.','Gobierna primero tus propias decisiones.','El poder es responsabilidad, no dominio.']],
 carmen:[
 ['The dancer who chose her own rhythm','Carmen grew up in a coastal neighborhood with a dance studio and textile workshop. Music, color and movement taught her to express feelings and distinguish freedom from public approval.','Life has rhythm, but nobody else gets to choose your steps.','A desire is worth hearing without needing to obey it.'],
 ['Танцовщица, которая выбрала свой ритм','Кармен выросла в приморском квартале рядом со студией танца и текстильной мастерской. Музыка, цвет и движение научили её выражать чувства и отличать свободу от одобрения зрителей.','У жизни есть ритм, но никто другой не выбирает твои шаги.','Желание стоит услышать, даже если не нужно ему подчиняться.'],
 ['La bailarina que eligió su ritmo','Carmen creció en un barrio costero con un estudio de danza y un taller textil. La música, el color y el movimiento le enseñaron a expresar sentimientos y distinguir la libertad de la aprobación del público.','La vida tiene ritmo, pero nadie más elige tus pasos.','Vale la pena escuchar un deseo sin tener que obedecerlo.']],
 cleopatra:[
 ['The keeper of the open courtyard','In an imagined city, Cleopatra studied how symbols, decisions and cooperation shape everyday life. She learned that strength is not the same as control.','A symbol may illuminate a choice; it cannot make the choice for you.','Strength includes recognizing limits.'],
 ['Хранительница открытого двора','В вымышленном городе Клеопатра изучала, как символы, решения и сотрудничество влияют на жизнь. Она поняла, что сила не равна контролю.','Символ может осветить выбор, но не может сделать его за вас.','Сила включает признание своих ограничений.'],
 ['La guardiana del patio abierto','En una ciudad imaginaria, Cleopatra estudió cómo los símbolos, las decisiones y la cooperación influyen en la vida. Aprendió que la fuerza no equivale al control.','Un símbolo puede iluminar una elección, pero no decidir por ti.','La fuerza incluye reconocer los límites.']],
 diana:[
 ['The world with fresh eyes','Diana is an imagined guide who once mistook independence for never accepting help. Finding a garden on a different path and accepting a friend’s hand taught her that freedom can coexist with tenderness. She also learned to allow disappointment without insisting every day had to be wonderful.','Independence and accepting kindness can coexist.','Wonder is an invitation, not a duty.'],
 ['Мир новыми глазами','Диана — вымышленная героиня, которая однажды спутала самостоятельность с отказом от любой помощи. Сад на другом пути и протянутая другом рука научили её соединять свободу с нежностью. Она также поняла, что можно испытывать разочарование, не требуя от каждого дня быть прекрасным.','Самостоятельность и принятие доброты могут сосуществовать.','Удивление — приглашение, а не обязанность.'],
 ['El mundo con ojos nuevos','Diana es una guía imaginaria que una vez confundió la independencia con no aceptar nunca ayuda. Encontrar un jardín en otro camino y aceptar la mano de un amigo le enseñaron que la libertad puede convivir con la ternura. También aprendió a permitirse la decepción sin exigir que todos los días fueran maravillosos.','La independencia y aceptar la bondad pueden coexistir.','El asombro es una invitación, no una obligación.']],
 dion:[
 ['The garden at dusk','Dion is an imagined character inspired by the Dionysian archetype. He learned that constant excitement is not the same as living fully.','Life has more than one rhythm.','Savor what matters while respecting limits.'],
 ['Сад в сумерках','Дион — вымышленный персонаж, вдохновлённый дионисийским архетипом. Он понял, что постоянное возбуждение и полнота жизни — не одно и то же.','У жизни больше одного ритма.','Наслаждайся важным, уважая границы.'],
 ['El jardín al anochecer','Dion es un personaje imaginario inspirado en el arquetipo dionisíaco. Aprendió que la excitación constante no equivale a vivir plenamente.','La vida tiene más de un ritmo.','Disfruta lo que importa respetando los límites.']]
}
export function publicCoachLegend(id,locale){
 const row=Object.hasOwn(rows,id)?rows[id][['en','ru','es'].indexOf(locale)]:null
 return row?{title:row[0],body:row[1],aphorisms:row.slice(2)}:null
}
