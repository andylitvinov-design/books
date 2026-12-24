import test from 'node:test'
import './messenger-telegram-first-entry.test.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const page=read('app/[locale]/app/messages/page.tsx')
const hub=read('components/app/messages-hub.jsx')
const simple=read('components/app/messages-simple-inbox.jsx')
const orders=read('components/app/messages-orders-clients.jsx')
const nav=read('components/unified-mobile-dock.tsx')
const css=read('app/[locale]/app/messages/messages-page.css')
test('default EN/RU/ES messages route renders one Orders / Clients hub',()=>{
  assert.match(page,/const query=await searchParams/)
  assert.match(page,/<MessagesOrdersClients locale=\{locale\}>/)
  assert.match(page,/<MessagesHub locale=\{locale\} embedded\/>/)
  assert.match(page,/Legacy \?order=/)
  assert.match(page,/if\(!\['en','ru','es'\]\.includes\(locale\)\)notFound\(\)/)
  assert.doesNotMatch(page,/showOrders\?<MessagesOrdersClients/)
  assert.doesNotMatch(page,/hh-messages-context-nav/)
  assert.doesNotMatch(page,/MessagesBottomNavigation/)
})
test('approved Messenger preserves existing CRM plus direct and client request auth, not a fake chat',()=>{
  assert.match(hub,/if\(ownerAccountId\)\{[\s\S]*?const ownerInbox=<MessagesSimpleInbox/)
  assert.match(hub,/if\(!embedded\)return ownerInbox/)
  assert.match(hub,/data-embedded-owner-messages[\s\S]*?data-owner-telegram-settings-shortcut/)
  assert.match(simple,/data-simple-messages/)
  assert.match(simple,/className=\{selectedKey===row\.key\?styles\.personSelected:styles\.person\}/)
  assert.match(simple,/<CrmMessengerPanel/)
  assert.match(simple,/<DirectMessageInbox/)
  assert.match(simple,/<PracticeRequestConversation/)
  assert.match(orders,/data-orders-clients-hub/)
  assert.match(orders,/hidden=\{section!=='ai'\}/)
  assert.match(orders,/if\(!\['ai','orders','clients','news','chats'\]\.includes\(value\)\)return/)
  assert.match(orders,/id="hh-personal-chats-panel"/)
  assert.match(orders,/const chatsOpen=section==='chats'\|\|section==='orders'/)
  assert.match(orders,/id="hh-personal-chats-panel"[^>]*hidden=\{!chatsOpen\}/)
  assert.match(orders,/chatsOpen&&<PersonalChats/)
  assert.match(orders,/id="hh-news-panel"/)
  assert.match(orders,/section==='news'/)
  assert.match(orders,/setMessengerSection\(url\.searchParams,value,nextChatTab,selectedId\)/)
  assert.match(page,/<MessagesOrdersClients locale=\{locale\}>/)
  assert.doesNotMatch(page,/fetch\(|localStorage|sessionStorage|forcePaid|sendOneMessengerMessage/)
})
test('new mobile labels and compact orders escape are correct for RU/EN/ES',()=>{
  for(const label of ['Переписка','Заявки','Conversations','Requests','Conversaciones','Solicitudes'])
    assert.ok((simple+hub).includes(label),label)
  // The approved dock now exposes My Tests and AI Coach; Messenger remains an independent route.
  for(const label of ['Мои тесты','My Tests','Mis tests','ИИ-коуч','AI Coach','Coach IA'])
    assert.ok(nav.includes(label),label)
  assert.ok(nav.includes('tests: ClipboardCheck'))
  assert.match(page,/<MessagesHub locale=\{locale\} embedded\/>/)
  for(const label of ['Мои заказы','Мои клиенты','Mis pedidos','My orders'])
    assert.ok(orders.includes(label),label)
  assert.match(css,/hh-messages-context-link/) // stale CSS is harmless during migration
  assert.match(css,/min-height:44px/)
  assert.match(css,/data-detail-open="true"/)
  assert.match(css,/data-thread-open="true"/)
  assert.ok(css.includes('data-hh-mobile-keyboard-open="true"'))
  assert.ok(!css.includes(':has(input:focus,textarea:focus)'))
  assert.match(css,/env\(safe-area-inset-bottom\)/)
})
test('page renders valid Next TSX and order branch remains explicit',()=>{
  const result=ts.transpileModule(page,{
    fileName:'app/[locale]/app/messages/page.tsx',reportDiagnostics:true,
    compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},
  })
  const errs=(result.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error)
  assert.deepEqual(errs.map(e=>ts.flattenDiagnosticMessageText(e.messageText,' ')),[])
})
