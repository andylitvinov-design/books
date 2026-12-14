// Optional presentation code only: no provider, account or network request
// until the existing explicitly opened iHelp dialog requests its modules.
/** @template T @param {()=>Promise<T>} importModules */
export function createDeferredHelpLoader(importModules){
 /** @type {Promise<T>|null} */
 let pending=null;
 let epoch=0;
 return {
  cancel(){epoch++;},
  async load(){
   const attempt=++epoch;
   if(!pending){
    const started=Promise.resolve().then(importModules);
    pending=started;
    started.catch(()=>{if(pending===started)pending=null;});
   }
   try{
    const modules=await pending;
    if(attempt!==epoch)return /** @type {const} */ ({kind:'stale'});
    return /** @type {const} */ ({kind:'ready',modules});
   }catch{
    return attempt===epoch?/** @type {const} */ ({kind:'failed'}):/** @type {const} */ ({kind:'stale'});
   }
  },
 };
}
