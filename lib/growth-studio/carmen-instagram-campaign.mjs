export const CARMEN_RU_TARGET='carmen_freelife'
export const CARMEN_EN_TARGET='carmen_aicoach'
export const MYLIFE_EN_TARGET='mylife_aicoach'
export const PINNED_INSTAGRAM_TARGETS=Object.freeze({
 [CARMEN_RU_TARGET]:Object.freeze({handle:'carmen.freelife',label:'Carmen Free Life',accountRole:'work',locale:'ru',project:'carmen',pin:'META_UNIFIED_CARMEN_RU_ACCOUNT_ID'}),
 [CARMEN_EN_TARGET]:Object.freeze({handle:'carmen.aicoach',label:'Carmen AI Coach',accountRole:'work',locale:'en',project:'carmen',pin:'META_UNIFIED_CARMEN_EN_ACCOUNT_ID'}),
 [MYLIFE_EN_TARGET]:Object.freeze({handle:'mylife.aicoach',label:'MyLife AI Coach',accountRole:'work',locale:'en',project:'mylife',pin:'META_UNIFIED_MYLIFE_EN_ACCOUNT_ID'}),
})
export function pinnedInstagramReady(target,env=process.env){
 if(!Object.hasOwn(PINNED_INSTAGRAM_TARGETS,target))return true
 const pin=env[PINNED_INSTAGRAM_TARGETS[target].pin]
 return typeof pin==='string'&&/^\d{5,30}$/.test(pin)&&
   Object.values(PINNED_INSTAGRAM_TARGETS).filter(x=>env[x.pin]===pin).length===1
}
const ROOT='https://carmen-diaries-media.pages.dev/carmen/'
const videos=Object.freeze({
 'diaries-ep01-ru':Object.freeze({locale:'ru',type:'video',url:ROOT+'ep01/ru-018e6a56.mp4',sha256:'018e6a56d445f933b6484a1338a460618821007663e287c700f143a6345d84e3'}),
 'diaries-ep01-en':Object.freeze({locale:'en',type:'video',url:ROOT+'ep01/en-3c2d07a8.mp4',sha256:'3c2d07a815b756a8e29425cfa2fc79005720ec4c7470e0c1d9830a7cb2e14c63'}),
 'na-vysote-ru':Object.freeze({locale:'ru',type:'video',url:ROOT+'na-vysote/ru-ba3c10c9.mp4',sha256:'ba3c10c9a284c973c21a3c182fe4b5dc649c7a7db625cb672e9ce9d4a6f54c7f'}),
})
export const isCarmenInstagramDigest=sha256=>Object.values(videos).some(asset=>asset.sha256===sha256)
export function pinnedInstagramDestination(target){
 return typeof target==='string'&&Object.hasOwn(PINNED_INSTAGRAM_TARGETS,target)?PINNED_INSTAGRAM_TARGETS[target]:null
}
export function eligibleCarmenEditorialAssets(target){
 const route=pinnedInstagramDestination(target)
 if(!route||route.project!=='carmen')return []
 return Object.entries(videos).filter(([,asset])=>asset.locale===route.locale)
   .map(([id,asset])=>({id,...asset}))
}
export function validateCarmenEditorialFields({socialAccountId,brand,locale,channel,placement,mediaUrl}={}){
 const route=pinnedInstagramDestination(socialAccountId)
 if(!route||route.project!==brand||route.locale!==locale||channel!=='instagram'||placement!=='reel')return null
 return eligibleCarmenEditorialAssets(socialAccountId).find(asset=>asset.url===mediaUrl)??null
}
export function carmenInstagramAsset(id){
 return typeof id==='string'&&Object.hasOwn(videos,id)?videos[id]:null
}
export function carmenInstagramAccountMatches(target,accountId,env=process.env){
 if(!Object.hasOwn(PINNED_INSTAGRAM_TARGETS,target))return true
 return pinnedInstagramReady(target,env)&&accountId===env[PINNED_INSTAGRAM_TARGETS[target].pin]
}
export function resolveCarmenReel(approval,record,env=process.env){
 const target=record?.targetId
 if(target!==CARMEN_RU_TARGET&&target!==CARMEN_EN_TARGET)return null
 const expected=PINNED_INSTAGRAM_TARGETS[target]
 if(approval?.project!=='carmen'||approval.locale!==expected.locale||approval.format!=='reel'||approval.ai!==true||
    approval.target!==target||record.username!==expected.handle||approval.accountId!==record.instagramAccountId||
    !carmenInstagramAccountMatches(record.targetId,record.instagramAccountId,env)||
    approval.assets?.length!==1||approval.assets[0]?.type!=='video')return null
 return Object.values(videos).find(x=>x.locale===approval.locale&&x.sha256===approval.assets[0].sha256)??null
}
