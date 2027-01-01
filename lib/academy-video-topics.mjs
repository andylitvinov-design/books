import {normalizeDiscoveryFacets} from "./video-discovery/taxonomy.mjs";
import {matchesMyTubeShelf} from "./video-discovery/mytube-shelves.mjs";

// Only canonical public items from the existing inventory enter this index.
// No title guesses, invented approvals, or converting numbered lessons to practices.
export function matchesAcademyVideoPractice(video,topic){
 if(!video||video.kind!=="video"||video.playbackMode==="youtube_only"||!matchesMyTubeShelf(video,"practices"))return false;
 const facets=normalizeDiscoveryFacets(video);
 if(topic==="energy")return facets.lifeAreas.includes("energy_health")||facets.directions.includes("reiki_energy");
 if(topic==="money")return facets.lifeAreas.includes("business");
 if(topic==="egypt")return facets.traditions.includes("egyptian");
 if(topic==="greek")return facets.traditions.includes("greek");
 return false;
}
export function academyPracticeFeed(items,selection,video){
 if(selection?.feed!=="practices")return {items:[],selected:undefined};
 const reviewed=Array.isArray(items)?items.filter(item=>item?.kind==="video"&&item.sourceApproved!==false&&
   (item.sourceGroup!=="approved-meditations"||
     (item.editorial_status==="approved"&&item.embed_status==="confirmed"&&item.rights_status==="embed_approved")||
     (item.playbackMode==="youtube_only"&&item.sourceApproved===true&&item.source_kind==="external"&&
       item.owner_review_status==="accepted"&&item.discovery_status==="link_only"&&
       item.editorial_status==="candidate"&&item.embed_status==="unverified"&&item.rights_status==="pending_embed_check"&&
       item.content_checked_at&&item.metadata_checked_at&&item.youtube_oembed_checked_at))):[];
 const filtered=reviewed.filter(item=>matchesAcademyVideoPractice(item,selection.topic));
 // An old direct link may target a public approved video outside the new
 // practice facet. Keep its explicit selected card, never relabel it as a practice.
 // Once a topic is explicitly chosen, an unrelated selected video is dropped.
 const eligible=selection.legacy===true?reviewed:filtered;
 const selected=typeof video==="string"&&/^[A-Za-z0-9_-]{11}$/.test(video)?eligible.find(item=>item.youtubeId===video):undefined;
 return {items:filtered,selected};
}
