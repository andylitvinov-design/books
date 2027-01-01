import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {RESOURCE_TABS,ALCHEMY_TABS,DEFAULT_RESOURCE_TAB,DEFAULT_ALCHEMY_TRACK,TALISMAN_COPY,TEMPLE_PANELS,ENERGY_CORRECTION_COPY} from '../lib/app/resources-menu.mjs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('Resources have exactly three ordered tabs with Artifacts, four localized Alchemy tracks and legacy temple labels',()=>{
  assert.deepEqual(RESOURCE_TABS.map(t=>t.id),['advanced','dreams','pro'])
  assert.deepEqual(RESOURCE_TABS.map(t=>t.title.ru),['Алхимия','Терапия','Артефакты'])
  assert.deepEqual(ALCHEMY_TABS.map(t=>t.id),['about','wu-xing','personality','goal'])
  assert.deepEqual(ALCHEMY_TABS.map(t=>t.title.ru),['О методе','Здоровье','Душа','Цели'])
  assert.deepEqual(TEMPLE_PANELS.map(t=>t.id),['initiations','love','talismans'])
  assert.deepEqual(TEMPLE_PANELS.map(t=>t.title.ru),['Инициации','Мистерии любви','Энергокоррекция'])
  assert.deepEqual(RESOURCE_TABS.map(t=>t.title.en),['Alchemy','Therapy','Artifacts'])
  assert.deepEqual(TEMPLE_PANELS.map(t=>t.title.en),['Initiations','Love Mysteries','Energy Correction'])
  assert.equal(DEFAULT_ALCHEMY_TRACK,'about')
  assert.ok(RESOURCE_TABS.some(t=>t.id===DEFAULT_RESOURCE_TAB))
  assert.ok(ALCHEMY_TABS.some(t=>t.id===DEFAULT_ALCHEMY_TRACK))
  for(const lang of ['ru','en','es']){
    for(const item of [...RESOURCE_TABS,...TEMPLE_PANELS])assert.ok(item.title[lang].trim())
    for(const item of ALCHEMY_TABS)for(const key of ['title','heading','intro'])assert.ok(item[key][lang].trim())
    assert.ok(TALISMAN_COPY[lang].title.trim()&&TALISMAN_COPY[lang].intro.trim())
    assert.equal(ENERGY_CORRECTION_COPY[lang].title,TEMPLE_PANELS[2].title[lang])
    for(const value of Object.values(ENERGY_CORRECTION_COPY[lang]))assert.ok(value.trim())
  }
})
test('public Resources reuses the original Alchemy and Therapy flows and real artifact and talisman catalogs',()=>{
  const dashboard=read('components/app/profile-space-dashboard.jsx')
  const potential=read('components/potential-program.tsx')
  const css=read('components/app/profile-space-dashboard.module.css')
  assert.ok(dashboard.includes('supportLanding && !personalGoalStandalone && !embeddedSection'))
  assert.ok(dashboard.includes('RESOURCE_TABS.map'))
  assert.ok(dashboard.includes('data-alchemy-track-tabs'))
  assert.ok(dashboard.includes('data-temple-tradition-tabs'))
  assert.ok(dashboard.includes("<PotentialProgram locale={selected} track={alchemyActive&&alchemyTrack!=='about'?alchemyTrack:undefined}/>"))
  assert.ok(dashboard.includes('<ResourcesTalismanCatalog locale={selected}/>'))
  assert.ok(dashboard.includes("href={'/'+selected+'/services/remote-energy-support'} prefetch={false} data-resources-reiki-book"))
  assert.ok(dashboard.includes('href={reikiLandingPath(selected)} prefetch={false} data-resources-reiki-learn'))
  assert.ok(dashboard.indexOf('data-resources-reiki-book')<dashboard.indexOf('<ResourcesTalismanCatalog locale={selected}/>'))
  assert.ok(dashboard.includes("const talismanActive = resourcesMenu && goalFormat==='pro'"))
  assert.ok(dashboard.includes('resourcesArtifactsHref(selected)'))
  assert.ok(!dashboard.includes('data-temple-panel-tabs'))
  assert.ok(dashboard.includes('dreamsActive?<ImageryTherapySlides'))
  assert.ok(dashboard.includes('data-love-constellations-method'))
  assert.ok(potential.includes('!track||proTracks[index]===track'))
  assert.ok(potential.includes('visibleSlides.map(({slide,index})'))
  assert.ok(potential.includes('visibleSlides.map(({slide:[title,description,outcome],index})'))
  assert.ok(css.includes('.dashboard[data-resources-menu] .profileTabs[data-goal-format-tabs]{grid-template-columns:repeat(3,minmax(0,1fr))}'))
  assert.ok(css.includes('.alchemyTabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))'))
})

