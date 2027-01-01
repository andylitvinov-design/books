import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {messengerSection,messengerChatTab,setMessengerSection,stepPersonalChatTab,PERSONAL_CHAT_TABS} from '../lib/app/messenger-chat-navigation.mjs'
const query=(s='')=>new URLSearchParams(s)
const order='123e4567-e89b-42d3-a456-426614174000'
test('Chats owns the orders tab and legacy protected links select the same folder',()=>{
 for(const q of ['section=orders','section=orders&order='+order,'section=chats&chatTab=orders','order='+order]){
  assert.equal(messengerSection(query(q)),'orders')
  assert.equal(messengerChatTab(query(q)),'orders')
 }
 assert.equal(messengerChatTab(query('section=chats&chatTab=courses')),'courses')
 assert.equal(messengerChatTab(query('section=chats&chatTab=invalid')),'coaches')
 assert.equal(messengerSection(query('tab=chats')),'clients')
 assert.equal(messengerSection(query('section=chats&chatTab=orders&requestId='+order)),'clients')
 assert.equal(messengerSection(query()),'ai')
})
test('moving between folders removes unrelated query fields but preserves the order id on order navigation',()=>{
 const q=query('section=clients&tab=requests&to=person&requestId=xxx&filter=keep')
 setMessengerSection(q,'orders',null,order)
 assert.equal(q.toString(),'section=chats&filter=keep&chatTab=orders&order='+order)
 setMessengerSection(q,'chats','courses',order)
 assert.equal(q.toString(),'section=chats&filter=keep&chatTab=courses')
 setMessengerSection(q,'ai',null,order)
 assert.equal(q.toString(),'section=ai&filter=keep')
})
test('keyboard cycles the three inner tabs in sequence',()=>{
 assert.deepEqual(PERSONAL_CHAT_TABS,['coaches','courses','orders'])
 assert.equal(stepPersonalChatTab('orders','ArrowRight'),'coaches')
 assert.equal(stepPersonalChatTab('coaches','ArrowLeft'),'orders')
 assert.equal(stepPersonalChatTab('courses','End'),'orders')
 assert.equal(stepPersonalChatTab('courses','Home'),'coaches')
 assert.equal(stepPersonalChatTab('courses','Enter'),null)
})
test('one order panel retains the existing guest and owner detail paths',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const parent=read('components/app/messages-orders-clients.jsx'),child=read('components/app/personal-chats.jsx')
 assert.equal((parent.match(/id="hh-orders-panel"/g)||[]).length,1)
 assert.doesNotMatch(parent,/aria-controls="hh-orders-panel"/)
 assert.match(parent,/<div id="hh-personal-chats-panel"[\s\S]*<div id="hh-orders-panel"[^>]*aria-labelledby="personal-chats-tab-orders"/)
 assert.match(parent,/MessengerGuestGate locale=\{locale\} section="orders"/)
 assert.match(parent,/PracticeRequestConversation key=\{selected.id\} requestId=\{selected.id\} accountId=\{ordersData.accountId\}/)
 assert.match(child,/id==='orders'\?'hh-orders-panel'/)
 assert.match(child,/tab!=='orders'&&<ChatNewPicker/)
})
