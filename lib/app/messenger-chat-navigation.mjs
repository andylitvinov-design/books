export const PERSONAL_CHAT_TABS=Object.freeze(['coaches','courses','orders'])
export function messengerSection(query){
 const section=query.get('section')
 if(section==='clients'||query.has('requestId')||query.has('to')||query.has('tab'))return 'clients'
 if(section==='orders'||query.has('order')||section==='chats'&&query.get('chatTab')==='orders')return 'orders'
 return section==='news'?'news':section==='chats'?'chats':'ai'
}
export function messengerChatTab(query){
 return messengerSection(query)==='orders'?'orders':query.get('section')==='chats'&&query.get('chatTab')==='courses'?'courses':'coaches'
}
export function setMessengerSection(query,section,chatTab,selectedOrder){
 query.set('section',section==='orders'?'chats':section)
 if(section==='orders')query.set('chatTab','orders')
 else if(section==='chats'&&chatTab==='courses')query.set('chatTab','courses')
 else query.delete('chatTab')
 if(section!=='clients')for(const key of ['tab','to','requestId'])query.delete(key)
 if(section==='orders'&&selectedOrder)query.set('order',selectedOrder)
 else query.delete('order')
 return query
}
export function stepPersonalChatTab(current,key){
 const tabs=PERSONAL_CHAT_TABS,index=tabs.indexOf(current)
 if(index<0)return null
 return key==='Home'?tabs[0]:key==='End'?tabs.at(-1):key==='ArrowLeft'?tabs[(index+tabs.length-1)%tabs.length]:key==='ArrowRight'?tabs[(index+1)%tabs.length]:null
}