import {AUTHOR_APPROACHES,authorApproach} from '../lib/app/author-approaches.mjs'
test('separate localized editorial sections, not registration heroes',()=>{
  for(const key of ['alchemy','goal','dreams','love','temple','talisman'])for(const locale of ['en','ru','es']){
    const copy=authorApproach(key,locale);assert.equal(copy.length,3);assert.ok(copy.every(x=>x.trim()));
    assert.equal(copy,AUTHOR_APPROACHES[key][locale]);
  }
  const profile=read('components/app/profile-goal-console.jsx');
  const start=profile.indexOf('data-goal-program-landing data-profile-space-scenic');
  const end=profile.indexOf('</header>}',start);
  const intro=profile.indexOf('<AuthorApproachIntro approach=',end);
  assert.ok(start>=0&&end>start&&intro>end);
  assert.ok(profile.slice(start,end).includes('<ProfileProgramRequest'));
  assert.ok(!profile.slice(start,end).includes('<AuthorApproachIntro'));
  assert.ok(read('components/app/author-approach-intro.jsx').includes('data-author-approach={approach}'));
})

test('both Services routes share the legacy talisman deep link and keep the default Resources panel',()=>{
 const route=read('app/[locale]/services/page.tsx')
 const spanishRoute=read('app/es/services/page.tsx')
 const document=read('components/services-support-programs-document.tsx')
 const bridge=read('components/services-assist-quiz.tsx')
 const dashboard=read('components/app/profile-space-dashboard.jsx')
 assert.ok(route.includes('<ServicesSupportProgramsDocument locale={locale} query={query} />'))
 assert.ok(spanishRoute.includes('<ServicesSupportProgramsDocument locale="es" query={query} />'))
 assert.ok(document.includes('resource === "talismans"'))
 assert.ok(document.includes('initialResource={initialResource}'))
 assert.ok(bridge.includes("initialResource?: 'talismans'"))
 assert.ok(bridge.includes('supportLanding={true} initialResource={initialResource}'))
 assert.ok(dashboard.includes("initialResource = /** @type {'artifacts' | 'talismans' | 'therapy' | null} */ (null)"))
 assert.ok(dashboard.includes("['artifacts','talismans'].includes(initialResource||'')?'pro'"))
 assert.ok(dashboard.includes("open={initialResource==='talismans'}"))
 assert.equal(DEFAULT_RESOURCE_TAB,'advanced')
})

import { ALCHEMY_OVERVIEW } from '../lib/app/author-approaches.mjs'
test('Alchemy overview explains the offer and points to the same real format picker',()=>{
  for(const l of ['en','ru','es']){
    assert.match(ALCHEMY_OVERVIEW[l].prices,/€50/);
    assert.match(ALCHEMY_OVERVIEW[l].prices,/€100/);
    assert.match(ALCHEMY_OVERVIEW[l].next,/WhatsApp.*Telegram/);
    assert.ok(ALCHEMY_OVERVIEW[l].choose&&ALCHEMY_OVERVIEW[l].details);
  }
  const profile=read('components/app/profile-goal-console.jsx');
  assert.match(profile,/presentation==='alchemy' \? [\s\S]*?services\/alchemy-of-soul#alchemy-options-title[\s\S]*?data-alchemy-overview-format[\s\S]*? : <ProfileProgramRequest/);
  const intro=read('components/app/author-approach-intro.jsx');
  assert.match(intro,/services\/alchemy-of-soul#alchemy-method-title/);
  assert.match(intro,/data-alchemy-overview-method/);
})
