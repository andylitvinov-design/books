import {canonicalCoachCourseId} from './coaching/course-catalog.mjs'
// One shared public/mobile-app destination map. Routing is presentation-only;
// account authorization remains enforced by existing Cabinet/Practice endpoints.
export const UNIFIED_DOCK_IDS=Object.freeze(["business","services","coach","chats","practice","tests","profile"]);
const LOCALES=new Set(["ru","en","es"]);
const selfDiscoveryDockPath = pathname => /^\/(?:ru|en|es)\/my-coach\/programs\/(?:personality-assessment|self-discovery)\/?$/.test(pathname);
const coachProgramDockPath = pathname => {
  const match = /^\/(?:ru|en|es)\/my-coach(?:\/programs(?:\/([a-z-]+))?)?\/?$/.exec(pathname)
  return Boolean(match && (!match[1] || canonicalCoachCourseId(match[1]) || ['love','health'].includes(match[1])))
}
// The installed homepage shares the application dock; the public website
// still renders the editorial seven-item nav outside standalone mode.
export function isUnifiedMobileDockHomePath(pathname=""){
  return pathname==="/" || /^\/(?:ru|en|es)\/?$/.test(pathname);
}
// The same seven destinations now replace the old editorial mobile bar on
// ordinary public routes. Never expose the dock on protected/checkout paths.
const PUBLIC_EDITORIAL_SECTIONS=new Set(["about","academy","articles","books","contact","courses","dao","events","explore","holistic-support","homeopathy","install","library","masters","meditations","my-coach","my-page","mytube","personality-profiles","practice","pro","relationships","services","shop","talismans","temple-channels","temple-insights","temple-support","tests","toronto","u","video-studio","wu-xing"]);
export function isUnifiedMobileDockEditorialPath(pathname=""){
  if(/^\/books(?:\/|$)/.test(pathname))return true;
  const match=/^\/(?:ru|en|es)\/([^/?#]+)(?:\/|$)/.exec(pathname);
  if(!match)return false;
  if(match[1]==="client")return /^\/(?:ru|en|es)\/client(?:\/tests)?\/?$/.test(pathname);
  // A typo such as mandala-evil must not turn an unrecognized subroute into an app dock.
  if(match[1]==="holistic-support")return /^\/(?:ru|en|es)\/holistic-support(?:\/?$|\/(?:agent|voice-message|voice-studio)(?:\/|$))/.test(pathname);
  return PUBLIC_EDITORIAL_SECTIONS.has(match[1]);
}
export function isUnifiedMobileDockAppPath(pathname=""){
  return isUnifiedMobileDockHomePath(pathname)
    || /^\/(?:ru|en|es)\/programs\/(?:clarity|goal|business|reiki)\/?$/.test(pathname)
    || /^\/(?:ru|en|es)\/masters\/?$/.test(pathname) || selfDiscoveryDockPath(pathname) || coachProgramDockPath(pathname)
    || /^\/(?:ru|en|es)\/business\/?$/.test(pathname)
    // Existing Reiki routes retain the app dock under Academy after the Business move.
    || /^\/(?:ru|en|es)\/academy\/principles-of-energywork\/?$/.test(pathname)
    || /^\/(?:ru|en|es)\/academy\/reiki\/yggdrasil\/(?:instructor-course|temple-magic|eastern-magic|western-magic|rune-magic|higher-magic)\/?$/.test(pathname)
    || /^\/(?:ru|en|es)\/services(?:\/|$)/.test(pathname)
    || /^\/(?:ru|en|es)\/shamanica(?:\/|$)/.test(pathname)
    || /^\/(?:ru|en|es)\/(?:mytube|practice|personality-profiles|temple-insights|holistic-support\/(?:mobile|mandala))(?:\/|$)/.test(pathname)
    || /^\/(?:ru|en|es)\/development-vectors\/?$/.test(pathname)
    || /^\/(?:ru|en|es)\/app\/?$/.test(pathname)
    || /^\/(?:ru|en|es)\/app\/(?:messages|portrait|practice|settings|consultations|course|courses|my-course|materials|portfolio|tests|history|results|my-coaching-plan)(?:\/|$)/.test(pathname);
}
export function isUnifiedMobileDockPath(pathname=""){
  return isUnifiedMobileDockAppPath(pathname)||isUnifiedMobileDockEditorialPath(pathname);
}
export function unifiedMobileDockActive(pathname="",hash=""){
  if(/^\/(?:ru|en|es)\/programs\/(?:clarity|goal|business|reiki)\/?$/.test(pathname))return "coach";
  if(/^\/(?:ru|en|es)\/business\/?$/.test(pathname))return "business";
  if(/^\/(?:ru|en|es)\/services\/business-consulting(?:\/|$)/.test(pathname))return "business";
  if(/^\/(?:ru|en|es)\/services(?:\/|$)/.test(pathname))return "services";
  if(/^\/(?:ru|en|es)\/(?:tests|client\/tests|app\/tests)(?:\/|$)/.test(pathname))return "tests";
  if(selfDiscoveryDockPath(pathname))return "tests";
  if(coachProgramDockPath(pathname))return "coach";
  if(/^\/(?:ru|en|es)\/mytube(?:\/|$)/.test(pathname))return null;
  if(/^\/(?:ru|en|es)\/academy\/principles-of-energywork(?:\/|$)/.test(pathname))return "practice";
  if(/^\/(?:ru|en|es)\/academy\/reiki\/yggdrasil\/(?:instructor-course|temple-magic|eastern-magic|western-magic|rune-magic|higher-magic)\/?$/.test(pathname))return "practice";
  // MyVideo is a Profile tool; preserve the independent AI Director deep link.
  if(/^\/(?:ru|en|es)\/holistic-support\/mandala(?:\/|$)/.test(pathname))
    return hash==="#video-director-chat"?null:"profile";
  if(/^\/(?:ru|en|es)\/video-studio(?:\/|$)/.test(pathname))return "profile";
  if(/^\/(?:ru|en|es)\/(?:holistic-support\/mobile|temple-insights)(?:\/|$)/.test(pathname))return "practice";
  // Work is the Profile mode; the protected Practice editor keeps Study.
  if(/^\/(?:ru|en|es)\/practice(?:\/|$)/.test(pathname))return "profile";
  if(/^\/(?:ru|en|es)\/shamanica(?:\/|$)/.test(pathname))return "practice";
  if(/^\/(?:ru|en|es)\/app\/practice(?:\/|$)/.test(pathname))return "practice";
  if(/^\/(?:ru|en|es)\/app\/messages(?:\/|$)/.test(pathname))return "chats";
  if(/^\/(?:ru|en|es)\/my-page\/?$/.test(pathname))return "profile";
  if(/^\/(?:ru|en|es)\/development-vectors\/?$/.test(pathname))return "profile";
  if(/^\/(?:ru|en|es)\/personality-profiles(?:\/|$)/.test(pathname))return "profile";
  if(/^\/(?:ru|en|es)\/app(?:\/|$)/.test(pathname))return "profile";
  return null;
}
export function unifiedMobileDockHref(locale,id){
  if(!LOCALES.has(locale)||!UNIFIED_DOCK_IDS.includes(id))return null;
  const prefix="/"+locale;
  switch(id){
    case "chats": return prefix+"/app/messages?section=chats";
    case "business": return prefix+"/business";
    case "tests": return prefix+"/my-coach/programs/personality-assessment";
    case "practice": return prefix+"/shamanica";
    case "coach": return prefix+"/my-coach";
    case "profile": return prefix+"/my-page";
    case "services": return prefix+"/services";
    default: return null;
  }
}
