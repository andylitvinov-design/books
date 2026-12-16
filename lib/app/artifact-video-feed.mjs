// Accept only existing public, curator-approved artifact footage. Do not turn
// unrelated temple meditations or static catalogue images into "videos".
const TAGS=new Set(["artifact","artifacts","talisman","talismans","artefactos","talismanes","артефакты","талисманы"]);
const TITLE=/(?:^|[^\p{L}])(?:art[ie]facts?|talismans?|talismanes|artefactos?|артефакт\p{L}*|талисман\p{L}*)(?=$|[^\p{L}])/iu;
export function selectArtifactVideos(items,tradition="all"){
  const seen=new Set();
  return items.filter(item=>{
    if(item.kind!=="video"||item.sourceApproved!==true||
      !["published","verified"].includes(item.curation)||
      (!item.videoSrc&&!/^[A-Za-z0-9_-]{11}$/.test(item.youtubeId||"")))return false;
    if(tradition==="egyptian"||tradition==="taoist"){
      const names=tradition==="egyptian"?["egypt","egyptian"]:["taoist","daoist","tao"];
      if(![...(item.traditions||[]),...(item.categoryTags||[])].some(x=>names.includes(x)))return false;
    }
    if(![...(item.topicTags||[]),...(item.categoryTags||[])].some(x=>TAGS.has(x))&&!TITLE.test(item.title||""))return false;
    const id=item.youtubeId||item.videoSrc;
    if(seen.has(id))return false;
    seen.add(id);return true;
  });
}
