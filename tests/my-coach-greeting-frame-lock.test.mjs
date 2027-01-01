import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('Play uses the measured frame ratios for ordinary greeting, not a changing viewport',()=>{
 const jsx=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
 assert.match(jsx,/setGreetingFrame\(\{media:media.width\/media.height,portrait:portrait.width\/portrait.height\}\)/)
 assert.match(jsx,/data-coach-greeting-frame-locked=\{greetingFrame\?'true':undefined\}/)
 assert.match(jsx,/'--hh-greeting-media-ratio':greetingFrame.media,'--hh-greeting-portrait-ratio':greetingFrame.portrait/)
 const lock=css.slice(css.lastIndexOf('/* Keep the measured preview frame after Play.'))
 assert.match(lock,/data-expanded='false'\]\[data-coach-greeting-frame-locked\]:not\(\[data-coach-portrait-mode='practice'\]\):not\(:has\(\[data-coach-smart-start\]\)\) :is\(\.cinemaMedia,\.cinemaShade\)\{\s*width:100%;height:auto;aspect-ratio:var\(--hh-greeting-media-ratio\)/)
 assert.match(lock,/\.portraitSpace\{\s*flex:0 0 auto;width:100%;height:auto;min-height:0;aspect-ratio:var\(--hh-greeting-portrait-ratio\)/)
})
