import {validCoachWav} from './gemini-coach-tts.mjs'
import {PROFILE_MEDITATION_GAPS_SECONDS,TEMPLE_GAPS_SECONDS} from './coach-profile-meditations.mjs'

const RATE=24000
const BYTES_PER_SECOND=RATE*2
function extractPcm(wav){
 if(!validCoachWav(wav))throw Error('PROFILE_MEDITATION_INVALID_CLIP')
 for(let offset=12;offset+8<=wav.length;){
  const length=wav.readUInt32LE(offset+4)
  if(wav.toString('ascii',offset,offset+4)==='data')return wav.subarray(offset+8,offset+8+length)
  offset+=8+length+length%2
 }
 throw Error('PROFILE_MEDITATION_INVALID_CLIP')
}
function canonicalRiff(data){
 const head=Buffer.alloc(44)
 head.write('RIFF',0);head.writeUInt32LE(data.length+36,4);head.write('WAVEfmt ',8)
 head.writeUInt32LE(16,16);head.writeUInt16LE(1,20);head.writeUInt16LE(1,22)
 head.writeUInt32LE(RATE,24);head.writeUInt32LE(BYTES_PER_SECOND,28)
 head.writeUInt16LE(2,32);head.writeUInt16LE(16,34);head.write('data',36);head.writeUInt32LE(data.length,40)
 return Buffer.concat([head,data])
}
// This validator is exclusively for locally composed editorial PCM. Do not
// widen the provider response, uploaded audio or ordinary greeting limit.
export function validProfileMeditationPcm(wav,tempo){
 if(!Buffer.isBuffer(wav)||wav.length<46||wav.length>8640044||wav.length%2!==0||
  wav.toString('ascii',0,4)!=='RIFF'||wav.readUInt32LE(4)!==wav.length-8||
  wav.toString('ascii',8,16)!=='WAVEfmt '||wav.readUInt32LE(16)!==16||
  wav.readUInt16LE(20)!==1||wav.readUInt16LE(22)!==1||
  wav.readUInt32LE(24)!==RATE||wav.readUInt32LE(28)!==BYTES_PER_SECOND||
  wav.readUInt16LE(32)!==2||wav.readUInt16LE(34)!==16||
  wav.toString('ascii',36,40)!=='data'||wav.readUInt32LE(40)!==wav.length-44||
  !Number.isFinite(tempo)||tempo<0.8||tempo>1)return false
 const duration=(wav.length-44)/BYTES_PER_SECOND/tempo
 return duration>=120&&duration<=180
}
// Preserve three genuine long gaps as zero PCM. A short, excessively fast,
// silent or malformed render is rejected rather than padded into a fake track.
function checkedPcm(wav,words){
  const data=extractPcm(wav),seconds=data.length/BYTES_PER_SECOND
  if(seconds<25||seconds>50||words*60/seconds>125)throw Error('PROFILE_MEDITATION_INVALID_PACE')
  let audible=0,peak=0
  for(let i=0;i<data.length;i+=2){const value=Math.abs(data.readInt16LE(i));if(value>256)audible++;if(value>peak)peak=value}
  if(peak<1024||audible/(data.length/2)<0.08)throw Error('PROFILE_MEDITATION_SILENT_CLIP')
  return data
}
// Apply the same PCM and audibility guards before encoding the single return.
export function checkedTempleReturn(wav,text){
 const words=text.trim().split(/\s+/u).length
 if(words<30||words>60)throw Error('PROFILE_MEDITATION_INVALID_SCRIPT')
 const seconds=checkedPcm(wav,words).length/BYTES_PER_SECOND
 if(seconds<30||seconds>45||words*60/seconds>85)throw Error('PROFILE_MEDITATION_INVALID_PACE')
 return wav
}
export function composeProfileMeditationWav(clips,segments,{temple=false}={}){
 if(!Array.isArray(clips)||clips.length!==3||!Array.isArray(segments)||segments.length!==3)throw Error('PROFILE_MEDITATION_INVALID_CLIPS')
 const words=segments.map(text=>typeof text==='string'?text.trim().split(/\s+/u).length:0)
 if(words.some(n=>n<30||n>60))throw Error('PROFILE_MEDITATION_INVALID_SCRIPT')
 const blocks=clips.map((wav,index)=>checkedPcm(wav,words[index]))
 const gaps=temple?TEMPLE_GAPS_SECONDS:PROFILE_MEDITATION_GAPS_SECONDS
 const wav=canonicalRiff(Buffer.concat(blocks.flatMap((data,index)=>[data,Buffer.alloc(BYTES_PER_SECOND*gaps[index])])))
 const seconds=(wav.length-44)/BYTES_PER_SECOND
 // Bound the average pace of each recorded passage, including any internal
 // pauses. Never accelerate a slow recording or pad a rushed one with silence.
 const paceFloor=temple?Math.max(...blocks.map((data,i)=>words[i]*60*BYTES_PER_SECOND/data.length/85)):0
 const target=Math.max(125,seconds*paceFloor,Math.ceil(words.reduce((sum,n)=>sum+n,0)*60/65)+2)
 const tempo=seconds<target?Math.floor(seconds/target*1000000)/1000000:1
 if(!validProfileMeditationPcm(wav,tempo))throw Error('PROFILE_MEDITATION_INVALID_DURATION')
 return {wav,tempo,durationSeconds:seconds/tempo}
}
