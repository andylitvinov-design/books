import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8');
const match=source.match(/const acquaintanceUnavailable=(\(\{[\s\S]*?\}\))\[lang\]/);
assert.ok(match,'actual error string selection');
for(const [locale,privacy,text,selection] of [
 ['en',/Private live voice is unavailable/,/private text/,/session selection/],
 ['ru',/Приватный голос недоступен/,/приватный текстовый режим/,/выбору сессий/],
 ['es',/La voz privada no está disponible/,/texto privado/,/selección de sesiones/]
])test(locale+' unavailable private introduction explains explicit available paths',()=>{
 const copy=vm.runInNewContext(match[1])[locale];
 assert.match(copy,privacy);assert.match(copy,text);assert.match(copy,selection);
 assert.doesNotMatch(copy,/try again later|попробуйте позже|inténtalo más tarde/i);
});
test('the real error panel retains explicit text and session selection controls, no automatic fallback',()=>{
 const panel=source.slice(source.indexOf("freshRecovery.status==='error'&&<div"),source.indexOf('draftRecovery?.owner===protocolOwnerRef.current&&<section',source.indexOf("freshRecovery.status==='error'&&<div")));
 assert.match(panel,/freshRecovery\.native&&freshRecovery\.voiceError/);
 assert.match(panel,/onClick=\{\(\)=>offerFreshSession\(freshRecovery\.id,\{\.\.\.freshRecovery\.options,textOnly:true\}\)\}/);
 assert.match(panel,/onClick=\{closeFreshRecovery\}/);
 assert.doesNotMatch(panel,/useEffect|autoStart|startSession\(/);
});
