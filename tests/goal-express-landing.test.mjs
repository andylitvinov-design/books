import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {getGoalLanding,getEgyptianGoalLanding,getPersonalGoalLanding,EGYPTIAN_GOAL_REGISTRATION} from '../lib/goal-landing.mjs'
import {GOAL_COACHING_SCENARIOS,GOAL_COACHING_FRAMING} from '../lib/goal-coaching-scenarios.mjs'
import {STAGES} from '../lib/app/daybook-stages.mjs'
import {GOAL_V2_GROUP} from '../lib/coaching/my-goal-v2.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('eight localized goal screens correspond exactly to existing Daybook weeks and review',()=>{
 for(const lang of ['en','ru','es']){
  const t=getGoalLanding(lang)
  assert.equal(t.benefitsList.length,4)
  assert.deepEqual(t.lessons.map(x=>x.id),[...STAGES.map(x=>x.id),'review'])
  assert.deepEqual(t.lessons.map(x=>x.number),[1,2,3,4,5,6,7,8])
  assert.deepEqual(t.lessons.map(x=>x.sessionId),GOAL_V2_GROUP.sessions.map(x=>x.id))
  assert.equal(new Set(t.lessons.map(x=>x.sessionId)).size,8)
  for(const lesson of t.lessons){
   assert.ok(lesson.title&&lesson.subtitle&&lesson.outcome)
   assert.equal(lesson.points.length,3)
   assert.ok(lesson.points.every(x=>x.trim()))
  }
 }
})
test('public and guest goal brochures share eight independent screens; active cabinet stays compact',()=>{
 const ui=read('components/goal-landing-sections.jsx')
 const css=read('components/goal-landing-sections.module.css')
 const publicPage=read('components/public-program-overview.jsx')
 const profile=read('components/app/profile-goal-console.jsx')
 assert.match(ui,/t\.lessons\.map\(\(lesson,index\)/)
 assert.match(ui,/data-goal-landing-screen=\{lesson.id\}/)
 assert.match(ui,/data-program-session=\{index\+1\}/)
 assert.match(css,/min-height:min\(700px,calc\(100svh - 112px\)\)/)
 assert.doesNotMatch(css,/height:100dvh|overflow-y:hidden/)
 assert.match(publicPage,/<GoalLandingBenefits locale=\{p.locale\}\/><GoalLandingSections locale=\{p.locale\}\/>/)
 assert.match(profile,/\{showLanding && showGoalCourse && <GoalLandingSections locale=\{lang\} showHeading=\{false\} stageStartHref=/)
 assert.ok(ui.includes("id={stageStartHref ? 'goal-stage-description-' + lesson.sessionId : guided ? 'goal-tradition-session-'+lesson.number : undefined}"))
 assert.ok(ui.includes('href={stageStartHref(lesson.number)}'))
 assert.ok(css.includes('scroll-margin-top:96px'))
 assert.match(profile,/data-goal-public-details/)
 assert.match(profile,/goalV2DaybookHref\(root, goalId, next.week, next.step\)/)
 for(const id of [...STAGES.map(s=>s.id),'review'])assert.ok(css.includes('data-goal-art="'+id+'"'))
 for(const m of css.matchAll(/url\('\/(images\/[^']+)'\)/g))assert.ok(existsSync(new URL('../public/'+m[1],import.meta.url)),m[1])
})

test('compact consulting landing keeps exact session identities and original method and bonus copy',()=>{
 for(const lang of ['en','ru','es']){
  const t=getGoalLanding(lang)
  for(const lesson of t.lessons){
   for(const key of ['phase','methods','bonus','methodLabel','bonusLabel'])assert.ok(lesson[key]?.trim(),lang+'/'+key)
   for(const key of ['phase','methods','bonus'])assert.ok(lesson.subtitle.includes(lesson[key]),lang+'/'+key)
  }
 }
 const profile=read('components/app/profile-goal-console.jsx')
 const detail=read('components/goal-landing-sections.jsx')
 assert.match(profile,/compactLanding = showLanding && showGoalCourse && supportContext==='consulting'/)
 assert.match(profile,/compactLanding \? \(expanded && <GoalLandingSessionDetail/)
 assert.doesNotMatch(profile,/<GoalLandingSessionDetail[^>]*startHref=/)
 assert.match(profile,/!compactLanding && <>\{showLanding && showGoalCourse && <GoalLandingSections/)
 assert.match(detail,/t\.lessons\.find\(item=>item\.sessionId===sessionId\)/)
 assert.match(detail,/href=\{startHref\}/)
 assert.match(detail,/<p>\{lesson\.methods\}<\/p>/)
 const dock=read('components/unified-mobile-dock.tsx')
 const dockCss=read('app/unified-mobile-dock.css')
 assert.match(dock,/aria-label=\{ariaLabel\}/)
 assert.match(dock,/<span data-dock-compact-label=\{compactLabels\[locale\]\[id\]\} aria-hidden="true">\{label\}<\/span>/)
 assert.doesNotMatch(dock,/<span>\{label\}<\/span>\s*<span/)
 assert.match(dockCss,/data-business-active-tab="personal-goal"/)
 assert.match(dockCss,/main\[data-business-active-tab="personal-goal"\][^\n]+\[data-dock-compact-label\]::after\{content:attr\(data-dock-compact-label\)/)
 assert.doesNotMatch(dockCss,/\[data-hh-unified-dock\] \[data-dock-compact-label\]\{display:none\}/)
})

test('Egyptian practitioner offer is route-scoped, translated and does not change goal session IDs',()=>{
 assert.equal(EGYPTIAN_GOAL_REGISTRATION,'https://t.me/AndyTherapist')
 for(const locale of ['ru','en','es']){
  const offer=getEgyptianGoalLanding(locale),original=getGoalLanding(locale)
  assert.deepEqual(offer.lessons.map(l=>l.sessionId),original.lessons.map(l=>l.sessionId))
  assert.equal(offer.lessons.length,8)
  assert.deepEqual(offer.package.map(([count])=>count),['8','8','4'])
  assert.equal(offer.methodology.length,3)
  assert.equal(new Set(offer.lessons.map(l=>l.channel)).size,8)
  for(const lesson of offer.lessons) {
   assert.ok(lesson.title&&lesson.channel&&lesson.bonus&&lesson.outcome)
   assert.equal(lesson.points.length,3)
  }
  assert.ok(offer.notice.length>100)
 }
 const ru=getEgyptianGoalLanding('ru')
 for(const [index,name] of ['Исиды','Осириса','Тефнут','Маат','Хатхор','Амун Ра','Гора','Тота'].entries())assert.ok(ru.lessons[index].channel.includes(name))
 const profile=read('components/app/profile-goal-console.jsx')
 const detail=read('components/goal-landing-sections.jsx')
 assert.ok(profile.includes('const guided=compactLanding?getPersonalGoalLanding(lang,goalTradition):null'))
 assert.doesNotMatch(profile,/data-egyptian-goal-register|data-goal-register|data-goal-final-start/)
 assert.ok(profile.includes('detailsOnly={compactLanding}'))
 assert.ok(detail.includes('{startHref && <Link href={startHref}'))
 assert.ok(profile.includes('data-egyptian-goal-methodology'))
 assert.ok(profile.includes('data-egyptian-goal-package'))
 assert.ok(detail.includes('data-egyptian-goal-session-support'))
 assert.ok(detail.includes('guided?getPersonalGoalLanding(locale,tradition):getGoalLanding(locale)'))
})

test('Personal Goal About, Greek and Egyptian keep canonical sessions and isolate tradition content',()=>{
 for(const locale of ['en','ru','es']){
  const about=getPersonalGoalLanding(locale), greek=getPersonalGoalLanding(locale,'greek'), egyptian=getPersonalGoalLanding(locale,'egyptian')
  for(const offer of [about,greek,egyptian])assert.deepEqual(offer.lessons.map(x=>x.sessionId),GOAL_V2_GROUP.sessions.map(x=>x.id))
  assert.ok(about.lessons.every(x=>x.channel===null && x.bonus===null))
  assert.equal(new Set(greek.lessons.map(x=>x.channel)).size,8)
  assert.ok(greek.lessons.every(x=>x.channel && x.bonus===null))
  assert.equal(new Set(egyptian.lessons.map(x=>x.channel)).size,8)
  assert.equal(new Set(greek.lessons.map(x=>x.channelPurpose)).size,8)
  assert.equal(new Set(egyptian.lessons.map(x=>x.channelPurpose)).size,8)
  assert.deepEqual(egyptian.lessons.map(x=>x.channel),{
   ru:['Канал Исиды','Канал Хатхор','Канал Осириса','Канал Маат','Канал Мина','Канал Ра','Канал Гора','Канал Тота'],
   en:['Isis channel','Hathor channel','Osiris channel','Ma’at channel','Min channel','Ra channel','Horus channel','Thoth channel'],
   es:['Canal de Isis','Canal de Hathor','Canal de Osiris','Canal de Maat','Canal de Min','Canal de Ra','Canal de Horus','Canal de Thot']
  }[locale])
  assert.ok([...greek.lessons,...egyptian.lessons].every(x=>x.channelPurpose?.trim()))
  assert.ok(about.lessons.every(x=>x.channelPurpose===null))
  assert.deepEqual(egyptian.package.map(([count])=>count),[8])
  assert.equal(getPersonalGoalLanding(locale,'invalid').tradition,'about')
 }
 const greek=getPersonalGoalLanding('ru','greek'),egyptian=getPersonalGoalLanding('ru','egyptian')
 for(const [i,n] of ['Гермеса','Диониса, Эроса и Пана','Ареса и Артемиды','Афины','Деметры','Посейдона','Зевса','Аполлона / Афродиты'].entries())assert.ok(greek.lessons[i].channel.includes(n))
 assert.ok(egyptian.lessons[1].channel.includes('Хатхор')&&egyptian.lessons[2].channel.includes('Осириса'))
 const page=read('app/[locale]/business/page.tsx')
 assert.ok(page.includes('data-personal-goal-tradition-tabs'))
 assert.ok(page.includes('goalTradition={tradition}'))
 assert.ok(page.includes('data-personal-goal-top-nav'))
})

test('Personal Goal tradition and talisman tabs have eight standalone full screens with existing support tools',()=>{
 for(const locale of ['en','ru','es']){
  const egyptian=getEgyptianGoalLanding(locale),talisman=getPersonalGoalLanding(locale,'talisman')
  assert.equal(talisman.tradition,'talisman')
  assert.deepEqual(talisman.lessons.map(x=>x.sessionId),egyptian.lessons.map(x=>x.sessionId))
  assert.deepEqual(talisman.lessons.map(x=>x.bonus),egyptian.lessons.map(x=>x.bonus))
  assert.deepEqual(talisman.package,[egyptian.package[2]])
  assert.equal(new Set(talisman.lessons.map(x=>x.supportTitle)).size,8)
  for(const lesson of talisman.lessons)assert.ok(lesson.supportTitle&&lesson.supportPurpose&&lesson.bonus&&!lesson.channel)
 }
 const page=read('app/[locale]/business/page.tsx')
 const profile=read('components/app/profile-goal-console.jsx')
 const ui=read('components/goal-landing-sections.jsx')
 assert.ok(!page.includes('id:"talisman"')&&page.includes('query?.tradition === "talisman"'))
 assert.ok(profile.includes('data-personal-goal-talisman-resource'))
 assert.ok(profile.includes('fullTraditionLanding && <GoalLandingSections locale={lang} tradition={guided.tradition}/>'))
 assert.ok(profile.includes('showGoalCourse && !fullTraditionLanding'))
 assert.ok(ui.includes('data-goal-session-support={lesson.number}'))
 assert.ok(ui.includes('data-goal-session-channel={guided&&lesson.channel?tradition:undefined}'))
 assert.ok(ui.includes('lesson.supportPurpose'))
})

test('Personal Goal channel galleries map exactly to all deity groups and real local photos',async()=>{
 const {GOAL_CHANNEL_PHOTOS,getGoalChannelPhotos,goalChannelPhotoPath,goalChannelPhotoSource,goalChannelPhotoLicense}=await import('../lib/goal-channel-photos.mjs')
 const expected={greek:[['hermes'],['dionysus-eros','pan'],['ares','artemis'],['athena'],['demeter'],['poseidon'],['zeus'],['apollo','aphrodite']],egyptian:[['isis'],['hathor'],['osiris'],['maat'],['min'],['amun-ra'],['horus'],['thoth']]}
 const ids=[]
 for(const tradition of ['greek','egyptian']){
  assert.deepEqual(GOAL_CHANNEL_PHOTOS[tradition].map(group=>group.map(p=>p.id)),expected[tradition])
  for(let n=1;n<=8;n++){
   const group=getGoalChannelPhotos(tradition,n)
   assert.equal(group.length,expected[tradition][n-1].length)
   for(const photo of group){
    ids.push(photo.id)
    for(const lang of ['en','ru','es'])assert.ok(photo.names[lang])
    assert.ok(photo.author&&photo.license)
    assert.match(goalChannelPhotoSource(photo),/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
    assert.match(goalChannelPhotoLicense(photo),/^https:\/\/creativecommons\.org\//)
    const file=new URL('../public'+goalChannelPhotoPath(photo),import.meta.url)
    assert.ok(existsSync(file),'Missing real channel photo: '+photo.id)
    const data=readFileSync(file)
    assert.equal(data.subarray(0,4).toString(),'RIFF')
    assert.equal(data.subarray(8,12).toString(),'WEBP')
    assert.ok(data.length>=1000&&data.length<=350000,photo.id)
   }
  }
 }
 assert.equal(ids.length,19)
 assert.equal(new Set(ids).size,19)
 assert.deepEqual(getGoalChannelPhotos('about',1),[])
 assert.deepEqual(getGoalChannelPhotos('talisman',1),[])
 const ui=read('components/goal-landing-sections.jsx')
 assert.ok(ui.includes('getGoalChannelPhotos(tradition,lesson.number)'))
 assert.ok(ui.includes('data-goal-channel-photo={photo.id}'))
})

test('five Goal Coaching scenario introductions are complete, ordered and localized',()=>{
 assert.deepEqual(GOAL_COACHING_SCENARIOS.map(item=>item.id),['egyptian','spirit-kings','sephirotic','norse-runes','elegua'])
 for(const locale of ['en','ru','es']){
  assert.ok(GOAL_COACHING_FRAMING[locale].trim())
  for(const entry of GOAL_COACHING_SCENARIOS){
   assert.equal(entry[locale].length,entry.id==='egyptian'?5:4)
   assert.ok(entry[locale].every(value=>typeof value==='string' && value.trim()))
  }
  assert.equal(new Set(GOAL_COACHING_SCENARIOS.map(item=>item[locale][0])).size,5)
 }
 const page=read('app/[locale]/business/page.tsx')
 assert.match(page,/aria-current=\{activeTradition===item.id/)
 assert.ok(page.indexOf('data-goal-coaching-scenario')<page.indexOf('<StandalonePersonalGoalProgram locale='))
 assert.match(page,/\(!scenario \|\| scenario.id==="egyptian"\) && <StandalonePersonalGoalProgram/)
})

test('Egyptian landing uses the owner plan and approved channel photos without changing session identities',async()=>{
 const {getGoalChannelPhotos}=await import('../lib/goal-channel-photos.mjs')
 const ru=getPersonalGoalLanding('ru','egyptian')
 assert.deepEqual(ru.lessons.map(x=>x.title),['Выбор цели','Импульс роста','Снятие ступора','Программа перемен','Личная уникальность','Масштаб явления','Достижение победы','Новые горизонты'])
 assert.deepEqual([...new Set(ru.lessons.map(x=>x.phase))],['Часть А. Активация','Часть Б. Достижение'])
 assert.deepEqual(getGoalChannelPhotos('egyptian',2).map(photo=>photo.id),['hathor'])
 assert.deepEqual(getGoalChannelPhotos('egyptian',5).map(photo=>photo.id),['min'])
 assert.equal(getGoalChannelPhotos('egyptian',3)[0].id,'osiris')
 assert.deepEqual(getGoalChannelPhotos('egyptian',8).map(photo=>photo.id),['thoth'])
 for(const lang of ['ru','en','es']){
  const t=getPersonalGoalLanding(lang,'egyptian')
  assert.ok(t.notice.length>100)
  assert.deepEqual(t.lessons.map(x=>x.bonuses.length),[1,2,2,2,2,2,2,2])
  assert.deepEqual([t.lessons[1].channel,t.lessons[4].channel,t.lessons[7].channel],{
   ru:['Канал Хатхор','Канал Мина','Канал Тота'],
   en:['Hathor channel','Min channel','Thoth channel'],
   es:['Canal de Hathor','Canal de Min','Canal de Thot']
  }[lang])
  assert.deepEqual(t.lessons[1].bonuses,{
   ru:['Подкачка через артефакт в канале Хатхор.','По желанию: обсуждение гомеопатии в контексте силы и уверенности.'],
   en:['Symbolic work with an artifact in the Hathor channel.','Optional discussion of homeopathy in the context of strength and confidence.'],
   es:['Trabajo simbólico con un artefacto en el canal de Hathor.','Conversación opcional sobre homeopatía en el contexto de la fuerza y la confianza.']
  }[lang])
  assert.deepEqual(t.lessons[4].bonuses,{
   ru:['Подкачка в канале Мина.','Расширенная сефиротическая мандала.'],
   en:['Symbolic work in the Min channel.','An extended Sephirotic mandala.'],
   es:['Trabajo simbólico en el canal de Min.','Un mandala sefirótico ampliado.']
  }[lang])
  assert.deepEqual(t.lessons[7].bonuses,{
   ru:['Диагностика возможностей и подкачка в канале Тота.','Гипнокоррекция личных ограничений через «Поля Иару».'],
   en:['Review possibilities and work symbolically with the Thoth channel.','A guided practice with the Fields of Iaru to reflect on personal limitations.'],
   es:['Revisión de oportunidades y trabajo simbólico en el canal de Thot.','Práctica guiada de los Campos de Iaru para reflexionar sobre límites personales.']
  }[lang])
  assert.deepEqual(t.lessons.map(x=>x.sessionId),getGoalLanding(lang).lessons.map(x=>x.sessionId))
 }
 const ui=read('components/goal-landing-sections.jsx')
 assert.match(ui,/data-egyptian-goal-phase/)
 assert.match(ui,/lesson.bonuses.map/)
})

test('Egyptian-only brochure downloads point to both real print PDFs',()=>{
 const ui=read('components/goal-landing-sections.jsx')
 assert.match(ui,/t.program&&<div[^>]*data-egyptian-program-downloads/)
 assert.match(ui,/href=\{egyptianGoalReportPdf\(lang\)\}/)
 const resolver=read('lib/goal-program-pdf.mjs')
 assert.match(resolver,/EGYPTIAN_GOAL_REPORT_EDITION='a4-20261227'/)
 for(const locale of ['ru','en']){
  const pdf=readFileSync(new URL('../public/reports/egyptian-goal-program/'+locale+'-a4-20261227.pdf',import.meta.url))
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-')
  assert.ok(pdf.length<600_000)
 }
})
