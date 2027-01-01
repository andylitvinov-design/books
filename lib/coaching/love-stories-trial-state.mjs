// Local literary sample only. No provider, account, clock, persistence or course admission.
export function createLoveStoriesTrialState(){return {stage:"intro",settingId:null,detailId:null,endingIndex:null,qualityId:null}}
export function loveStoriesTrialTransition(state,action,model){
 if(!state||!action||typeof action.type!=="string")return state;
 if(action.type==="reset")return createLoveStoriesTrialState();
 if(action.type==="stop")return {...createLoveStoriesTrialState(),stage:"stopped"};
 switch(state.stage){
  case "intro":return action.type==="adult-confirmed"?{...state,stage:"setting"}:state;
  case "setting":return action.type==="setting"&&model.settings.some(s=>s.id===action.value)?{...state,settingId:action.value,stage:"method"}:state;
  case "method":return action.type==="allow"?{...state,stage:"opening"}:action.type==="decline"?{...createLoveStoriesTrialState(),stage:"stopped"}:state;
  case "opening":return action.type==="detail"&&(action.value===null||model.details.some(s=>s.id===action.value))?{...state,detailId:action.value,stage:"development"}:state;
  case "development":return action.type==="next"?{...state,stage:"turning"}:state;
  case "turning":return action.type==="ending"&&(action.value===null||Number.isInteger(action.value)&&action.value>=0&&action.value<(model.settings.find(s=>s.id===state.settingId)?.endings.length??0))?{...state,endingIndex:action.value,stage:"ending"}:state;
  case "ending":return action.type==="next"?{...state,stage:"reflection"}:state;
  case "reflection":return action.type==="quality"&&(action.value===null||model.qualities.some(s=>s.id===action.value))?{...state,qualityId:null,stage:"done"}:state;
  default:return state;
 }
}
