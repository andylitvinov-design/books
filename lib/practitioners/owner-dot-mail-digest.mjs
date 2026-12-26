import {createHash} from 'node:crypto';

export function dotCanonicalMailText(text){
 if(typeof text!=='string'||text.length>2400||/[\x00\x0b\x0c]/.test(text))return null;
 return text.replace(/\r\n/g,'\n').replace(/\n$/,'');
}
export function dotMailTextDigest(text){
 const body=dotCanonicalMailText(text);
 return body===null?null:createHash('sha256').update(body,'utf8').digest('hex');
}

