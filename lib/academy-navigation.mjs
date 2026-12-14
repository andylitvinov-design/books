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
    "id": "artifacts",
    "label": "Artifacts",
    "children": [
      {
        "id": "egyptian",
        "label": "Egyptian"
      },
      {
        "id": "taoist",
        "label": "Taoist"
      }
    ]
  },
  {
    "id": "myvideo",
    "label": "MyVideo",
    "children": []
  }
];
const sectionViews = ["free-reading","deep-analyses","egyptian","taoist","special","myvideo"];
export function academyHref(locale,tab){
 const root="/"+locale+"/academy/principles-of-energywork";
 if(tab==="tao-advice")return "/"+locale+"/shamanica/guidance";
 if(tab==="free")return root;
 if(tab==="master"||tab==="pro")return root+"?program="+tab;
 return root+"?section="+tab;
}
export function resolveAcademySection(raw){return typeof raw==="string"&&sectionViews.includes(raw)?raw:undefined;}
export function academySelection(program,section){
 if(section==="ai-advice"||section==="tao-advice")return {group:"diagnostics",child:"tao-advice"};
 if(section==="free-reading"||section==="deep-analyses")return {group:"diagnostics",child:section};
 if(section==="readings")return {group:"diagnostics"};
 if(section==="egyptian"||section==="taoist")return {group:"artifacts",child:section};
 if(section==="artifacts")return {group:"artifacts"};
 if(section==="rituals")return {group:"study"};
 if(section==="special")return {group:"study",child:"special"};
 if(section==="myvideo")return {group:"myvideo"};
 return {group:"study",child:program==="master"||program==="pro"?program:"free"};
}
