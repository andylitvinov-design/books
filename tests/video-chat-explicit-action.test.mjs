import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseVideoChatAction as legacy} from '../lib/mandala/video-chat-intent.mjs';
import {understandVideoChatReply as understand} from '../lib/mandala/video-chat-understanding.mjs';
const prohibited=new Set(['confirm','create','open','reset']);
for(const [stage,text] of [
 ['review','confirm?'],['review','подтверждаю?'],['review','да?'],['review','sí?'],
 ['ready','create video?'],['ready','создай видео?'],['ready','начинай?'],['ready','generar vídeo?'],
 ['ready','video'],['ready','ролик'],['ready','vídeo'],
 ['done','download video?'],['done','скачай видео?'],['done','descarga el vídeo?'],['done','video']
])test(stage+': '+text,()=>{
 assert.equal(legacy(text,stage),null);
 assert.equal(prohibited.has(understand(text,stage).kind),false);
});
for(const [stage,text,kind] of [
 ['review','confirm','confirm'],['review','да','confirm'],['ready','create video','create'],
 ['ready','создай видео','create'],['ready','make the video','create'],['done','download video','open'],
 ['done','new video','reset']
])test('explicit '+stage+': '+text,()=>{
 const result=legacy(text,stage)||understand(text,stage).kind;
 assert.equal(result,kind);
});
