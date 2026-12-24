import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as inbox from '../lib/app/messages-inbox-tabs.mjs'
const {filterInboxRows,normalizeMessagesTab}=inbox

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

test('provider leads and account-bound requests appear in the real chat without duplicating rows',()=>{
  const rows=[
    {key:'crm:1',kind:'crm',lifecycle:'client',name:'Telegram Andy'},
    {key:'crm:5',kind:'crm',lifecycle:'lead',name:'Telegram service lead'},
    {key:'direct:2',kind:'direct',name:'Member Andy'},
    {key:'business:3',kind:'business',name:'Business request'},
    {key:'request:4',kind:'request',name:'Site consultation',item:{accountRequest:true}},
    {key:'request:6',kind:'request',name:'Public guest enquiry',item:{requestKind:'public'}},
  ]
  const chats=filterInboxRows(rows,'chats')
  const requests=filterInboxRows(rows,'requests')
  assert.deepEqual(chats.map(x=>x.key),['crm:1','crm:5','direct:2','request:4'])
  assert.deepEqual(requests.map(x=>x.key),['crm:5','business:3','request:4','request:6'])
  assert.equal(new Set(chats.map(x=>x.key)).size,chats.length)
  assert.equal(new Set(requests.map(x=>x.key)).size,requests.length)
  assert.strictEqual(chats[1],requests[0],'one CRM thread, not a copied lead')
  assert.strictEqual(chats[3],requests[2],'one account-bound conversation, not a copied request')
  assert.deepEqual(filterInboxRows(rows,'chats','public guest'),[])
  assert.deepEqual(filterInboxRows(rows,'requests','business request').map(x=>x.key),['business:3'])
  assert.deepEqual(filterInboxRows(rows,'chats','andy').map(x=>x.key),['crm:1','direct:2'])
  assert.deepEqual(filterInboxRows(rows,'chats','telegram').map(x=>x.key),['crm:1','crm:5'])
  assert.deepEqual(filterInboxRows(rows,'requests','telegram').map(x=>x.key),['crm:5'])
  assert.deepEqual(filterInboxRows(rows,'chats','no-match'),[])
  assert.deepEqual(filterInboxRows([], 'requests'),[])
  assert.deepEqual(filterInboxRows(null,'requests'),[])
  assert.equal(normalizeMessagesTab('unknown'),'chats')
  assert.equal(normalizeMessagesTab('requests'),'requests')
  assert.deepEqual(filterInboxRows([{kind:'unknown',name:'X'}],'requests'),[])
  assert.deepEqual(filterInboxRows([{kind:'request',name:'Incomplete'}],'chats'),[])
  // Unknown request kinds must fail closed; a guest cannot obtain a private
  // composer merely because requestKind is absent or not exactly 'public'.
  const unverified=[
    {kind:'request',name:'Partial guest',item:{}},
    {kind:'request',name:'Unverified legacy',item:{requestKind:'legacy'}},
    {kind:'request',name:'Explicit non-account',item:{accountRequest:false}},
    {kind:'request',name:'Inconsistent guest',item:{accountRequest:true,requestKind:'public'}},
  ]
  assert.deepEqual(filterInboxRows(unverified,'chats'),[])
  assert.equal(filterInboxRows(unverified,'requests').length,unverified.length)
})

test('owner tabs are linked, accessible and URL-backed without unmounting chat state',()=>{
  const source=read('components/app/messages-simple-inbox.jsx')
  const css=read('components/app/messages-simple-inbox.module.css')
  assert.match(source,/role="tablist" aria-label=\{t.tabs\}/)
  assert.match(source,/lifecycle:item\.lifecycle/)
  assert.match(source,/hidden=\{Boolean\(selected\)&&!embedded&&!inMessagesTab\(selected,tab\)\}/)
  assert.match(css,/\.detail\[hidden\]\{display:none!important\}/)
  assert.match(source,/aria-selected=\{tab===id\}/)
  assert.match(source,/role="tabpanel"/)
  assert.match(source,/aria-controls="hh-simple-list-panel"/)
  // Browser back/forward and Next URL updates must restore the canonical
  // folder without overriding an explicitly selected request's own folder.
  assert.match(source,/const routeParams=useSearchParams\(\)/)
  assert.match(source,/const routeTab=normalizeMessagesTab\(routeParams.get\('tab'\)\)/)
  assert.match(source,/if\(!routeRequestId\)setTab\(routeTab\)/)
  assert.match(source,/\},\[accountId,routeTab,routeRequestId\]\)/)
  assert.match(source,/url.searchParams.set\('tab','requests'\)/)
  assert.match(source,/url.searchParams.delete\('tab'\)/)
  assert.match(source,/setOpenDetail\(false\)/)
  assert.match(source,/\},\[openDetail\]\) \/\/ Tabs collapse/)
  assert.doesNotMatch(source,/switchTab=.*setSelectedKey\(''\)/s)
  for(const term of ["chats:'Conversations'","requestsTab:'Requests'","chats:'Переписка'","requestsTab:'Заявки'","chats:'Recibidos'","requestsTab:'Solicitudes'"])
    assert.ok(source.includes(term),term)
  assert.match(css,/\.shell\[data-detail-open="true"\] \.tabs\{display:none\}/)
  assert.match(css,/\.tabs button\[aria-selected="true"\]/)
})

