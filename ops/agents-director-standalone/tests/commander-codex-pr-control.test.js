'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {controlArgs}=require('../lib/commander-codex-pr-control');
test('read-only status and details',()=>{assert.deepEqual(controlArgs('GET','pr-control'),{p_history:false});assert.deepEqual(controlArgs('GET','pr-history'),{p_history:true});});
test('toggle uses explicit boolean and exact revision',()=>{assert.deepEqual(controlArgs('POST','pr-control',{enabled:false,revision:0}),{p_enabled:false,p_revision:0,p_history:false});for(const b of [{enabled:'false',revision:1},{enabled:true},{enabled:true,revision:-1},'bad'])assert.throws(()=>controlArgs('POST','pr-control',b));});
test('history is not writable',()=>assert.throws(()=>controlArgs('POST','pr-history',{enabled:true,revision:0})));
