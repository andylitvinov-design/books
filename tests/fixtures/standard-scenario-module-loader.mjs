// Test-only injected scenario data. No real session or production module.
import {registerHooks} from 'node:module'
import {compileStandardScenario,compileStandardProgram,projectStandardScenarios} from '../../lib/coaching/standard-scenario-contract.mjs'
import {fixtureStandardScenario} from './standard-scenario-module-data.mjs'
const old=compileStandardScenario(fixtureStandardScenario)
const next=compileStandardScenario({...fixtureStandardScenario,edition:2,interactions:[{kind:'tarot-selection-v1',field:'field_1'}]})
const draft=compileStandardScenario({...fixtureStandardScenario,edition:3,published:false})
const {title,description,stages}=fixtureStandardScenario
const program={kind:'program',slug:'fixture_program',edition:1,published:true,title,description,access:'free',sessions:[{slug:'first',title,description,stages},{slug:'second',title,description,stages}]}
const {publicRows,runtime}=projectStandardScenarios([old,next,draft,...compileStandardProgram(program),...compileStandardProgram({...program,edition:2}),...compileStandardProgram({...program,edition:3,published:false})])
registerHooks({load(url,context,nextLoad){
 const loaded=nextLoad(url,context)
 if(url.endsWith('/lib/coaching/scenario-modules/public-index.mjs'))return {...loaded,source:'export const STANDARD_SCENARIO_PUBLIC_ROWS='+JSON.stringify(publicRows)}
 if(url.endsWith('/lib/coaching/scenario-modules/runtime-index.mjs'))return {...loaded,source:'export const STANDARD_SCENARIO_RUNTIME_ROWS='+JSON.stringify(runtime)}
 return loaded
}})
