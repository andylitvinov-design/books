// IndexedDB can remain blocked indefinitely in an embedded Safari browser.
// Fail closed and release any late-opened database; never retry a capture.
export function localCapture(action,blob,{factory,timeoutMs=5000}={}){
 return new Promise((resolve,reject)=>{
  let settled=false,db,tx
  const timer=setTimeout(()=>finish(Error('LOCAL_ARCHIVE_TIMEOUT')),timeoutMs)
  function finish(error,value){
   if(settled)return
   settled=true;clearTimeout(timer)
   if(error){try{tx?.abort()}catch{}}
   try{db?.close()}catch{}
   if(error)reject(error);else resolve(value)
  }
  try{
   const idb=factory??globalThis.indexedDB
   if(!idb)throw Error('LOCAL_ARCHIVE_UNAVAILABLE')
   const req=idb.open('hh-caesar-editorial-capture-v1',1)
   req.onblocked=()=>finish(Error('LOCAL_ARCHIVE_BLOCKED'))
   req.onerror=()=>finish(Error('LOCAL_ARCHIVE_UNAVAILABLE'))
   req.onupgradeneeded=()=>{
    if(settled){try{req.transaction?.abort()}catch{};return}
    try{req.result.createObjectStore('capture')}catch{try{req.transaction?.abort()}catch{};finish(Error('LOCAL_ARCHIVE_UNAVAILABLE'))}
   }
   req.onsuccess=()=>{
    db=req.result
    if(settled){try{db.close()}catch{};return}
    db.onversionchange=()=>finish(Error('LOCAL_ARCHIVE_BLOCKED'))
    try{
     tx=db.transaction('capture',action==='get'?'readonly':'readwrite')
     const store=tx.objectStore('capture')
     const op=action==='put'?store.put(blob,'ru'):action==='delete'?store.delete('ru'):store.get('ru')
     tx.oncomplete=()=>finish(null,op.result)
     tx.onabort=tx.onerror=()=>finish(Error('LOCAL_ARCHIVE_UNAVAILABLE'))
    }catch{finish(Error('LOCAL_ARCHIVE_UNAVAILABLE'))}
   }
  }catch{finish(Error('LOCAL_ARCHIVE_UNAVAILABLE'))}
 })
}
