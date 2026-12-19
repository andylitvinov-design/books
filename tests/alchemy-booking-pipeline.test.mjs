import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  BOOKABLE_SKUS, signSessionBooking, verifySessionBooking, validConfirmedSlot,
} from '../lib/practitioners/public-session-booking.mjs'
import { normalizePublicServiceEnquiry } from '../lib/practitioners/public-service-enquiry-input.mjs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const id = '13b822f6-8d70-4f63-b9b8-efdeadbeef01'
const op = '13b822f6-8d70-4f63-b9b8-efdeadbeef02'
const config = { encryptionKey: Buffer.alloc(32, 0x33) }

test('signed booking proof carries no PII and resists forging and expiry', () => {
  const now = Date.now()
  const token = signSessionBooking({ id, operationId: op, createdAt: now }, config)
  assert.deepEqual(verifySessionBooking(token, config, now), {
    id, operationId: op, createdAt: Math.floor(now / 1000) * 1000,
  })
  assert.equal(verifySessionBooking(token.slice(0,-2)+'xx',config,now),null)
  assert.equal(verifySessionBooking(token,{encryptionKey:Buffer.alloc(32,0x44)},now),null)
  assert.equal(verifySessionBooking(token,config,now+31*24*3600*1000),null)
  for (const secret of ['+14165550101','person@example.com','health']) assert.ok(!token.includes(secret))
})

test('only fixed public Alchemy or Services tariffs, correct source and consent can be requested', () => {
  assert.deepEqual(BOOKABLE_SKUS, {'express-consultation-30':30,'personal-session-60':60})
  const base = {
    operationId:op, serviceTitle:'Alchemy of the Soul', locale:'en',
    sourcePath:'/en/services/alchemy-of-soul', contactConsent:true,
    contact:{displayName:'Demo Test',email:'example@example.com'}, bookingSku:'personal-session-60',
  }
  assert.equal(normalizePublicServiceEnquiry(base).bookingSku,'personal-session-60')
  for (const locale of ['en','ru','es']) {
    for (const bookingSku of Object.keys(BOOKABLE_SKUS)) {
      const validServiceRequest = normalizePublicServiceEnquiry({
        ...base, locale, sourcePath:'/' + locale + '/services', bookingSku,
      })
      assert.equal(validServiceRequest.bookingSku,bookingSku)
      assert.equal(validServiceRequest.sourcePath,'/' + locale + '/services')
    }
  }
  for (const mutation of [
    {bookingSku:'personal-session-60?amount=1'}, {bookingSku:'month'},
    {sourcePath:'/en/services/personal-support'},{contactConsent:false},
    {bookingConfirmed:true},{price:1},{bookingSku:null},
  ]) assert.throws(()=>normalizePublicServiceEnquiry({...base,...mutation}))
})

test('owner-confirmed appointment must use future UTC timestamp, never browser timezone guess', () => {
  const now = Date.now()
  assert.ok(validConfirmedSlot(new Date(now+24*3600*1000).toISOString(), now))
  for (const candidate of [
    '2025-10-27T12:00:00Z','2026-10-27T12:00:00-04:00','foo',
    new Date(now+200*24*3600*1000).toISOString(),
  ]) assert.equal(validConfirmedSlot(candidate, now), null)
})

test('owner confirmation rejects rolled-over calendar dates without rejecting leap years', () => {
  // Keep the impossible dates inside the allowed 180-day window.
  const now = Date.parse('2027-01-15T12:00:00.000Z')
  for (const [raw, expected] of [
    ['2027-02-28T14:00Z', '2027-02-28T14:00:00.000Z'],
    ['2027-03-01T14:00:00Z', '2027-03-01T14:00:00.000Z'],
    ['2027-02-28T14:00:00.123Z', '2027-02-28T14:00:00.123Z'],
  ]) assert.equal(validConfirmedSlot(raw, now), expected)
  for (const raw of [
    '2027-02-29T14:00Z', '2027-02-30T14:00:00Z',
    '2027-04-31T10:00:00Z', '2027-03-01T24:00:00Z',
    '2027-02-28T14:61Z', '2027-02-28T14:00+00:00',
  ]) assert.equal(validConfirmedSlot(raw, now), null, raw)
  const leapNow = Date.parse('2028-02-01T12:00:00.000Z')
  assert.equal(validConfirmedSlot('2028-02-29T14:00Z', leapNow), '2028-02-29T14:00:00.000Z')
  assert.equal(validConfirmedSlot('2028-02-30T14:00Z', leapNow), null)
})

