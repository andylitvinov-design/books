/** Editorial coverage only. Never certifies physical media or publication. */
const safeId=id=>typeof id==='string'&&/^[a-z0-9_-]{1,160}$/.test(id);
const fourDistinct=values=>Array.isArray(values)&&values.length===4&&
 values.every(safeId)&&new Set(values).size===4;
export function summarizeOwnerStoryCoverage({plotId,plot,ranked,photos,targetAspect='landscape'}={}){
 const valid=plot?.id===plotId&&safeId(plotId)&&['landscape','portrait'].includes(targetAspect);
 const candidateCount=valid&&Number.isSafeInteger(ranked?.candidateCount)&&ranked.candidateCount>=0?ranked.candidateCount:0;
 const photoReady=valid&&Array.isArray(photos)&&fourDistinct(photos.map(x=>x?.id))&&
  photos.every(x=>typeof x.poster==='string'&&/^\/videos\/holistic-house\/film-collection-v3\/[a-z0-9-]+\.jpg$/.test(x.poster))&&
  new Set(photos.map(x=>x.poster)).size===4;
 const videoReady=valid&&candidateCount>=4&&ranked?.hasFourApprovedSources===true&&fourDistinct(ranked.clipIds);
 return Object.freeze({plotId,targetAspect,candidateCount,minimumSources:4,photoCount:photoReady?4:0,
  readyForPlanning:videoReady||photoReady,
  plannedSource:videoReady?'licensed_mp4':photoReady?'licensed_still_photos':null,
  physicalMediaVerified:false,
  mediaFidelity:videoReady?ranked.mediaFidelity:photoReady?'symbolic_category_illustration':null,
  status:!valid?'invalid_plot_or_aspect':videoReady?ranked.status:photoReady?'photo_fallback_ready':'insufficient_approved_media'});
}
