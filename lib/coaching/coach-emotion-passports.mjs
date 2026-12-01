// Existing owner ERE 2.0 namespace. These 56 editorial assignments are not
// client emotion diagnoses or approval to activate any physical video.
export const COACH_EMOTION_DEFINITIONS=Object.freeze([
 {id:'E00',name:'Тёплое спокойное присутствие'},
 {id:'E01',name:'Радушие'},
 {id:'E02',name:'Живой интерес'},
 {id:'E03',name:'Размышление'},
 {id:'E04',name:'Принятие и понимание'},
 {id:'E05',name:'Сердечное сопереживание'},
 {id:'E06',name:'Ободрение и поддержка'},
 {id:'E07',name:'Индивидуальная реакция'},
])
export const COACH_EMOTION_PASSPORTS=Object.freeze(Object.fromEntries(Object.entries({
 mira:'Светлая радость',genie:'Восторженное удивление',harry:'Радость и юмор',merlin:'Мудрое одобрение',
 alex:'Радость открытия',max:'Энтузиазм',sofia:'Нежная радость',
}).map(([personaId,individual])=>[personaId,Object.freeze(COACH_EMOTION_DEFINITIONS.map(emotion=>Object.freeze({
 id:personaId+':'+emotion.id,personaId,emotionId:emotion.id,
 meaning:emotion.id==='E07'?individual:personaId==='mira'&&emotion.id==='E04'?'Любящее принятие':emotion.name,
}))) ])))
