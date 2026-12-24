import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('Business hero has a real portrait, bright question and exactly three answers',()=>{
  const selector=read('components/topic-journey-selector.tsx')
  const finder=read('components/business-consultation-finder.tsx')
  const css=read('components/topic-journey-selector.module.css')
  const fcss=read('components/business-consultation-finder.module.css')
  assert.match(selector,/className=\{styles\.businessHeroPhoto\}/)
  assert.match(selector,/<Image src=\{art\.business\} alt=\{businessText\.portrait\} fill/)
  assert.match(selector,/<h1>\{businessText\.title\}<\/h1>/)
  assert.match(selector,/<BusinessConsultationFinder locale=\{language\}/)
  assert.match(finder,/const needs = \['clarity', 'income', 'growth'\] as const/)
  assert.match(finder,/needs\.map\(key=/)
  assert.match(finder,/data-business-need=\{key\}/)
  assert.match(finder,/data-business-finder-result/)
  assert.match(finder,/data-business-finder-start/)
  assert.match(css,/\.businessHeroPhoto\{/)
  assert.match(css,/#ffdd9f/)
  assert.match(fcss,/grid-template-columns:1fr/)
  assert.doesNotMatch(selector,/businessValueStrip|businessPriceLine|businessSelfChecks/)
})

test('business self-checks are replaced by a collapsed service filter and 3+3 catalog',()=>{
  const selector=read('components/topic-journey-selector.tsx')
  const browser=read('components/business-service-browser.tsx')
  const css=read('components/business-service-browser.module.css')
  assert.match(selector,/journey\.id === 'business' \? <BusinessServiceBrowser locale=\{language\}\/?> : assessmentSections/)
  assert.equal(selector.split('<BusinessServiceBrowser').length-1,1)
  assert.match(browser,/data-business-service-filter/)
  assert.match(browser,/open=\{filterOpen\}/)
  assert.match(browser,/const \[visibleCount,setVisibleCount\] = useState\(3\)/)
  assert.match(browser,/filtered\.slice\(0,visibleCount\)/)
  assert.match(browser,/setVisibleCount\(count=>count\+3\)/)
  assert.match(browser,/data-business-show-more/)
  assert.match(browser,/data-business-service-card=\{item\.id\}/)
  assert.match(browser,/data-service-filter-topic=\{key\}/)
  assert.match(browser,/data-service-filter-format=\{key\}/)
  assert.match(css,/\.cards\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/)
  assert.doesNotMatch(browser,/fetch\(|localStorage|sessionStorage|sendMessage/)
})

test('the public Business topics route to one current consultation entry', () => {
  const route = read('app/[locale]/explore/[theme]/page.tsx')
  const direction = read('components/direction-offers.tsx')
  const landing = read('components/business-consulting-landing.tsx')
  assert.match(route, /isDirection \? <>\s*<DirectionOffers/)
  assert.match(route, /<DirectionExtras/)
  assert.match(direction, /business: 'business-consulting'/)
  assert.equal(landing.split('<BusinessWebsiteEnquiry').length - 1, 1)
  assert.ok(landing.indexOf('id="business-offers"') < landing.indexOf('<BusinessWebsiteEnquiry'))
})

test('the approved Business testimonial component uses only original archive videos',()=>{
  const proof=read('components/business-testimonials.tsx')
  const testimonials=read('components/personal-testimonials.tsx')
  assert.match(proof,/<SiteVideoPlayer/)
  assert.match(proof,/compact minimal/)
  assert.match(proof,/testimonial-posters/)
  assert.match(proof,/data-business-testimonial-id=\{item\.id\}/)
  const videoIds=['Dk0LBmOivQo','aUJde6A-9p0','ttQxUHopaUM','VABgpmn4ZYA']
  for(const id of videoIds) {
    assert.ok(proof.includes(id),'Missing real business video '+id)
    assert.ok(testimonials.includes(id),'Source archive missing '+id)
    assert.ok(existsSync(new URL('../public/images/holistic-house/testimonial-posters/'+id+'.webp',import.meta.url)),'Archive poster missing '+id)
  }
  assert.doesNotMatch(proof,/storyQuote|fakeReview|\\"I left|\\"I came/)
  assert.match(proof,/individual|individuales|личный опыт/i)
  assert.match(proof,/not independently verified|отдельно не подтверждён|no se verifica/)
})

test('first-party CRM intake and approved business prices are retained',()=>{
  const selector=read('components/topic-journey-selector.tsx')
  const finder=read('components/business-consultation-finder.tsx')
  const browser=read('components/business-service-browser.tsx')
  const form=read('components/business-website-enquiry.tsx')
  const tabs=read('components/discovery-section-tabs.tsx')
  assert.match(selector,/<DiscoverySectionTabs locale=\{locale\} active="business"/)
  assert.match(tabs,/"tests", "services", "business", "courses"/)
  assert.match(finder,/businessConsultingCopy\[locale\]\.offers/)
  assert.match(browser,/businessConsultingCopy\[locale\]\.offers/)
  assert.match(form,/data-business-direct-option/)
  assert.match(form,/data-business-finder-context/)
  assert.match(form,/contactConsent:consent/)
  assert.match(form,/type="checkbox" required/)
  assert.match(form,/\/api\/services\/business-consulting/)
  assert.match(finder,/href="#business-direct-request"/)
  for(const lang of ['en','ru','es']) assert.match(finder,new RegExp('\\b'+lang+': \\{'))
  const portrait='/images/holistic-house/portrait-static/andy-828-3dcbabded1e9.webp'
  assert.ok(selector.includes(portrait)&&existsSync(new URL('../public'+portrait,import.meta.url)))
})
