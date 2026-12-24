// Offline import of a reviewed, rights-cleared prerecorded asset. Never run in web requests.
// Input: JSON array [{id,locale,text,sourceFile,rightsApproved:true,modeApproved:true,reviewed:true}]
// Run from repo root: node scripts/prepare-assessment-audio.mjs approved.json
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {validAudioItem} from '../lib/assessments/assessment-audio.mjs'
const input=process.argv[2]
if(!input)throw Error('Provide a separately reviewed local input file.')
const rows=JSON.parse(readFileSync(input,'utf8'))
const manifestPath='data/assessments/audio-manifest.json'
const manifest=JSON.parse(readFileSync(manifestPath,'utf8'))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const staged=[]
for(const item of rows){
 if(!validAudioItem(item)||item.rightsApproved!==true||item.modeApproved!==true||item.reviewed!==true||typeof item.sourceFile!=='string')throw Error('Missing exact text, rights, modality or human audio review')
 const bytes=readFileSync(item.sourceFile)
 const probe=spawnSync('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=codec_name','-of','default=noprint_wrappers=1:nokey=1',item.sourceFile],{encoding:'utf8'})
 if(probe.status!==0||probe.stdout.trim()!=='mp3'||bytes.length<128||bytes.length>2_000_000)throw Error('Expected a valid, bounded MP3')
 const fileHash=sha(bytes),textHash=sha(item.text)
 const entry={id:item.id,locale:item.locale,textHash,fileHash,src:'/assessment-audio/'+fileHash+'.mp3',reviewed:true}
 const existing=[...manifest,...staged.map(s=>s.entry)].find(x=>x.id===entry.id&&x.locale===entry.locale)
 if(existing){if(JSON.stringify(existing)!==JSON.stringify(entry))throw Error('Version or audio conflict; use a separately reviewed version ID');continue}
 staged.push({entry,bytes})
}
mkdirSync('public/assessment-audio',{recursive:true})
for(const {entry,bytes} of staged){
 const path='public'+entry.src
 if(existsSync(path)&&sha(readFileSync(path))!==entry.fileHash)throw Error('Immutable audio file collision')
 if(!existsSync(path))writeFileSync(path,bytes,{flag:'wx'})
}
writeFileSync(manifestPath,JSON.stringify([...manifest,...staged.map(s=>s.entry)],null,2)+'\n')
console.log('Imported reviewed assets:',staged.length)
