import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {captureBrowserProblem,captureProblem,captureUiMime} from '../lib/coaching/caesar-capture-ui.mjs'
const browser=(mime='video/mp4')=>({isSecureContext:true,AudioContext:function(){},MediaStream:function(){},MediaRecorder:{isTypeSupported:t=>t===mime}})
test('preflight is local and blocks missing HTTPS, audio or recorder',()=>{assert.equal(captureBrowserProblem(browser()),null);assert.equal(captureBrowserProblem({...browser(),isSecureContext:false}),'INSECURE_CONTEXT');assert.equal(captureBrowserProblem({...browser(),AudioContext:null}),'AUDIO_UNSUPPORTED');assert.equal(captureBrowserProblem({...browser(),MediaRecorder:null}),'RECORDER_UNSUPPORTED')})
test('generic MP4 first, WebM only if supported',()=>{assert.equal(captureUiMime(browser()),'video/mp4');assert.equal(captureUiMime(browser('video/webm;codecs=vp8,opus')),'video/webm;codecs=vp8,opus');assert.equal(captureUiMime(browser('audio/mp4')),null)})
test('safe errors distinguish preflight and attempted allocation',()=>{assert.match(captureProblem('AUDIO_MISSING',false),/не отправлялся/);assert.match(captureProblem('RATE_LIMITED',true),/Не повторяйте/);assert.doesNotMatch(captureProblem('secret-value',true),/secret-value/)})
test('one explicit start, no checkbox and same protected endpoint',()=>{const c=readFileSync(new URL('../components/caesar-webrtc-capture-lab.jsx',import.meta.url),'utf8');assert.doesNotMatch(c,/type="checkbox"/);assert.match(c,/onClick=\{start\}/);assert.match(c,/attempt.current=true;setState\('connecting'\)/);assert.match(c,/\/api\/admin\/caesar-webrtc-capture/);assert.match(c,/job:'greeting-ru',freeOnly:true,editorialOnly:true/);assert.match(c,/navigator.share\(\{files:\[item\]\}\)/)})
test('simple view uses existing admin guard before rendering and retains advanced lab',()=>{const c=readFileSync(new URL('../app/admin/coach-live-avatar/page.jsx',import.meta.url),'utf8');assert.ok(c.indexOf('if(!await requireAdminRequest())')<c.indexOf("if(params?.caesar==='1')"));assert.match(c,/allowed=\{captureReady\(\)\}/);assert.match(c,/<CoachLiveAvatarLab status=\{pilotPublicStatus\(\)\}/)})
test('automatic archive before allowing another capture and after stream stop',()=>{const c=readFileSync(new URL('../components/caesar-webrtc-capture-lab.jsx',import.meta.url),'utf8');assert.match(c,/archiveStatus\(\)/);assert.match(c,/await archiveFile\(blob\)/);assert.match(c,/await awaitCaptureHydration/);assert.doesNotMatch(c,/до 60 секунд Simli/);assert.match(c,/recoverCapture\(\)/)})

test('owner sign-in returns to the fixed Caesar editor without starting a recording', () => {
  const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
  const editor = source('app/admin/coach-live-avatar/page.jsx')
  const login = source('app/admin/login/page.js')
  const web = source('components/practitioner-auto-entry.jsx')
  const access = source('lib/app/practitioner-access.js')
  const api = source('app/api/app/[...path]/route.js')
  const target = "caesarCapture: '/admin/coach-live-avatar?caesar=1'"
  assert.ok(editor.includes("if(!await requireAdminRequest())redirect(params?.caesar==='1'?'/admin/login?destination=caesarCapture':'/admin/login')"))
  assert.ok(login.includes("'caesarCapture'") && login.includes('practitionerDestination[destination]'))
  assert.ok(web.includes(target) && access.includes(target))
  assert.ok(web.includes('response.redirectUrl !== ADMIN_DESTINATIONS[safeDestination]'))
  assert.equal(api.split("'practitioner-caesarCapture'").length - 1, 3)
  assert.ok(api.includes('/admin/login?destination=caesarCapture'))
  assert.ok(api.includes('!practitionerEmailAllowed(actor) || !await repo.isPractitioner(actor)'))
  assert.doesNotMatch(editor, /fetch\(|createSimli|createCaptureToken/)
})
