import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/use-coach-portrait-practice.js',import.meta.url),'utf8')
const hook=source.slice(source.indexOf('export function useCoachPortraitPractice')).replace('export function','function')
function fixture(){
 let states=[],refs=[],si=0,ri=0
 const calls=[],timers=new Map(),records=[
  {id:'one',src:'https://example.com/one.mp4',categories:['relax']},
  {id:'two',src:'https://example.com/two.mp4',categories:['relax']},
  {id:'career',src:'https://example.com/three.mp4',categories:['business']},
 ]
 const video={src:'',get currentSrc(){return this.src},play(){calls.push(['play',this.src]);return new Promise(()=>{})},pause(){calls.push(['pause'])},removeAttribute(){this.src='';calls.push(['remove'])},load(){calls.push(['load'])}}
 const context={useState(initial){const i=si++;if(!(i in states))states[i]=i===0?'practice':initial;return [states[i],value=>{states[i]=typeof value==='function'?value(states[i]):value}]},useRef(initial){const i=ri++;return refs[i]??(refs[i]={current:initial})},useEffect(){},useCallback:fn=>fn,
  coachPracticeVideos:(locale,id)=>locale==='ru'&&id==='carmen'?records:locale==='en'&&id==='carmen'?[{id:'en-one',src:'https://example.com/english.mp4',categories:['relax']}]:[],
  feedPracticeMatchesCategory:(item,category)=>!category||item.categories.includes(category),
  document:{visibilityState:'visible'},window:{history:{replaceState(){}}},currentHref:()=>'/ru/my-coach',
  coachPortraitModeHref:href=>href,isCoachFeedOrigin:()=>true,
  setTimeout(fn){const i=timers.size+1;timers.set(i,fn);return i},clearTimeout:i=>timers.delete(i)}
 const run=runInNewContext(hook+'\n;useCoachPortraitPractice',context)
 const render=(locale='ru',id='carmen')=>{si=0;ri=0;const view=run(true,id,locale);view.video.current=video;return view}
 return {render,calls,timers,video}
}
test('same-coach meditation list selects the next released clip without autoplay or stale previous callbacks',()=>{
 const f=fixture();let v=f.render()
 assert.equal(v.track.id,'one');assert.equal(v.trackCount,3);assert.equal(v.trackIndex,0)
 v.toggle();assert.deepEqual(f.calls[0],['play','https://example.com/one.mp4'])
 const old=v.events
 assert.equal(v.moveTrack(1),true);v=f.render()
 assert.equal(v.track.id,'two');assert.equal(v.trackIndex,1);assert.equal(v.status,'idle')
 assert.equal(f.calls.filter(c=>c[0]==='play').length,1)
 old.onPlaying({currentTarget:f.video});assert.equal(f.render().status,'idle')
 v.toggle();assert.deepEqual(f.calls.at(-1),['play','https://example.com/two.mp4'])
})
test('category, language and coach scope filters never carry an unrelated selection or substitute another video',()=>{
 const f=fixture();let v=f.render()
 v.moveTrack(1);v=f.render();assert.equal(v.track.id,'two')
 v.chooseCategory('business');v=f.render();assert.equal(v.track.id,'career');assert.equal(v.trackCount,1)
 assert.equal(v.moveTrack(1),false)
 v.chooseCategory('relax');v=f.render();assert.equal(v.track.id,'one');assert.equal(v.trackCount,2)
 v.moveTrack(1);v=f.render();assert.equal(v.track.id,'two')
 v=f.render('en');assert.equal(v.track.id,'en-one');assert.equal(v.trackCount,1)
 v=f.render('es');assert.equal(v.track,null);assert.equal(v.trackCount,0);assert.equal(v.moveTrack(1),false)
 v=f.render('ru','dion');assert.equal(v.track,null)
 assert.equal(f.calls.filter(c=>c[0]==='play').length,0)
})
