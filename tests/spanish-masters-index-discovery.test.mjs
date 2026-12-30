import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('Spanish masters directory is independently discoverable without inventing Spanish practitioner routes',()=>{
 const sitemap=read('app/sitemap.ts'),page=read('app/[locale]/masters/page.tsx')
 assert.match(page,/canonical: `\/\$\{locale\}\/masters`/)
 assert.match(page,/es: "\/es\/masters"/)
 assert.match(page,/if \(!isPublicLocale\(locale\)\) notFound\(\)/)
 assert.match(page,/Mentores y artículos/)
 const start=sitemap.indexOf('const addedVisitorJourneys =')
 const end=sitemap.indexOf('const verifiedEventPages',start)
 assert.ok(start>=0&&end>start)
 const code=sitemap.slice(start,end).replace(' as const','')+'\naddedVisitorJourneys'
 const actual=runInNewContext(code)
 assert.deepEqual(Array.from(actual),['/en/temple-insights','/en/tests','/en/mytube','/ru/temple-insights','/ru/tests','/ru/mytube','/es/temple-insights','/es/tests','/es/mytube','/es/masters'])
 const staticPaths=sitemap.match(/const publicPaths = \[([\s\S]*?)\];/)?.[1]
 assert.ok(staticPaths)
 assert.match(staticPaths,/\.\.\.addedVisitorJourneys/)
 assert.doesNotMatch(staticPaths,/\/es\/masters\//)
 assert.doesNotMatch(sitemap,/for \(const locale of \['en','ru','es'\]\) \{\s*const practitioners/)
})
