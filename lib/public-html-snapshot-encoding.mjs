import {brotliCompressSync,brotliDecompressSync,constants,gzipSync,gunzipSync} from 'node:zlib';

// Compress only the immutable, CSP-hashed public build artifact, never a
// personalized response or user input. Both variants decode to exact bytes.
export function encodePublicSnapshot(snapshot){
 const raw=Buffer.from(snapshot.html,'utf8');
 const gzip=gzipSync(raw,{level:9});
 // One compression per public document at build time, never per request.
 const br=brotliCompressSync(raw,{params:{[constants.BROTLI_PARAM_QUALITY]:11,[constants.BROTLI_PARAM_MODE]:constants.BROTLI_MODE_TEXT}});
 if(!gunzipSync(gzip).equals(raw)||!brotliDecompressSync(br).equals(raw))throw Error('snapshot compression round trip failed');
 return {...snapshot,encodings:{gzip:gzip.toString('base64'),br:br.toString('base64')}};
}

// Honor explicit q=0 even with a wildcard. Unknown/malformed weights are
// rejected conservatively; conflicting duplicate entries use the lower q.
export function negotiateSnapshotEncoding(header){
 const weights=new Map();
 for(const part of (header||'').split(',')){
  const [name,...params]=part.trim().toLowerCase().split(';');
  if(!['br','gzip','identity','*'].includes(name.trim()))continue;
  let q=1;
  if(params.length){
   const m=params.length===1&&params[0].trim().match(/^q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/);
   q=m?Number(m[1]):0;
  }
  const key=name.trim();weights.set(key,Math.min(weights.get(key)??1,q));
 }
 const wildcard=weights.get('*');
 const candidates=[['br',weights.get('br')??wildcard??0],['gzip',weights.get('gzip')??wildcard??0],['identity',weights.get('identity')??(wildcard===0?0:1)]];
 return candidates.sort((a,b)=>b[1]-a[1])[0][1]>0?candidates[0][0]:null;
}

export function snapshotRepresentation(snapshot,header){
 const encoding=negotiateSnapshotEncoding(header);
 if(!encoding)return null;
 if(encoding==='identity')return {encoding,body:Buffer.from(snapshot.html,'utf8')};
 const encoded=snapshot.encodings?.[encoding];
 if(typeof encoded!=='string'||!encoded.length||encoded.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error('missing or invalid compressed snapshot');
 const body=Buffer.from(encoded,'base64');
 if(!body.length||body.toString('base64')!==encoded)throw Error('invalid compressed snapshot bytes');
 return {encoding,body};
}

// Use only the two render-blocking assets actually emitted by the build.
// Keep the deployment pin intact. Never forward arbitrary artifact strings.
export function blockingStyleHints(paths=[]) {
  if(!Array.isArray(paths)||paths.length>2||new Set(paths).size!==paths.length||
     paths.some(path=>typeof path!=='string'||!/^\/_next\/static\/css\/hh-critical-[a-f0-9]{64}\.css(?:\?dpl=[\w-]{1,96}(?:&v=[\w-]{1,32})?)?$/.test(path)))
    throw Error('invalid critical stylesheet hint');
  return paths.map(path=>'<'+path+'>; rel=preload; as="style"');
}
