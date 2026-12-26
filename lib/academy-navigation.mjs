// Shared Academy routes, selected by the URL rather than transient client state.
export const academyGroups = [
  {
    "id": "diagnostics",
    "label": "Diagnostics",
    "children": [
      {
        "id": "tao-advice",
        "label": "TAO Advice"
      },
      {
        "id": "free-reading",
        "label": "Free Reading"
      },
      {
        "id": "deep-analyses",
        "label": "Deep Analyses"
      }
    ]
  },
  {
    "id": "study",
    "label": "Study",
    "children": [
      {
        "id": "free",
        "label": "FREE"
      },
      {
        "id": "master",
        "label": "Master"
      },
      {
        "id": "pro",
        "label": "Pro"
      },
      {
        "id": "special",
        "label": "Special"
      }
    ]
  },
  {
    "id": "mysteries",
    "label": "Mysteries",
    "children": [
      {id:"mysteries",label:"Initiations"},
      {id:"mysteries-love",label:"Love"},
      {id:"mysteries-business",label:"Business"},
      {id:"mysteries-egyptian",label:"Egyptian"},
      {id:"mysteries-greek",label:"Greek"},
      {id:"mysteries-tantra",label:"Tantra"},
      {id:"mysteries-norse",label:"Norse"},
      {id:"mysteries-energy",label:"Energy"}
    ]
  },
  {
    "id": "myvideo",
    "label": "MyVideo",
    "children": []
  }
];
const sectionViews = ["free-reading","deep-analyses","egyptian","taoist","special","myvideo"];
export const mysteryViews = academyGroups.find(group=>group.id==="mysteries").children.map(child=>child.id);
export function resolveMysterySection(raw){
 return typeof raw==="string"&&mysteryViews.includes(raw)?raw:undefined;
}
export function resourcesArtifactsHref(locale,tradition="all",view="grid"){
 return "/"+locale+"/services?resource=artifacts"+
   (["egyptian","taoist"].includes(tradition)?"&tradition="+tradition:"")+
   (view==="video"?"&view=video":"");
}
export function academyHref(locale,tab,video){
 const root="/"+locale+"/academy/principles-of-energywork";
 if(tab==="tao-advice")return "/"+locale+"/shamanica/guidance";
 if(["egyptian","taoist","artifacts"].includes(tab))return resourcesArtifactsHref(locale,tab);
 if(tab==="free")return root;
 if(tab==="master"||tab==="pro")return root+"?program="+tab;
 // Retain a selected public video across locale switches; content still resolves against the approved catalogue.
 const selectedVideo=tab==="myvideo"&&typeof video==="string"&&/^[A-Za-z0-9_-]{11}$/.test(video)?"&video="+video:"";
 return root+"?section="+tab+selectedVideo;
}
export function resolveAcademySection(raw){return typeof raw==="string"&&sectionViews.includes(raw)?raw:undefined;}
export function academySelection(program,section){
 if(section==="ai-advice"||section==="tao-advice")return {group:"diagnostics",child:"tao-advice"};
 if(section==="free-reading"||section==="deep-analyses")return {group:"diagnostics",child:section};
 if(section==="readings")return {group:"diagnostics"};
 if(resolveMysterySection(section))return {group:"mysteries",child:section};
 if(section==="rituals")return {group:"study"};
 if(section==="special")return {group:"study",child:"special"};
 if(section==="myvideo")return {group:"myvideo"};
 return {group:"study",child:program==="master"||program==="pro"?program:"free"};
}

// Embedded MyVideo follow-up. A URL owns the two independent selectors. An
// older bare selected-video link stays a direct link across language switches.
export const academyVideoTopics=Object.freeze([
 {id:"energy",label:"Energy"},{id:"money",label:"Money"},{id:"egypt",label:"Egypt"},{id:"greek",label:"Greek"}
].map(Object.freeze));
export function academyVideoSelection(topic,feed){
 return {topic:academyVideoTopics.some(x=>x.id===topic)?topic:"energy",feed:feed==="courses"?"courses":"practices",legacy:topic===undefined&&feed===undefined};
}
export function academyVideoHref(locale,selection,video){
 const safe=academyVideoSelection(selection?.topic,selection?.feed);
 return academyHref(locale,"myvideo",safe.feed==="practices"?video:undefined)+"&topic="+safe.topic+"&feed="+safe.feed;
}
export function academyVideoLocaleHref(locale,selection,video){
 return selection?.legacy===true?academyHref(locale,"myvideo",video):academyVideoHref(locale,selection,video);
}

// Preserve the exact original audio when following an approved selected clip.
export function academyVideoInitialAudioLanguage(scoped,featured,audioLanguage){
 if(!scoped||!featured)return undefined;
 return ["ru","en","es"].includes(audioLanguage)?audioLanguage:"all";
}
