// Public discovery only; never changes course admission or starts a session.
export const COACH_FEED_CATEGORIES=Object.freeze(['relax','business','love','magic'])
export const COACH_FEED_CATEGORY_COPY=Object.freeze({
 en:{title:'Categories',relax:'Relax',business:'Business',love:'Love',magic:'Magic',clear:'Reset filter',close:'Close',empty:'No practices in this category yet.',noCoach:'No matching coaches yet.',first:'Show matching coach'},
 ru:{title:'Категории',relax:'Релакс',business:'Бизнес',love:'Любовь',magic:'Магия',clear:'Сбросить фильтр',close:'Закрыть',empty:'В этой категории пока нет практик.',noCoach:'В этой категории пока нет коучей.',first:'Показать подходящего коуча'},
 es:{title:'Categorías',relax:'Relax',business:'Negocio',love:'Amor',magic:'Magia',clear:'Restablecer filtro',close:'Cerrar',empty:'Todavía no hay prácticas en esta categoría.',noCoach:'Todavía no hay coaches en esta categoría.',first:'Ver coach disponible'}
})
export function validCoachFeedCategory(value){return COACH_FEED_CATEGORIES.includes(value)?value:null}
const topics=Object.freeze({relax:['resilience','relationships','habits'],business:['career','decisions'],love:['relationships'],magic:['meaning','creativity']})
export function coachMatchesFeedCategory(persona,category,{tarot=false,egyptian=false}={}){
 if(!persona)return false
 if(!validCoachFeedCategory(category))return true
 if(category==='magic'){
  if(persona.id==='cleopatra')return egyptian||tarot
  if(!tarot)return false
 }
 return topics[category].some(topic=>persona.topic===topic||persona.related?.includes(topic))
}
// Existing public meditation library contains the rest-01 edition only. Never
// label a rest recording as a business, relationship or Egyptian practice.
export function feedPracticeMatchesCategory(track,category){
 if(!validCoachFeedCategory(category))return true
 return Boolean(track&&(track.categories?.includes(category)||(category==='relax'&&track.id==='rest-01')))
}
export function coachCategoryRoster(ids,category,mode,{persona,tracks,magic}){
 if(!validCoachFeedCategory(category))return ids.slice()
 return ids.filter(id=>mode==='practice'?tracks(id).some(track=>feedPracticeMatchesCategory(track,category)):coachMatchesFeedCategory(persona(id),category,magic))
}
