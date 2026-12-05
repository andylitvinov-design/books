#!/usr/bin/env node
// Offline manual QA; never invokes a provider, logs client content or uploads data.
import {readFileSync} from 'node:fs'
import {livingCoachAcceptanceCommand} from '../lib/coaching/living-coach-acceptance.mjs'
try{
 const result=livingCoachAcceptanceCommand(process.argv.slice(2),{readText:path=>readFileSync(path,'utf8')})
 process.stdout.write(JSON.stringify(result.output,null,2)+'\n')
 process.exitCode=result.exitCode
}catch(error){
 const message=typeof error?.message==='string'&&/^LIVING_ACCEPTANCE_[A-Z_]+$/u.test(error.message)?error.message:'LIVING_ACCEPTANCE_ERROR'
 process.stderr.write(message+'\n')
 process.exitCode=2
}
