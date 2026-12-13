export const CARMEN_RU_TARGET='carmen_freelife'
const ROOT='https://carmen-diaries-media.pages.dev/carmen/'
const videos=Object.freeze({
 'diaries-ep01-ru':Object.freeze({locale:'ru',type:'video',url:ROOT+'ep01/ru-018e6a56.mp4',sha256:'018e6a56d445f933b6484a1338a460618821007663e287c700f143a6345d84e3'}),
 'diaries-ep01-en':Object.freeze({locale:'en',type:'video',url:ROOT+'ep01/en-3c2d07a8.mp4',sha256:'3c2d07a815b756a8e29425cfa2fc79005720ec4c7470e0c1d9830a7cb2e14c63'}),
 'na-vysote-ru':Object.freeze({locale:'ru',type:'video',url:ROOT+'na-vysote/ru-ba3c10c9.mp4',sha256:'ba3c10c9a284c973c21a3c182fe4b5dc649c7a7db625cb672e9ce9d4a6f54c7f'}),
})
export function carmenInstagramAsset(id){
 return typeof id==='string'&&Object.hasOwn(videos,id)?videos[id]:null
}
export function carmenInstagramAccountMatches(target,accountId,env=process.env){
 if(target!==CARMEN_RU_TARGET)return true
 const pin=env.META_UNIFIED_CARMEN_RU_ACCOUNT_ID
 return typeof pin==='string'&&/^\d{5,30}$/.test(pin)&&accountId===pin
}
export function resolveCarmenReel(approval,record,env=process.env){
 // English prepared media is never a Russian-channel fallback. No English
 // publish route exists until its separate owned account is verified.
 if(approval?.project!=='carmen'||approval.locale!=='ru'||approval.format!=='reel'||approval.ai!==true||
    approval.target!==CARMEN_RU_TARGET||record?.targetId!==CARMEN_RU_TARGET||
    record?.username!=='carmen.freelife'||approval.accountId!==record.instagramAccountId||
    !carmenInstagramAccountMatches(record.targetId,record.instagramAccountId,env)||
    approval.assets?.length!==1||approval.assets[0]?.type!=='video')return null
 return Object.values(videos).find(x=>x.locale===approval.locale&&x.sha256===approval.assets[0].sha256)??null
}
