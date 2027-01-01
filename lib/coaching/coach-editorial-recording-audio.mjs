import {validCoachWav} from './gemini-coach-tts.mjs'
import {coachEditorialRecording} from './coach-editorial-recordings.mjs'
const BPS=48000
function pcm(wav){
 if(!validCoachWav(wav))throw Error('EDITORIAL_INVALID_WAV')
 for(let o=12;o+8<=wav.length;){const n=wav.readUInt32LE(o+4);if(wav.toString('ascii',o,o+4)==='data')return wav.subarray(o+8,o+8+n);o+=8+n+n%2}
 throw Error('EDITORIAL_INVALID_WAV')
}
function riff(data){
 const h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(data.length+36,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(24000,24);h.writeUInt32LE(BPS,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40);return Buffer.concat([h,data])
}
export function validShortEditorialRecordingWav(wav,tempo){
 if(!Buffer.isBuffer(wav)||wav.length<46||wav.length>5520044||wav.length%2||wav.toString('ascii',0,4)!=='RIFF'||wav.readUInt32LE(4)!==wav.length-8||wav.toString('ascii',8,16)!=='WAVEfmt '||wav.readUInt32LE(16)!==16||wav.readUInt16LE(20)!==1||wav.readUInt16LE(22)!==1||wav.readUInt32LE(24)!==24000||wav.readUInt32LE(28)!==BPS||wav.readUInt16LE(32)!==2||wav.readUInt16LE(34)!==16||wav.toString('ascii',36,40)!=='data'||wav.readUInt32LE(40)!==wav.length-44||!Number.isFinite(tempo)||tempo<0.8||tempo>1)return false
 const sec=(wav.length-44)/BPS/tempo;return sec>=75&&sec<=115
}
export function composeShortEditorialRecording(clips,id,locale){
 const r=coachEditorialRecording(id,locale);if(!r||!Array.isArray(clips)||clips.length!==3)throw Error('EDITORIAL_INVALID_CLIPS')
 const blocks=clips.map((wav,i)=>{const data=pcm(wav),sec=data.length/BPS,words=r.segments[i].trim().split(/\s+/u).length;if(sec<7||sec>50||words*60/sec>125)throw Error('EDITORIAL_INVALID_PACE');let audible=0,peak=0;for(let j=0;j<data.length;j+=2){const v=Math.abs(data.readInt16LE(j));if(v>256)audible++;peak=Math.max(peak,v)}if(peak<1024||audible/(data.length/2)<0.08)throw Error('EDITORIAL_SILENT_CLIP');return data})
 const wav=riff(Buffer.concat(blocks.flatMap((d,i)=>[d,Buffer.alloc(BPS*r.gaps[i])])))
 const sec=(wav.length-44)/BPS,tempo=Math.min(1,Math.max(0.8,Math.floor(sec/90*1e6)/1e6))
 if(!validShortEditorialRecordingWav(wav,tempo))throw Error('EDITORIAL_INVALID_DURATION')
 return {wav,tempo,durationSeconds:sec/tempo}
}