test('request composer is shown only when the same request is eligible for a protected conversation',()=>{
  const source=read('components/app/messages-simple-inbox.jsx')
  assert.match(source,/inMessagesTab\(selected,'chats'\)\s*\?\s*<PracticeRequestConversation/)
})

test('both inbox tabs report website loading and failure even when CRM is ready',()=>{
  assert.equal(typeof inbox.inboxSourceStatus,'function')
  assert.deepEqual(inbox.inboxSourceStatus({websiteLoading:true}),{loading:true,unavailable:false})
  assert.deepEqual(inbox.inboxSourceStatus({websiteUnavailable:true}),{loading:false,unavailable:true})
  assert.deepEqual(inbox.inboxSourceStatus({crmLoading:true}),{loading:true,unavailable:false})
  assert.deepEqual(inbox.inboxSourceStatus({crmError:true}),{loading:false,unavailable:true})
  assert.deepEqual(inbox.inboxSourceStatus({}),{loading:false,unavailable:false})
  const source=read('components/app/messages-simple-inbox.jsx')
  assert.match(source,/inboxSourceStatus\(\{websiteLoading,websiteUnavailable,/)
  assert.match(source,/!tabTotal&&!tabLoading&&!sourcesUnavailable/)
  assert.match(source,/websiteUnavailable&&<p role="alert"/)
  assert.match(source,/\{tabLoading\?<p className=\{styles\.info\} role="status">\{t\.loading\}/)
  assert.match(source,/crmState\.error&&<p role="alert" className=\{styles\.info\}>\{t\.crmUnavailable\}/)
})

test('Work Requests opens existing messenger enquiries instead of the legacy practice pane',()=>{
  const practice=read('components/practice-showcase.jsx')
  const inbox=read('components/app/messages-simple-inbox.jsx')
  const css=read('components/app/messages-simple-inbox.module.css')
  assert.ok(practice.includes("requests:'/' + locale + '/app/messages?section=clients&tab=requests',"))
  assert.ok(!practice.includes("requests:root + '?panel=requests'"))
  // Two Work navigation rows are rendered from shared data, not three copies
  // of the literal openAction('requests') handler in one JSX file.
  const workIntro=read('components/practice-work-profile-intro.jsx')
  // The 2026 Work Profile uses one photographic card registry rather than
  // the retired TABS/ACTIONS rows; preserve the real Requests-to-CRM action.
  assert.ok(workIntro.includes("{key:'requests',label:'requests',hint:'requestsHint',Icon:ClipboardList"))
  assert.match(workIntro,/CARDS\.map\(/)
  assert.match(workIntro,/onClick=\{\(\)=>onAction\(key\)\}/)
  assert.match(workIntro,/data-work-card=\{key\}/)
  assert.match(practice,/<PracticeWorkProfileIntro locale=\{locale\} onAction=\{openAction\}/,
    'Requests card uses the same authenticated route map through Work Profile');
  assert.ok(inbox.includes("const requestFocus=embedded&&tab==='requests'"))
  assert.ok(inbox.includes("!requestFocus||inMessagesTab(row,'requests')"))
  assert.ok(inbox.includes("{requestFocus&&<div className={styles.requestFocus}"))
  assert.ok(inbox.includes("onClick={()=>switchTab('chats')}"))
  assert.ok(inbox.includes("tab==='requests'?t.emptyRequests"))
  assert.ok(css.includes('.requestFocus button:focus-visible'))
})
