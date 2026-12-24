// Accept only existing, curator-approved footage intended for the public site. Do not turn
// unrelated temple meditations or static catalogue images into "videos".
const TAGS=new Set(["artifact","artifacts","talisman","talismans","artefactos","talismanes","артефакты","талисманы"]);
const TITLE=/(?:^|[^\p{L}])(?:art[ie]facts?|talismans?|talismanes|artefactos?|артефакт\p{L}*|талисман\p{L}*)(?=$|[^\p{L}])/iu;
// These four original Russian videos were explicitly supplied by the channel
// owner for this section. Keep the collection local to Artifacts, not MyTube.
const OWNER_ARTIFACTS=[
  ["ctpUcOLmAww",141,["greek"],["Чаша Посейдона","Poseidon’s Cup","Copa de Poseidón"]],
  ["BfkO3mpJGNA",93,[],["Король Земных Духов","King of the Earth Spirits","Rey de los espíritus de la tierra"]],
  ["4zJsMNAwspo",138,[],["Британская Корона","British Crown","Corona británica"]],
  ["vRQ1RjCecF4",100,["egyptian"],["Сила Ра","The Power of Ra","El poder de Ra"]],
];
const ARTIFACT_COPY={
  ru:[0,"Обзор артефакта на русском языке","Академия Древних Культур"],
  en:[1,"Artifact overview in Russian","Academy of Ancient Cultures"],
  es:[2,"Presentación del artefacto en ruso","Academia de Culturas Antiguas"],
};
export function ownerArtifactVideos(locale){
  const [titleIndex,description,sourceLabel]=ARTIFACT_COPY[locale]??ARTIFACT_COPY.en;
  return OWNER_ARTIFACTS.map(([youtubeId,durationVerifiedSeconds,traditions,titles])=>({
    id:"artifact-"+youtubeId,kind:"video",title:titles[titleIndex],description,
    youtubeId,href:"https://www.youtube.com/watch?v="+youtubeId,
    audioLanguage:"ru",sourceApproved:true,curation:"verified",sourceLabel,
    durationVerifiedSeconds,topicTags:["artifacts"],traditions:[...traditions],
  }));
}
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