test('server checks practitioner/RLS, prevents double booking and separates payment state', () => {
  const booking = read('lib/practitioners/public-service-enquiry.js')
  const owner = read('lib/practitioners/repository.js')
  const status = read('app/api/service-enquiries/booking-status/route.js')
  const migration = read('supabase/migrations/20261027144834_alchemy_booking_after_owner_confirmation.sql')
  const chooser = read('components/contact-channel-chooser.tsx')
  assert.match(booking,/if \(input.action === 'confirm_booking'\)/)
  assert.match(booking,/for update/)
  assert.match(booking,/SLOT_UNAVAILABLE/)
  assert.match(booking,/remote_booking is not null/)
  assert.match(owner,/publicConflict/)
  assert.match(owner,/confirmedStartAt/)
  assert.match(status,/verifySessionBooking/)
  assert.match(status,/hh.public_enquiry_operation/)
  assert.match(status,/PRIVATE_HEADERS/)
  assert.doesNotMatch(status,/searchParams|getUserEmail|clientPhone|paymentStatus/)
  assert.match(migration,/add column if not exists booking_sku/)
  assert.doesNotMatch(migration,/disable row level security|grant.*to anon/i)
  assert.match(chooser,/bookingConfirmed && Boolean\(saved && bookingStartsAt\)/)
  assert.match(chooser,/credentials: "same-origin", cache: "no-store"/)
  assert.match(chooser,/data-booking-cart-link/)
})


test('messenger-only contact UI never starts the hidden legacy booking status request', () => {
  const chooser = read('components/contact-channel-chooser.tsx')
  const policy = read('lib/crm/website-messenger-only.mjs')
  const effect = chooser.slice(chooser.indexOf('// Never trust a typed name'), chooser.indexOf('async function checkBookingStatus()'))
  assert.match(effect,/if \(!bookingSku \|\| websiteMessengerOnlyUi\(\)\) return;\s*const request = startBookingStatusRequest\(/)
  assert.doesNotMatch(effect,/\bfetch\s*\(/)
  assert.match(effect,/return \(\) => request\.cancel\(\)/)
  assert.match(effect,/status\.bookingSku !== bookingSku/)
  assert.match(effect,/setBookingConfirmed\(status\.booked === true\)/)
  assert.match(chooser,/if \(websiteMessengerOnlyUi\(\)\) return <div data-contact-channel-chooser/)
  assert.match(policy,/NEXT_PUBLIC_HH_WEBSITE_MESSENGER_ONLY!=="false"/)
  const explicit = chooser.slice(chooser.indexOf('async function checkBookingStatus()'), chooser.indexOf('async function checkBookingStatus()')+1500)
  assert.match(explicit,/fetch\("\/api\/service-enquiries\/booking-status"/)
  assert.match(explicit,/status\.bookingSku !== bookingSku/)
})


test('automatic booking status reuses the shared bounded read and retains signed booking and lifecycle guards',()=>{
  const chooser=read('components/contact-channel-chooser.tsx')
  const helper=read('lib/browser/optional-document-json-get.js')
  const start=chooser.indexOf('// Never trust a typed name')
  const end=chooser.indexOf('async function checkBookingStatus()',start)
  assert.ok(start>0&&end>start)
  const effect=chooser.slice(start,end)
  assert.match(effect,/if \(!bookingSku \|\| websiteMessengerOnlyUi\(\)\) return;\s*const request = startBookingStatusRequest\(/)
  assert.match(effect,/status\.bookingSku !== bookingSku/)
  assert.match(effect,/typeof status\.referenceCode !== "string"/)
  assert.match(effect,/setBookingConfirmed\(status\.booked === true\)/)
  assert.match(effect,/return \(\) => request\.cancel\(\)/)
  assert.match(helper,/lifecycleTarget\.__hhOptionalReadsDeparting !== true/)
  assert.match(helper,/lifecycleTarget\.__hhOwnsHistoryEntry\?\.\(\) !== false/)
  assert.match(helper,/addEventListener\?\.\('pagehide', onPageHide/)
  assert.match(helper,/credentials: 'same-origin', signal: controller\.signal/)
  assert.match(helper,/privateRead \? \{ cache: 'no-store' \}/)
  assert.match(chooser.slice(end),/async function checkBookingStatus\(\)[\s\S]*?fetch\("\/api\/service-enquiries\/booking-status"/)
})

test('shared booking read cancels a response that completes after document departure',async()=>{
  const {startBookingStatusRequest}=await import('../lib/browser/optional-document-json-get.js')
  const events=new Map(), seen=[]
  const lifecycleTarget={
    addEventListener(name,fn){events.set(name,fn)},
    removeEventListener(name,fn){if(events.get(name)===fn)events.delete(name)}
  }
  let finish,signal,calls=0
  const request=startBookingStatusRequest(v=>seen.push(v),{
    lifecycleTarget,setTimer:()=>7,clearTimer(){},
    fetchImpl(path,options){
      assert.equal(path,'/api/service-enquiries/booking-status')
      assert.equal(options.credentials,'same-origin')
      assert.equal(options.cache,'no-store')
      signal=options.signal;calls++
      return new Promise(resolve=>{finish=resolve})
    }
  })
  await Promise.resolve()
  assert.equal(calls,1)
  events.get('pagehide')()
  assert.equal(signal.aborted,true)
  finish({ok:true,json:async()=>({bookingSku:'personal-session-60',booked:true})})
  await request.done
  assert.deepEqual(seen,[])
  assert.equal(events.size,0)
})
