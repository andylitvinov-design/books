// Editorial hints only. A phrase match can suggest a catalog node but never adds
// a fact, diagnosis, session field or event to a client record.
import {selectWisdomRow,validEditorialStringList} from './wisdom-retrieval.mjs'
import {planEmpathyTurn} from '../holistic-support/empathy-mind.mjs'
import {COACH_SIGNATURE_SPEECH_VERSION,getCoachSignatureSpeech} from './coach-signature-speech.mjs'

const locales = new Set(['ru','en','es'])
const modes = new Set(['friend','therapy','coaching'])
const maximumHints = 8
const validRegistryId=id=>Number.isSafeInteger(id)&&id>0
const evidenceOrder=Object.freeze({stated:3,mentioned:2,inferred:1})
// Every downstream consumer receives only bounded, numeric editorial hints.
// Preserve legacy score-only hints without inventing their evidence category.
function normalizedLifeHints(hints){
 if(!Array.isArray(hints)||hints.length>2000)return []
 const byId=new Map()
 for(const hint of hints){
  if(!hint||!validRegistryId(hint.id)||typeof hint.confidence!=='number'||!Number.isFinite(hint.confidence)||hint.confidence<=0||hint.confidence>1||
     hint.evidence!==undefined&&(typeof hint.evidence!=='string'||!Object.hasOwn(evidenceOrder,hint.evidence)))continue
  const safe={id:hint.id,confidence:hint.confidence,...(hint.evidence===undefined?{}:{evidence:hint.evidence})}
  const prior=byId.get(safe.id)
  if(!prior||safe.confidence>prior.confidence||safe.confidence===prior.confidence&&(evidenceOrder[safe.evidence]||0)>(evidenceOrder[prior.evidence]||0))byId.set(safe.id,safe)
 }
 return [...byId.values()].sort((a,b)=>b.confidence-a.confidence||a.id-b.id).slice(0,maximumHints)
}
const normalized = (value,locale) =>
  typeof value==='string' ? value.normalize('NFKC').toLocaleLowerCase(locale)
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim() : ''

function phrases(node,locale) {
  const aliases=node.synonyms?.[locale]
  return [node['label_'+locale],...(Array.isArray(aliases)?aliases.slice(0,12):[])]
    .filter(value=>typeof value==='string'&&value.length<=120)
    .map(value=>normalized(value,locale)).filter(Boolean)
}

function textMentions(body,term) {
  const haystack=' '+body+' '
  const needle=' '+term+' '
  let start=haystack.indexOf(needle)
  while(start!==-1) {
    const before=haystack.slice(Math.max(0,start-35),start)
    // Do not treat immediate negations as positive evidence. Everything else
    // derived from text is still only a potential topic.
    if(!/(?:^| )(?:not|without|no|sin|ning[uú]n|ninguna|не|без|нет)(?: any| hay| una| un)?$/u.test(before))return true
    start=haystack.indexOf(needle,start+needle.length-1)
  }
  return false
}

export function classifyCoachLifeContext(nodes,{locale,message='',confirmedIds=[],contextIds=[],edges=[]}={}) {
  if(!locales.has(locale)||!Array.isArray(nodes)||nodes.length>2000||typeof message!=='string'||message.length>1600)return []
  const confirmed=new Set(Array.isArray(confirmedIds)?confirmedIds.slice(0,32):[])
  const context=new Set(Array.isArray(contextIds)?contextIds.slice(0,32):[])
  const body=normalized(message,locale)
  const candidates=[]
  const emotion=planEmpathyTurn({message,locale,safety:{status:'clear'}})
  for(const n of nodes) {
    if(!n||n.active!==true||!validRegistryId(n.id))continue
    if(emotion?.evidence==='explicit_current_self_report'&&n.stable_code==='emotion:'+emotion.emotion)candidates.push({id:n.id,evidence:'stated',confidence:1})
    else if(confirmed.has(n.id))candidates.push({id:n.id,evidence:'stated',confidence:1})
    else if(phrases(n,locale).some(term=>textMentions(body,term)))candidates.push({id:n.id,evidence:'mentioned',confidence:0.75})
    else if(context.has(n.id))candidates.push({id:n.id,evidence:'inferred',confidence:0.4})
  }
  const direct=new Map(candidates.map(h=>[h.id,h]))
  const active=new Set(nodes.filter(n=>n?.active===true&&validRegistryId(n.id)).map(n=>n.id))
  for(const edge of Array.isArray(edges)?edges.slice(0,2000):[]) {
    const source=direct.get(edge?.source_id)
    if(!source||!active.has(edge.target_id)||direct.has(edge.target_id))continue
    candidates.push({id:edge.target_id,evidence:'inferred',confidence:Math.min(.6,source.confidence*.65)})
  }
  return normalizedLifeHints(candidates)
}

