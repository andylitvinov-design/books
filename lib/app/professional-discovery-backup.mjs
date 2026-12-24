import {validateState} from './professional-discovery.mjs'
const AAD='HH-Business-Effectiveness-private-v2'
const ITERATIONS=600000
const MAX_FILE=400000
const encode=new TextEncoder()
const decoder=new TextDecoder('utf-8',{fatal:true})
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
function unhex(text,bytes){
 if(typeof text!=='string'||text.length%2||!/^[0-9a-f]+$/.test(text)||bytes!==undefined&&text.length!==bytes*2||text.length>MAX_FILE)throw Error('INVALID_BACKUP')
 return Uint8Array.from(text.match(/../g),x=>parseInt(x,16))
}
async function derive(password,salt,provider){
 if(typeof password!=='string'||password.length<12||password.length>256||!provider?.subtle)throw Error('INVALID_BACKUP_PASSWORD')
 const input=await provider.subtle.importKey('raw',encode.encode(password),'PBKDF2',false,['deriveKey'])
 return provider.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},input,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function encryptBackup(state,password,provider=globalThis.crypto){
 if(!validateState(state))throw Error('INVALID_STATE')
 const salt=provider.getRandomValues(new Uint8Array(16)),iv=provider.getRandomValues(new Uint8Array(12)),key=await derive(password,salt,provider)
 const ciphertext=await provider.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode.encode(AAD)},key,encode.encode(JSON.stringify(state)))
 const result=JSON.stringify({format:'hh-business-effectiveness',version:2,salt:hex(salt),iv:hex(iv),ciphertext:hex(new Uint8Array(ciphertext))})
 if(result.length>MAX_FILE)throw Error('INVALID_BACKUP')
 return result
}
export async function decryptBackup(text,password,provider=globalThis.crypto){
 if(typeof text!=='string'||text.length>MAX_FILE)throw Error('INVALID_BACKUP')
 const p=JSON.parse(text)
 if(!p||Object.keys(p).sort().join(',')!=='ciphertext,format,iv,salt,version'||p.format!=='hh-business-effectiveness'||p.version!==2)throw Error('INVALID_BACKUP')
 const salt=unhex(p.salt,16),iv=unhex(p.iv,12),data=unhex(p.ciphertext)
 if(data.length<17)throw Error('INVALID_BACKUP')
 const key=await derive(password,salt,provider),raw=await provider.subtle.decrypt({name:'AES-GCM',iv,additionalData:encode.encode(AAD)},key,data)
 const state=JSON.parse(decoder.decode(raw))
 if(!validateState(state))throw Error('INVALID_STATE')
 return state
}
export function downloadText(text,name,mime='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([text],{type:mime}))
 const a=document.createElement('a');a.href=url;a.download=name
 try{document.body.appendChild(a);a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
}
