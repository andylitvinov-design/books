import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const root=new URL('../',import.meta.url)
const read=f=>readFileSync(new URL(f,root),'utf8')
function compile(file,modules){
 const m={exports:{}}
 const js=ts.transpileModule(read(file),{fileName:file.replace(/.mjs$/,'.js'),compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS}}).outputText
 new Function('require','module','exports',js)(id=>{if(!(id in modules))throw Error('unexpected dependency: '+id);return modules[id]},m,m.exports)
 return m.exports
}
const coaches=['mira','max','sofia','alex','merlin','harry','genie','caesar','dion','carmen','cleopatra']
const aliases={NEW_YEAR_DREAM_ID:'new-year-dream-session',NEW_YEAR_DREAM_LIVE_ID:'module_new_year_dream_live_v1'}
const route=compile('lib/coaching/meditation-live-entry.mjs',{
 './public-persona-ids.mjs':{PUBLIC_COACH_PERSONA_IDS:coaches},
 './standard-scenario-public.mjs':{standardScenarioTopic:id=>id===aliases.NEW_YEAR_DREAM_LIVE_ID?{id}:null,DREAMS_PROGRAM:null},
 './coach-tarot-session-id.mjs':{TAROT_SESSION_ID:'module_tarot_session_v1'},
 './new-year-dream-session.mjs':aliases
})
function harness(locale,coach,overrides={}){
 const slots=[],calls=[];let i=0
 const React={useState:v=>{const n=i++;if(!(n in slots))slots[n]=v;return [slots[n],x=>slots[n]=typeof x==='function'?x(slots[n]):x]},useRef:v=>{const n=i++;if(!(n in slots))slots[n]={current:v};return slots[n]},useId:()=>String(i++),useEffect:()=>{i++}}
 const jsx=(type,props)=>({type,props})
 const legacy='/'+locale+'/my-coach/programs/'+aliases.NEW_YEAR_DREAM_ID+'?coach='+encodeURIComponent(coach)
 const row={id:aliases.NEW_YEAR_DREAM_ID,title:'New Year Meditation',status:null,href:legacy,...overrides}
 const Component=compile('components/native-session-type-picker.jsx',{
  react:React,'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},
  'lucide-react':{ChevronDown:'chevron',Check:'check'},
  '@/lib/coach-program-comparison.mjs':{getVisibleCoachPrograms:()=>({programs:[]})},
  '@/lib/coaching/my-coach-course-menu.mjs':{coachCourseMenuEntries:()=>[row]},
  '@/lib/coaching/express-relax-completion.mjs':{expressRelaxSessionHref:()=>null},
  '@/lib/coaching/meditation-live-entry.mjs':route,
  './native-session-type-picker.module.css':{default:{}}
 }).default
 let tree
 const render=()=>{i=0;tree=Component({locale,personaId:coach,currentId:'express-relax',currentName:'Relax',onConfirm:x=>calls.push(x)})}
 function walk(x,out=[]){if(Array.isArray(x))for(const v of x)walk(v,out);else if(x&&typeof x==='object'){out.push(x);walk(x.props?.children,out)}return out}
 const button=attr=>walk(tree).find(x=>x.type==='button'&&x.props[attr]!==undefined)
 render();button('data-native-session-type-trigger').props.onClick();render()
 const option=button('data-native-session-type-option')
 if(!option.props.disabled){option.props.onClick();render();button('data-native-session-type-confirm-yes').props.onClick({});}
 return {legacy,calls,disabled:option.props.disabled}
}
for(const locale of ['ru','en'])for(const coach of coaches)test('native header selects canonical New Year voice '+locale+' '+coach,()=>{
 const h=harness(locale,coach);assert.equal(h.calls.length,1)
 assert.equal(h.calls[0].href,'/'+locale+'/coaching/sessions?coach='+coach+'&goalCourse='+aliases.NEW_YEAR_DREAM_LIVE_ID)
})
test('Spanish guided route is preserved',()=>{const h=harness('es','carmen');assert.equal(h.calls[0].href,h.legacy)})
test('closed row remains unavailable',()=>{const h=harness('ru','carmen',{href:null,status:'Closed'});assert.equal(h.disabled,true);assert.equal(h.calls.length,0)})
test('different route is not rewritten',()=>{const h=harness('ru','carmen',{href:'/ru/other'});assert.equal(h.calls[0].href,'/ru/other')})
test('unregistered coach does not create voice admission',()=>{const h=harness('ru','unregistered');assert.equal(h.calls[0].href,h.legacy)})