export function rankCoachLifeWisdom(rows,hints,{locale,personaKey,mode,safeToOffer=false,declined=false,recentIds=[],turns=[],blockedTags=[]}={}) {
  if(safeToOffer!==true||declined||!locales.has(locale)||(mode!=='all'&&!modes.has(mode))||!personaKey||!Array.isArray(rows)||!Array.isArray(hints)||!Array.isArray(blockedTags)||!Array.isArray(turns))return []
  const recent=new Set(Array.isArray(recentIds)?recentIds.slice(-20):[])
  const contraindications=new Set(Array.isArray(blockedTags)?blockedTags:[])
  if(['crisis','acute_distress','client_declines_metaphors'].some(key=>contraindications.has(key)))return []
  const scores=new Map(normalizedLifeHints(hints).map(h=>[h.id,h.confidence]))
  const candidates=[]
  for(const row of rows) {
    if(!row||recent.has(row.entry_id)||!Array.isArray(row.tags)||row.tags.includes('character_wisdom')&&!(mode==='all' ? Array.from(modes).every(key=>row.tags.includes(key)) : row.tags.includes(mode))||
       !Array.isArray(row.registry_links)||!validEditorialStringList(row.avoid_when)||row.avoid_when?.some(key=>contraindications.has(key)))continue
    // Reuse the existing catalog's strict persona, locale, review, attribution,
    // question, source and repetition checks. Never copy the editorial phrases.
    if(!selectWisdomRow([row],{topic:row.topic,preferredType:'aphorism',locale,turns,personaKey}))continue
    const matched=new Map()
    for(const link of row.registry_links) {
      const evidence=scores.get(link?.registry_id)
      if(link?.review_status!=='curated'||!evidence||!Number.isInteger(link.weight)||link.weight<1||link.weight>3)continue
      matched.set(link.registry_id,Math.max(matched.get(link.registry_id)||0,evidence*link.weight))
    }
    const score=Array.from(matched.values()).reduce((total,n)=>total+n,0)
    if(score>=0.75)candidates.push({row,score})
  }
  return candidates.sort((a,b)=>b.score-a.score||a.row.entry_id.localeCompare(b.row.entry_id)).slice(0,3).map(x=>x.row)
}

const reactionField={emotional:'empathy',attitude:'stance',worldview:'stance',semantic:'reframe',question:'question',practical:'practical',voice:'voice',humor:'humor'}

function resolveReactionText(reaction,locale,personaId) {
  if(!reaction.source_ref)return reaction['text_'+locale]
  if(reaction.source_version!==COACH_SIGNATURE_SPEECH_VERSION)return null
  const parts=reaction.source_ref.split(':')
  if(parts.length!==3||parts[0]!==personaId||!/^\d+$/.test(parts[2]))return null
  return getCoachSignatureSpeech(personaId)?.[parts[1]]?.[Number(parts[2])]?.[locale]||null
}

