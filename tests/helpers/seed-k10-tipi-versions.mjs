// Isolated CI fixture only. Not a migration or production seed.
import { createHash } from 'node:crypto'
import { K10_NSW_DEFINITIONS } from '../../data/assessments/k10-nsw-four-weeks-v1.mjs'
import { TIPI_10_RU_V1 } from '../../data/assessments/tipi-10-ru-v1.mjs'
import { canonicalJSON } from '../../lib/assessments/contracts.js'
import { assertIsolated } from './app-db-setup.mjs'

export async function seedK10TipiTestVersions(db) {
  assertIsolated()
  for (const d of [...K10_NSW_DEFINITIONS, TIPI_10_RU_V1]) {
    const {contentHash,...body}=d
    if ('sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex') !== contentHash)
      throw Error('K10_TIPI_FIXTURE_HASH_MISMATCH')
    await db.query(`insert into app.assessment_versions
      (id,definition_key,definition_version,instrument_locale,translation_version,definition,questions,answer_schema,
       scoring_key,scoring_version,result_schema,timeframe,source_metadata,content_hash,status)
      values ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8::jsonb,$9,$10,$11::jsonb,$12,$13::jsonb,$14,'published')`,
      [d.id,d.key,d.version,d.instrumentLocale,d.translationVersion,JSON.stringify(d),JSON.stringify(d.questions),
       JSON.stringify({type:'integer',minimum:d.answerScale.min,maximum:d.answerScale.max}),d.scoringKey,d.scoringVersion,
       JSON.stringify({version:d.resultVersion}),d.timeframe,JSON.stringify(d.source),contentHash])
    const stored=(await db.query('select definition,content_hash,status from app.assessment_versions where id=$1',[d.id])).rows[0]
    if (stored?.status!=='published'||stored.content_hash!==contentHash||canonicalJSON(stored.definition)!==canonicalJSON(d))
      throw Error('K10_TIPI_FIXTURE_READBACK_MISMATCH')
  }
}
