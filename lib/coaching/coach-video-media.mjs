import {Buffer} from 'node:buffer'
// MP4 structural sanity check (not a substitute for decoded device QA).
function boxes(b,start,end){
 const out=[];let p=start
 while(p+8<=end){
  let n=b.readUInt32BE(p),head=8
  const name=b.toString('ascii',p+4,p+8)
  if(n===1){if(p+16>end)return null;const x=b.readBigUInt64BE(p+8);if(x>BigInt(end-p))return null;n=Number(x);head=16}
  if(n===0)n=end-p
  if(n<head||p+n>end||out.length>=10000)return null
  out.push({name,start:p+head,end:p+n});p+=n
 }
 return p===end?out:null
}
export function validateCoachVideoMp4(b,withAudio){
 if(!Buffer.isBuffer(b)||b.length<1024||b.length>12_000_000)return false
 const top=boxes(b,0,b.length)
 if(!top||top[0]?.name!=='ftyp'||!top.some(x=>x.name==='mdat'&&x.end-x.start>500))return false
 const moov=top.find(x=>x.name==='moov');if(!moov)return false
 const nodes=boxes(b,moov.start,moov.end),mvhd=nodes?.find(x=>x.name==='mvhd')
 if(!mvhd||mvhd.end-mvhd.start<32)return false
 const v=b[mvhd.start];let scale,duration
 if(v===0){scale=b.readUInt32BE(mvhd.start+12);duration=b.readUInt32BE(mvhd.start+16)}
 else if(v===1){scale=b.readUInt32BE(mvhd.start+20);duration=Number(b.readBigUInt64BE(mvhd.start+24))}
 else return false
 if(!scale||!Number.isFinite(duration)||duration/scale<1||duration/scale>7)return false
 const kinds=[]
 for(const track of nodes.filter(x=>x.name==='trak')){
  const mdia=boxes(b,track.start,track.end)?.find(x=>x.name==='mdia')
  const handler=mdia&&boxes(b,mdia.start,mdia.end)?.find(x=>x.name==='hdlr')
  if(handler&&handler.end-handler.start>=12)kinds.push(b.toString('ascii',handler.start+8,handler.start+12))
 }
 return kinds.includes('vide')&&(!withAudio||kinds.includes('soun'))
}
// Gemini returns validated mono PCM16/24kHz RIFF. Downsample to <=160k PCM
// without clipping a word or trusting client-supplied duration. No ffmpeg runtime.
export function downsampleCoachWav(wav){
 if(!Buffer.isBuffer(wav)||wav.length<44||wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE')throw Error('COACH_VIDEO_AUDIO_INVALID')
 let offset=12,data=null
 while(offset+8<=wav.length){
  const n=wav.readUInt32LE(offset+4),start=offset+8
  if(start+n>wav.length)throw Error('COACH_VIDEO_AUDIO_INVALID')
  if(wav.toString('ascii',offset,offset+4)==='data'){data=wav.subarray(start,start+n);break}
  offset=start+n+(n%2)
 }
 if(!data||data.length%2||data.length<48000||data.length>240000)throw Error('COACH_VIDEO_AUDIO_DURATION')
 const samples=Math.floor(data.length/2*2/3),out=Buffer.alloc(44+samples*2)
 out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);out.writeUInt32LE(16000,24);out.writeUInt32LE(32000,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(samples*2,40)
 for(let i=0;i<samples;i++){const x=i*1.5,j=Math.floor(x),a=data.readInt16LE(j*2),z=data.readInt16LE(Math.min(j+1,data.length/2-1)*2);out.writeInt16LE(Math.round(a+(z-a)*(x-j)),44+i*2)}
 return out
}
