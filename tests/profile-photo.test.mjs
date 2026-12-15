import test from 'node:test'
import assert from 'node:assert/strict'
import {googleProfilePhotoUrl} from '../lib/app/profile-photo.mjs'
test('only valid HTTPS Google-hosted account avatars are accepted',()=>{
 const good='https://lh3.googleusercontent.com/a/example=s96-c'
 assert.equal(googleProfilePhotoUrl({avatar_url:good}),good)
 assert.equal(googleProfilePhotoUrl({avatar_url:'https://evil.example/avatar',picture:good}),good)
 for(const bad of [null,{}, {picture:'https://lh3.googleusercontent.com.evil.example/a'}, {picture:'http://lh3.googleusercontent.com/a'}, {picture:'https://user:password@lh3.googleusercontent.com/a'}, {picture:'https://lh3.googleusercontent.com:8443/a'}, {picture:'javascript:alert(1)'}])assert.equal(googleProfilePhotoUrl(bad),null)
})
