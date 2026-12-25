import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import ts from 'typescript'
const source=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
const stage=source.split('<div className={heroStyles.stageActions}>')[1].split('</div>')[0]
const code=ts.transpileModule('return ('+stage.trim().replace(/^\{|\}$/g,'')+')',{compilerOptions:{jsx:ts.JsxEmit.React,jsxFactory:'h'}}).outputText
const node=(type,props,...children)=>({type,props,children})
const flat=(children)=>children.flat(Infinity).filter(x=>typeof x==='string').join('')
const render=({courseDirection='love',id='carmen',lang='en',courseJoined=false,selectedCourse=null,safeMethod='',goalCourseId=null,clarityDay=null}={})=>{
 const name=id[0].toUpperCase()+id.slice(1)
 const startHref='/'+lang+'/coaching/sessions?coach='+id+'&coachFormat=erotic-fantasies'
 const ctx={h:node,Link:'LandingLink',MyCoachExpressStart:'CoachStart',Heart:'Heart',Mic:'Mic',ArrowRight:'ArrowRight',heroStyles:{talkButton:'yellow'},lang,
  hw:{talk:{en:'Talk now with',ru:'Поговорить с',es:'Hablar con'}[lang]},selectedName:name,
  courseDirection,selected:{id},safeMethod,selectedCourse,courseJoined,goalCourseId,clarityDay,startHref,
  loveCourse:{id:'erotic-fantasies'},catalogCourseHref:course=>'/'+lang+'/my-coach/programs/'+course.id,landingCourseNames:{[lang]:{'erotic-fantasies':'Love course'}},
  courseCopy:{begin:'Begin',details:'Details'}}
 return {result:Function(...Object.keys(ctx),code)(...Object.values(ctx)),startHref,name}
}
test('Love yellow hero opens the selected coach presentation, not a course landing',()=>{
 for(const lang of ['en','ru','es'])for(const id of ['carmen','dion','cleopatra','sofia','mira'])for(const selectedCourse of [null,{id:'erotic-fantasies',publicFormat:true,available:true,title:'Love'},{id:'express-relax',publicFormat:true,available:true,title:'Relax'}])for(const courseJoined of [false,true]){
  const {result,startHref,name}=render({lang,id,selectedCourse,courseJoined})
  assert.equal(result.type,'CoachStart',lang+' '+id)
  assert.equal(result.props.href,startHref)
  assert.equal(result.props['data-my-coach-hero-start'],id)
  if(id==='mira')assert.equal(result.props.embedded,true)
  else assert.ok(flat(result.children).includes(name))
 }
})
test('other directions retain deliberate course-specific and coach routes',()=>{
 const selectedCourse={id:'basic-coaching',publicFormat:true,available:true,title:'Basic'}
 for(const courseDirection of ['relax','business']){
  assert.equal(render({courseDirection,selectedCourse}).result.type,'LandingLink')
  assert.equal(render({courseDirection,selectedCourse:null}).result.type,'CoachStart')
 }
 assert.equal(render({courseDirection:'magic',selectedCourse}).result.type,'CoachStart')
 assert.equal(render({courseDirection:'business',selectedCourse,goalCourseId:'goal_v2_1'}).result.type,'CoachStart')
})
test('compact course cards retain their separate course route and existing presentation helper',()=>{
 assert.match(source,/const startHref = coachPresentationHref\(introductoryCoachHref\(selectedHref\),presentationFormat\)/)
 assert.match(source,/const href=catalogCourseHref\(p,selected\.id\)/)
 assert.match(source,/data-my-coach-course-link=\{id\} href=\{href\}/)
})
