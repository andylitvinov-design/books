// Server projection. Only public identity, approved media and authored editorial
// text are serialized. No account data, runtime prompts, tokens or new admission.
import {PUBLIC_COACH_PERSONA_IDS,getCoachPersona,localCoachText,coachSessionHref} from './persona-registry-public.mjs'
import {getPublicCoachStylePassport} from './coach-style-passports-public.mjs'
import {editorialCoachPreviews,fixedEditorialCoachIntro} from './editorial-coach-previews.mjs'
import {coachFeedLibrary} from './coach-feed-library.mjs'
import {coachIntroAudioPath} from '../personal-coaching/direct-coach-intro-audio.mjs'
import {coachChannelHref,introductoryCoachHref} from './goal-entry-link.mjs'
import {coachPresentationHref} from './coach-profile-navigation.mjs'
import {publicCoachLegend} from './coach-profile-legends.mjs'
import {carmenDiariesEpisode} from './carmen-diaries-media.mjs'
import {publicCoachContactPoster} from '../public-coach-directory-media.mjs'
import {coachModuleStaticMedia} from './coach-module-media.mjs'

const mediaRoot='/images/holistic-house/my-coach-motion/'
const topics={clarity:['Clarity','Ясность','Claridad'],resilience:['Inner support','Опора','Apoyo interior'],relationships:['Relationships','Отношения','Relaciones'],career:['Business','Бизнес','Negocios'],meaning:['Meaning','Смысл','Sentido'],habits:['Habits','Привычки','Hábitos'],creativity:['Creativity','Творчество','Creatividad'],decisions:['Decisions','Решения','Decisiones']}
const still=id=>id==='harry'?mediaRoot+'harry-soft-still.webp':id==='genie'?mediaRoot+'genie-natural-opening-v2-rail-w512.webp':id==='caesar'?mediaRoot+'caesar-emblem.svg':['mira','max','sofia','alex','merlin'].includes(id)?mediaRoot+id+'-still.webp':null
function publicImage(path){
 return typeof path==='string'&&/^\/images\/holistic-house\/[a-z0-9_/-]+\.(?:webp|png|jpe?g|svg)$/i.test(path)?publicCoachContactPoster(path):null
}
export function getPublicCoachProfile(locale,id,format=null){
 const index=['en','ru','es'].indexOf(locale)
 if(index<0||typeof id!=='string')return null
 const admitted=PUBLIC_COACH_PERSONA_IDS.includes(id)
 const person=admitted?getCoachPersona(id):null
 const preview=admitted?null:editorialCoachPreviews(locale).find(p=>p.id===id)
 if(!person&&!preview)return null
 const passport=person?getPublicCoachStylePassport(id):null
 const local=v=>localCoachText(v,locale)||null
 const identity=person?{id,name:local(person.name),role:local(person.role),description:local(person.description),symbol:person.symbol,archetype:local(passport?.archetype),style:local(passport?.style),workStyle:local(passport?.workStyle),suitable:local(person.suitable)}:
 {id,name:preview.name,role:preview.role,description:preview.description,symbol:preview.symbol,archetype:preview.archetype,style:preview.style,workStyle:preview.workStyle,suitable:null}
 // Replay the same version-pinned introduction as the presentation screen, without synthesis on a cache miss.
 const introPath=coachIntroAudioPath(id,locale)
 identity.presentationAudioHref=(preview?fixedEditorialCoachIntro(id,locale):null)??(introPath?introPath+'&archive=1':null)
 const subject=person||preview
 const tags=[...new Set([subject.topic,...subject.related])].filter(t=>Object.hasOwn(topics,t)).slice(0,3).map(t=>topics[t][index])
 const library=coachFeedLibrary(id,preview,locale)
 const posters=[...new Set(library.map(item=>publicImage(item.poster)).filter(Boolean))]
 const fallback=publicImage(preview?.portrait||coachModuleStaticMedia(id)?.poster||still(id))
 const photoPaths=posters.filter(p=>!p.endsWith('.svg'))
 if(!photoPaths.length&&fallback&&!fallback.endsWith('.svg'))photoPaths.push(fallback)
 const photos=[...new Set(photoPaths)].map(src=>({id:src,src}))
 const videos=library.filter(item=>item.src).map(item=>({id:item.id,kind:item.kind,src:item.src,poster:publicImage(item.poster),spoken:item.spoken===true,captions:item.captions||null}))
 const episode=carmenDiariesEpisode(locale,id,photos[0]?.src||fallback)
 if(episode)videos.push(episode)
 const stories=library.filter(item=>item.texts?.[locale]).map(item=>({id:item.id,kind:item.kind,...item.texts[locale]}))
 const href=admitted?coachSessionHref(locale,id):null
 return {...identity,tags,admitted,cover:photos[0]?.src||null,avatar:photos[0]?.src||fallback||posters[0]||null,photos,videos,stories,legend:publicCoachLegend(id,locale),talkHref:href?coachPresentationHref(introductoryCoachHref(href),format):null,chatHref:href?coachChannelHref(href):null}
}
