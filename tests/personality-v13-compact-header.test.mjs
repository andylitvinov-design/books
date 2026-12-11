import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

test('Self Discovery V13 uses the shared single inline Daybook iHelp and restores focus',()=>{
 const hub=read('components/app/personality-assessment-v13-hub.jsx')
 const help=read('components/sitewide-ihelp.tsx')
 const css=read('components/sitewide-ihelp.module.css')
 assert.equal((hub.match(/data-daybook-inline-help/g)||[]).length,1)
 assert.ok(hub.includes('data-daybook-inline-help aria-label="iHelp" aria-haspopup="dialog" aria-controls="hh-ihelp-panel"'))
 assert.ok(hub.includes("new Event('hh:open-ihelp')"))
 assert.ok(css.includes(':global(body:has([data-daybook-inline-help])) .launcher{display:none!important}'))
 assert.ok(help.includes('[data-daybook-inline-help]'))
 assert.ok(help.includes('window.addEventListener("hh:open-ihelp",onBusinessHelp)'))
})

test('V13 hero has a compact content-driven height and keeps full-width localized title and touch targets',()=>{
 const css=read('components/app/personality-v13-path.module.css')
 assert.ok(css.includes('.page[data-personality-assessment-v13-hub]{padding-top:0;margin-block:0}'))
 assert.match(css,/\.hero\{[^}]*padding:0 14px 7px;[^}]*min-height:0;/)
 assert.match(css,/\.hero h1\{[^}]*max-width:100%;[^}]*margin:1px 0 2px;/)
 assert.match(css,/\.brand>a\{[^}]*width:44px;height:44px;/)
 assert.match(css,/\.page \.brand button\{min-height:44px;/)
 assert.doesNotMatch(css,/min-height:178px|margin:23px 0 7px/)
})

test('V13 header exposes a compact localized page-language selector without changing course URL state',()=>{
 const hub=read('components/app/personality-assessment-v13-hub.jsx')
 const css=read('components/app/personality-v13-path.module.css')
 assert.equal((hub.match(/data-v13-page-language/g)||[]).length,1)
 assert.ok(hub.includes('value={locale} disabled={busy}'))
 for(const lang of ['en','ru','es'])assert.ok(hub.includes('<option value="'+lang+'" lang="'+lang+'">'+lang.toUpperCase()+'</option>'))
 const handler=hub.match(/data-v13-page-language[\s\S]*?onChange=\{event=>\{([\s\S]*?)\}\}>/)[1]
 const navigate=new Function('event','locale','window',handler)
 for(const from of ['en','ru','es'])for(const to of ['en','ru','es','invalid']){
  let destination=null
  navigate({target:{value:to}},from,{location:{pathname:'/'+from+'/app/daybook/self-discovery',search:'?version=13',hash:'#lesson-2',assign:value=>{destination=value}}})
  assert.equal(destination,from===to||to==='invalid'?null:'/'+to+'/app/daybook/self-discovery?version=13#lesson-2')
 }
 assert.match(css,/\.page \.brand \.language\{[^}]*min-height:44px;[^}]*width:55px;/)
})