export function selectCoachLifeBundle(data,hints,{locale,personaId,personaKey=personaId,mode='all',safeToOffer=false,
  declined=false,blockedTags=[],turns=[],recentReactionIds=[],allowQuestion=false,allowAction=false,
  allowHumor=false,allowWisdom=false,voice=null}={}) {
  if(!data||typeof data!=='object'||safeToOffer!==true||declined||!locales.has(locale)||!personaId||!Array.isArray(hints)||!Array.isArray(blockedTags)||!Array.isArray(turns)||!Array.isArray(recentReactionIds)||
      blockedTags.some(t=>['crisis','acute_distress','client_declines_metaphors'].includes(t)))return null
  const safeHints=normalizedLifeHints(hints)
  if(!safeHints.length)return null
  const evidence=new Map(safeHints.map(h=>[h.id,h.confidence]))
  const history=turns.filter(t=>t?.role==='assistant'&&typeof t.content==='string').slice(-10).map(t=>normalized(t.content,locale))
  const recent=new Set(recentReactionIds.slice(-20))
  const choices=[]
  for(const reaction of Array.isArray(data.reactions)?data.reactions:[]) {
    if(!reaction||!validRegistryId(reaction.id)||reaction.persona_id!==personaId||reaction.review_status!=='curated'||!Object.hasOwn(reactionField,reaction.kind)||
        recent.has(reaction.id)||!Array.isArray(reaction.modes)||
        !(mode==='all' ? [...modes].every(m=>reaction.modes.includes(m)) : modes.has(mode)&&reaction.modes.includes(mode))||
        !validEditorialStringList(reaction.contraindications)||reaction.contraindications?.some(t=>t==='always'||blockedTags.includes(t))||
        reaction.kind==='question'&&!allowQuestion||reaction.kind==='practical'&&!allowAction||reaction.kind==='humor'&&!allowHumor)continue
    const text=resolveReactionText(reaction,locale,personaId)
    if(typeof text!=='string'||!text.trim()||text.length>160||/[\u0000-\u001f\u007f]/u.test(text)||
        history.some(t=>t.includes(normalized(text,locale))))continue
    const matches=new Map()
    for(const link of Array.isArray(reaction.registry_links)?reaction.registry_links:[]) {
      if(Number.isInteger(link?.weight)&&link.weight>=1&&link.weight<=3&&evidence.has(link.registry_id))
        matches.set(link.registry_id,Math.max(matches.get(link.registry_id)||0,link.weight*evidence.get(link.registry_id)))
    }
    const score=[...matches.values()].reduce((sum,n)=>sum+n,0)
    if(score>=.75)choices.push({reaction,text,score})
  }
  choices.sort((a,b)=>b.score-a.score||a.reaction.id-b.reaction.id)
  const selected=choices[0]
  const wisdom=allowWisdom?rankCoachLifeWisdom(data.entries,safeHints,{locale,personaKey,mode,safeToOffer,declined,blockedTags,turns})[0]:null
  if(!selected&&!wisdom)return null
  const bundle={version:'hh-coach-life-registry-v1',matches:safeHints,personaId,
    reactionIds:selected?[selected.reaction.id]:[],wisdomId:wisdom?.entry_id||null,
    empathy:null,stance:null,reframe:null,wisdom:wisdom?.['text_'+locale]||null,
    question:null,practical:null,voice:typeof voice==='string'?voice.slice(0,160):null,humor:null}
  if(selected)bundle[reactionField[selected.reaction.kind]]=selected.text
  return bundle
}

export function coachLifeBundleGuidance(bundle,maximum=240) {
  if(!bundle)return ''
  const phrase=bundle.wisdom||bundle.empathy||bundle.stance||bundle.reframe||bundle.practical||bundle.question||bundle.humor
  if(!phrase)return ''
  const guidance=' Optional editorial cue '+JSON.stringify(phrase)+'. Adapt only when relevant. Keep the authorized question and client pace.'
  return guidance.length<=Math.min(360,maximum)?guidance:''
}
