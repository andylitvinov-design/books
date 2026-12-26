import {canonicalJSON} from '../assessments/contracts.js'
const equal=(a,b)=>canonicalJSON(a)===canonicalJSON(b)
export function exactStudioVersion(row,version,snapshot){
 return Boolean(row&&snapshot&&row.revision===version&&equal(row.content,snapshot.content)&&equal(row.media,snapshot.media))
}
export function studioReleaseReplayStatus(replay,action,expected,version,active){
 if(!replay)return null
 if(replay.action!==action||(replay.old_version??0)!==expected||replay.new_version!==version)return 'invalid_release'
 return active===version?'released':'conflict'
}
// Public projection must be exactly the release snapshot (not private draft edits).
export function studioProjectionMatches(slug,version,snapshot,projected){
 if(version===null)return !projected
 if(!snapshot||!projected||projected.slug!==slug||projected.revision!==version)return false
 const persona=snapshot.content?.publicContent?.persona,compact=snapshot.content?.publicContent?.compact,media=snapshot.media
 if(!persona||!compact||!media)return false
 return ['name','role','description','approach','suitable','opening'].every(key=>equal(projected[key],persona[key]))&&
  equal(projected.quote,compact.quote)&&equal(projected.alt,media.alt)&&projected.media_version===media.version&&equal(projected.variants,media.variants)
}
