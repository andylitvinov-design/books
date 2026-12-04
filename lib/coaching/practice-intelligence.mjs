import {EXPRESS_RELAX_LESSONS,EXPRESS_RELAX_VERSION} from './express-relax.mjs'
import {expressRelaxScript} from './express-relax-scripts.mjs'
import {expressRelaxExercisesHref} from './express-relax-completion.mjs'
import {buildExpressPracticeRegistry,practiceById,selectPractice} from './practice-intelligence-core.mjs'
export {PRACTICE_GOALS,expressPracticeMemoryFromProgress} from './practice-intelligence-core.mjs'
// The current course, script version and exact existing Daybook anchors remain authoritative.
export const PRACTICE_REGISTRY=buildExpressPracticeRegistry(EXPRESS_RELAX_LESSONS,expressRelaxScript,expressRelaxExercisesHref,EXPRESS_RELAX_VERSION)
export const registeredPractice=id=>practiceById(PRACTICE_REGISTRY,id)
export const choosePractice=context=>selectPractice(PRACTICE_REGISTRY,context)
