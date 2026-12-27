import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  PERSONAL_PAYPAL_ME_BASE, PERSONAL_PAYPAL_PAYEE,
  personalPayPalEnabled, buildPersonalPayPalServiceUrl, buildPersonalPayPalVideoUrl,
} from '../lib/commerce/paypal-personal.js'

const file = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('personal PayPal.Me link is the independently checked owner payee, no Business credentials', () => {
  assert.equal(PERSONAL_PAYPAL_ME_BASE, 'https://paypal.me/psitrends')
  assert.equal(PERSONAL_PAYPAL_PAYEE, 'Andrii Litvinov')
  assert.equal(personalPayPalEnabled({}), true)
  assert.equal(personalPayPalEnabled({ HH_PAYPAL_PERSONAL_DISABLED: 'true' }), false)
  assert.equal(personalPayPalEnabled({ HH_PAYPAL_PERSONAL_DISABLED: 'false' }), true)
})

test('server-only product catalog fixes EUR amounts and disallows arbitrary products/amounts', () => {
  assert.equal(buildPersonalPayPalServiceUrl('express-consultation-30', {}), 'https://paypal.me/psitrends/50EUR')
  assert.equal(buildPersonalPayPalServiceUrl('personal-session-60', {}), 'https://paypal.me/psitrends/100EUR')
  for (const bad of ['0', '../50EUR', 'personal-session-60?amount=1', 'plus', 'free', 'from', '__proto__', null, 20])
    assert.equal(buildPersonalPayPalServiceUrl(bad, {}), null)
  assert.equal(buildPersonalPayPalServiceUrl('personal-session-60', { HH_PAYPAL_PERSONAL_DISABLED: 'true' }), null)
})

test('redirect always goes to owner-controlled PayPal.Me with no browser prices, client data or false paid status', () => {
  const route = file('app/api/payments/paypal/[productId]/route.ts')
  assert.match(route, /buildPersonalPayPalServiceUrl\(productId\)/)
  assert.match(route, /personalPayPalEnabled\(\)/)
  assert.match(route, /status: 303/)
  assert.match(route, /Cache-Control/)
  assert.match(route, /Referrer-Policy/)
  assert.doesNotMatch(route, /request\.json|searchParams|markAsPaid|payment_verified|grantEntitlement|PAYPAL_CLIENT_SECRET/)
})

test('Alchemy booking hides personal PayPal links until the confirmed session enters the existing cart', () => {
  const capture = file('components/consultation-choice-capture.tsx')
  const alchemy = file('components/alchemy-soul-lead-form.tsx')
  const landing = file('components/alchemy-soul-landing.tsx')
  const chooser = file('components/contact-channel-chooser.tsx')
  const cart = file('app/[locale]/cart/page.tsx')
  assert.match(capture, /isPaidRequest && paypalPersonalEnabled/)
  assert.match(capture, /\/api\/payments\/paypal\//)
  assert.match(alchemy, /bookingSku=\{selected === "30"/)
  assert.doesNotMatch(alchemy, /data-alchemy-payment-disclosure|\/api\/payments\/paypal/)
  // Hero must require an explicit format choice instead of silently fixing €100.
  assert.match(landing, /href="#alchemy-options-title" data-alchemy-choose-format/)
  assert.doesNotMatch(landing, /bookingSku="personal-session-60"|data-alchemy-payment-disclosure|\/api\/payments\/paypal/)
  assert.match(alchemy, /bookingSku=\{selected === "30" \? "express-consultation-30" : "personal-session-60"\}/)
  assert.match(alchemy, /bookingSku=\{format === "30" \? "express-consultation-30" : "personal-session-60"\}/)
  assert.match(chooser, /paidReady && paymentExpanded/)
  assert.match(chooser, /data-booking-cart-link/)
  assert.match(cart, /<PersonalCart/)
})

test('payment page transparently requires Goods & Services and manual verification', () => {
  const page = file('app/[locale]/payments/page.tsx')
  for (const phrase of ['Goods & Services', 'Товары и услуги', 'Productos y servicios', 'PERSONAL_PAYPAL_PAYEE'])
    assert.match(page, new RegExp(phrase))
  assert.match(page, /data-paypal-manual-confirmation/)
  assert.match(page, /data-paypal-personal-link/)
  assert.match(page, /Transaction ID|ID транзакции|ID de transacción/)
  assert.match(page, /paypal-personal/)
  assert.doesNotMatch(page, /markAsPaid|paid: true|paymentVerified: true|granted: true/)
})

test('two video SKUs have exact server-owned personal PayPal EUR amounts, no arbitrary or duplicated product',()=>{
  assert.equal(buildPersonalPayPalVideoUrl('video-extra',{}),'https://paypal.me/psitrends/3EUR')
  assert.equal(buildPersonalPayPalVideoUrl('video-pro',{}),'https://paypal.me/psitrends/5EUR')
  assert.equal(buildPersonalPayPalVideoUrl('video-pro',{HH_PAYPAL_PERSONAL_DISABLED:'true'}),null)
  for (const invalid of [null,undefined,'video-standard','video-extra/1EUR','video-pro?price=1','__proto__',{},'video-pro,video-extra'])
    assert.equal(buildPersonalPayPalVideoUrl(invalid,{}),null)
})
test('video checkout endpoint redirects only fixed SKUs, cannot mark a video paid',()=>{
  const source=file('app/api/payments/paypal/video/[productId]/route.ts')
  assert.match(source,/buildPersonalPayPalVideoUrl\(productId\)/)
  assert.match(source,/personalPayPalEnabled\(\)/)
  assert.match(source,/status:303/)
  assert.match(source,/Referrer-Policy/)
  assert.doesNotMatch(source,/request\.json|markAsPaid|capture\(|confirmPayment|grantEntitlement|clientSecret|videoBrief/)
})

