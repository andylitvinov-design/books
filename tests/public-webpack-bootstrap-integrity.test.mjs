import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {verifyPublicWebpackBootstrap} from '../lib/public-webpack-bootstrap-integrity.mjs';

const url='/_next/static/chunks/webpack-cb9934fdcfff64d0.js?dpl=dpl_123';
const bytes=Buffer.from('self.webpackChunk_N_E=[];');
const hash='sha256-'+createHash('sha256').update(bytes).digest('base64');
const doc=(src=url,scriptHash=hash,preloadHash=hash)=>`<!doctype html><head><link rel="preload" as="script" href="${url}" integrity="${preloadHash}"><script nonce="local" src="${src}" integrity="${scriptHash}" async></script></head>`;
test('verifies decoded bytes from the exact same-origin deployment-pinned URL',async()=>{
 await verifyPublicWebpackBootstrap(doc(),async path=>{assert.equal(path,url);return bytes;});
});
test('rejects a deployment that appends bytes after build snapshot signing',async()=>{
 await assert.rejects(verifyPublicWebpackBootstrap(doc(),async()=>Buffer.concat([bytes,Buffer.from(';/* toolbar */')])),/integrity mismatch/);
});
test('rejects missing integrity, cross-origin URLs and preload mismatch before making a request',async()=>{
 const unexpected=()=>assert.fail('no script request expected');
 for(const html of [doc(url,''),doc('https://example.invalid'+url),doc(url,hash,'sha256-incorrect')]){
   await assert.rejects(verifyPublicWebpackBootstrap(html,unexpected),/signed webpack|integrity differ/);
 }
});
