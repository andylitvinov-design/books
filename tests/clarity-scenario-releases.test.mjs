import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {appendFile, cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {dirname, join} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import test from 'node:test'
import {coachCourseHandoffEligible} from '../lib/coaching/coach-course-continuity.mjs'
import {
  ACTIVE_CLARITY_DIALOGUE_RELEASE, clarityReleaseForReviewVersion, clarityReleaseForScenarioVersion, resolveClarityDialogueRelease
} from '../lib/coaching/clarity-scenario-releases.mjs'
import {
  clarityReleaseScenario, clarityReleaseTimeGuidance, clarityReleaseGuidance, clarityReleaseGateFields,
  clarityReleaseSharedFlow, clarityReleaseReviewOf, clarityReleaseEvidenceAllowed, clarityReleaseEvidenceSource
} from '../lib/coaching/clarity-scenario-releases-content.mjs'

const previous = 'clarity-20261128-contact'
const topic = 'clarity-20261128-topic'
const revised = 'clarity-20261129-contact'
const bodyId = 'd9ecd5641eff246de464ad30c4f323623094c1fb103b4e2b05302664317946df'
const days = ['clarity_day_1', 'clarity_day_2', 'clarity_day_3']
const root = fileURLToPath(new URL('../', import.meta.url))
const cli = 'scripts/clarity-scenario-release.mjs'

test('three dated releases preserve one exact A/B/C body and two separate opening decisions', () => {
  for (const day of days) {
    const releases = [previous, topic, revised].map(id => resolveClarityDialogueRelease(day, id))
    assert.deepEqual(releases.map(row => row.openingPolicy), ['contact-first', 'topic-first', 'contact-first'])
    assert.deepEqual(releases.map(row => row.earlyContactPolicy), ['standard', 'topic-by-two-minutes', 'topic-by-two-minutes'])
    assert.deepEqual(releases.map(row => row.bodyId), [bodyId, bodyId, bodyId])
    assert.equal(clarityReleaseForScenarioVersion(day, releases[0].scenarioVersion).id, previous)
    assert.equal(clarityReleaseForReviewVersion(day, releases[0].reviewVersion).id, previous)
    assert.equal(resolveClarityDialogueRelease(day).id, ACTIVE_CLARITY_DIALOGUE_RELEASE)
    assert.equal(releases[2].parentRelease, topic)
  }
  for (const invalid of ['', '__proto__', 'constructor', null, 4, {}]) {
    assert.equal(resolveClarityDialogueRelease('clarity_day_1', invalid), null)
    assert.equal(resolveClarityDialogueRelease(invalid, previous), null)
    assert.equal(clarityReleaseForScenarioVersion('clarity_day_1', invalid), null)
    assert.equal(clarityReleaseScenario('clarity_day_1', invalid), null)
    assert.equal(clarityReleaseGuidance('clarity_day_1', invalid), null)
    assert.equal(clarityReleaseTimeGuidance('clarity_day_1', invalid, 45), null)
    assert.equal(clarityReleaseGateFields('clarity_day_1', invalid), null)
    assert.equal(clarityReleaseSharedFlow('clarity_day_1', invalid), null)
    assert.equal(clarityReleaseEvidenceAllowed('clarity_day_2', invalid, 'test_observation', () => null), false)
  }
  assert.equal(resolveClarityDialogueRelease('goal_result', previous), null)
  assert.equal(clarityReleaseForScenarioVersion(days[0], resolveClarityDialogueRelease(days[1]).scenarioVersion), null)
})

test('November 30 pinned Clarity edition retains its exact original timing', () => {
  const day = days[0]
  const current = resolveClarityDialogueRelease(day,'clarity-20261130-timing')
  assert.match(clarityReleaseTimeGuidance(day, current.id, 179), /0–3 min situation/)
  assert.match(clarityReleaseTimeGuidance(day, current.id, 180), /3–9 min balance/)
  assert.match(clarityReleaseTimeGuidance(day, current.id, 1019), /14–17 min support/)
  assert.match(clarityReleaseTimeGuidance(day, current.id, 1020), /17–19 min integration/)
  assert.match(clarityReleaseTimeGuidance(day, current.id, 1200), /Time limit reached/)
  assert.match(clarityReleaseTimeGuidance(day, revised, 180), /0–4 min situation/)
  assert.match(clarityReleaseTimeGuidance(day, revised, 960), /16–19 min integration/)
  assert.match(clarityReleaseGuidance(day, current.id, 'ru'), /0–3 min situation/)
  for (const session of days) {
    for (const release of [previous, topic, revised, current.id]) {
      const {scenarioVersion} = resolveClarityDialogueRelease(session, release)
      assert.equal(coachCourseHandoffEligible(session, {scenarioVersion}), true)
      assert.equal(coachCourseHandoffEligible(session, {scenarioVersion, paused: true}), false)
    }
    assert.equal(coachCourseHandoffEligible(session, {scenarioVersion: 'unknown'}), false)
    assert.equal(coachCourseHandoffEligible(session, {}), session !== day)
    for (const locale of ['en', 'ru', 'es']) {
      const { fields, stages } = clarityReleaseScenario(session, current.id, locale)
      const old = clarityReleaseScenario(session, revised, locale)
      assert.deepEqual({ fields, stages }, { fields: old.fields, stages: old.stages })
    }
  }
})

test('archived Clarity contains the localized questions, gates, methods and timing for all three sessions', () => {
  const counts = [25, 32, 21]
  for (const [index, day] of days.entries()) {
    for (const locale of ['en', 'ru', 'es']) {
      const before = clarityReleaseScenario(day, previous, locale)
      assert.equal(before.fields.length, counts[index])
      assert.equal(before.stages.length, 6)
      assert.deepEqual(before, clarityReleaseScenario(day, revised, locale))
      assert.deepEqual(before, clarityReleaseScenario(day, topic, locale))
      assert.ok(before.fields.every(row => row.question && row.id))
      assert.ok(clarityReleaseGuidance(day, previous, locale).includes(before.fields.at(-2).question) ||
        clarityReleaseGuidance(day, previous, locale).includes(before.fields[0].question))
      assert.ok(clarityReleaseGateFields(day, previous).some(field => field.kind === 'review'))
    }
    for (const seconds of [null, -1, 0, 179, 180, 420, 660, 900, 1020, 1140, 1199, 1200]) {
      assert.equal(clarityReleaseTimeGuidance(day, previous, seconds), clarityReleaseTimeGuidance(day, revised, seconds))
    }
  }
  assert.ok(clarityReleaseSharedFlow(days[2], previous).includes('consented continuity'))
  assert.ok(clarityReleaseReviewOf(days[1], previous, 'reviewed_summary').includes('test_status'))
  assert.equal(clarityReleaseEvidenceSource(days[1], previous, 'test_observation'), 'test_status')
  assert.equal(clarityReleaseEvidenceAllowed(days[1], topic, 'test_observation', () => ({status:'confirmed',quote:'planned'})), false)
  assert.equal(clarityReleaseEvidenceAllowed(days[1], revised, 'test_observation', () => ({status:'confirmed',quote:'tried'})), true)
  assert.equal(clarityReleaseScenario(days[0], previous, 'ru').fields[0].question,
    'Хотите, мы посвятим немного времени вам и тому, что сейчас важно?')
})

test('local rollback changes only the default and rejects an unknown or modified release', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'clarity-release-'))
  t.after(() => rm(dir, {recursive: true, force: true}))
  async function copy(file) {
    await mkdir(dirname(join(dir, file)), {recursive: true})
    await cp(join(root, file), join(dir, file), {recursive: true})
  }
  await copy(cli)
  const archive = 'lib/coaching/clarity-scenario-releases'
  await copy(archive)
  const command = (...args) => spawnSync(process.execPath, [cli, ...args], {cwd: dir, encoding: 'utf8'})
  assert.equal(command('verify').status, 0)
  let result = command('activate', previous)
  assert.equal(result.status, 0, result.stderr)
  const pointer = await readFile(join(dir, archive, 'active.mjs'), 'utf8')
  assert.ok(pointer.includes(previous))
  result = command('activate', 'no-such-release')
  assert.notEqual(result.status, 0)
  assert.equal(await readFile(join(dir, archive, 'active.mjs'), 'utf8'), pointer)
  const diff = JSON.parse(command('compare', previous, topic).stdout)
  assert.equal(diff.openingPolicy.to, 'topic-first')
  assert.equal(diff.bodyId, undefined)
  assert.equal(command('publish', previous).status, 1)
  for (const name of ['coaching/clarity-course-scenarios.mjs', 'coaching/clarity-day-one-scenario.mjs', 'profile/development-vectors.mjs']) {
    const target = join(dir, 'lib', name)
    await mkdir(dirname(target), {recursive: true})
    await cp(join(dir, archive, 'bodies', bodyId, name), target)
  }
  await writeFile(join(dir, 'lib/coaching/coach-profile-intake.mjs'), '// Synthetic fixture.\n')
  const git = (...args) => {
    const result = spawnSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], {cwd:dir, encoding:'utf8'})
    assert.equal(result.status, 0, result.stderr)
    return result.stdout.trim()
  }
  git('init', '-q')
  git('add', 'lib')
  git('commit', '-qm', 'Synthetic editorial inputs')
  const publish = (id, commit) => command('publish', id, '--parent', revised, '--source', commit, '--opening', 'contact-first',
    '--followup', 'topic-by-two-minutes', '--reason', 'Verify local editorial publication')
  result = publish('clarity-fixture', git('rev-parse', 'HEAD'))
  assert.equal(result.status, 0, result.stderr)
  assert.equal(command('verify').status, 0)
  assert.equal(await readFile(join(dir, archive, 'active.mjs'), 'utf8'), pointer)
  await appendFile(join(dir, 'lib/coaching/clarity-day-one-scenario.mjs'), '\n// Test changes to a versioned body.\n')
  git('add', 'lib/coaching/clarity-day-one-scenario.mjs')
  git('commit', '-qm', 'Attempt to reuse historical versions')
  result = publish('clarity-reuse', git('rev-parse', 'HEAD'))
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /new scenario and review versions/)
  assert.deepEqual(await readdir(join(dir, archive, 'bodies')), await readdir(join(root, archive, 'bodies')))
  assert.equal(command('verify').status, 0)
  await copy('lib/coaching/clarity-scenario-releases.mjs')
  await copy('lib/coaching/clarity-scenario-releases-content.mjs')
  const dayOne = join(dir, 'lib/coaching/clarity-day-one-scenario.mjs')
  const scenario = join(dir, 'lib/coaching/clarity-course-scenarios.mjs')
  const original = clarityReleaseScenario(days[0], previous, 'ru').fields[0].question
  const candidate = 'Редакционный пример нового приглашения'
  await writeFile(dayOne, (await readFile(dayOne, 'utf8')).replaceAll('day-one-v5', 'day-one-example').replace(original, candidate))
  await writeFile(scenario, (await readFile(scenario, 'utf8')).replaceAll('two-support-v1', 'two-support-example')
    .replaceAll('three-goal-v1', 'three-goal-example'))
  git('add', 'lib/coaching/clarity-course-scenarios.mjs', 'lib/coaching/clarity-day-one-scenario.mjs')
  git('commit', '-qm', 'New scenario / review IDs and revised synthetic wording')
  result = publish('clarity-fixture-next', git('rev-parse', 'HEAD'))
  assert.equal(result.status, 0, result.stderr)
  assert.equal(command('activate', 'clarity-fixture-next').status, 0)
  const revisedContent = await import(pathToFileURL(join(dir, 'lib/coaching/clarity-scenario-releases-content.mjs')).href)
  assert.equal(revisedContent.clarityReleaseScenario(days[0], undefined, 'ru').fields[0].question, candidate)
  assert.equal(revisedContent.clarityReleaseScenario(days[0], previous, 'ru').fields[0].question, original)
  assert.equal(command('activate', previous).status, 0)
  const file = join(dir, archive, 'bodies', bodyId, 'coaching/clarity-day-one-scenario.mjs')
  await appendFile(file, '\n// historically incorrect edit\n')
  assert.notEqual(command('verify').status, 0)
  assert.notEqual(command('activate', revised).status, 0)
  assert.equal(await readFile(join(dir, archive, 'active.mjs'), 'utf8'), pointer)
})
