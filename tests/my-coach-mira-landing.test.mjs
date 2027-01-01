import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('My Coach opens on Mira invitation and scrolls to a working filtered directory', () => {
  const component = read('components/my-coach-catalog.jsx')
  const css = read('components/my-coach-mira-landing.module.css')
  assert.match(component, /data-my-coach-hero=\{selected\.id\}/)
  assert.match(component, /data-my-coach-hero-start=\{selected\.id\}/)
  assert.match(component, /href=\{startHref\}/)
  assert.match(component, /id="my-coach-top"/)
  assert.match(component, /id="all-coaches"/)
  assert.match(component, /setTopic\(current => current === item.id \? 'all' : item.id\)/)
  assert.match(component, /import \{catalogCourseHref\} from '@\/lib\/my-coach-catalog-view\.mjs'/)
  // The rail now resolves each course for the selected coach, including Mira.
  assert.match(component, /const href=catalogCourseHref\(p,selected\.id\)/)
  assert.match(component, /if\(!href\)return <span[^>]+data-my-coach-course-unavailable=\{id\} aria-disabled="true"/)
  assert.match(component, /data-my-coach-course-link=\{id\} href=\{href\}/)
  assert.doesNotMatch(component, /data-my-coach-free-course/)
  assert.match(component, /All programs available/)
  assert.match(component, /data-my-coach-program-panel/)
  assert.match(component, /scrollIntoView/)
  assert.match(component, /COACH_PERSONAS/)
  assert.match(component, /aria-pressed=\{selected\.id === id\}/)
  assert.match(component, /iHelp/)
  assert.match(css, /@media\(max-width:540px\)/)
  assert.match(css, /@media\(max-width:355px\)/)
  assert.match(css, /my-coach-portraits\.avif/)
  assert.doesNotMatch(component, /<video[^>]+autoplay|<audio[^>]+autoplay/i)
  assert.match(component, /document\.querySelector\('\[data-hh-ihelp-trigger\]'\)/)
  assert.match(component, /nativeHelp\.click\(\)/)
  assert.match(css, /:global\(body\):has\(\.landing\) :global\(\[data-hh-ihelp-trigger\]\)/)
})
