import {EXPRESS_RELAX_LESSONS,EXPRESS_RELAX_VERSION,expressRelaxNoteClosed} from './express-relax.mjs'
import {readRelaxTensionNote} from './relax-tension-rating.mjs'
import {expressRelaxScript} from './express-relax-scripts.mjs'
import {expressRelaxExercisesHref} from './express-relax-completion.mjs'
import {buildExpressPracticeRegistry,practiceById,selectPractice,expressPracticeMemoryFromProgress as projectPracticeMemory} from './practice-intelligence-core.mjs'
export {PRACTICE_GOALS} from './practice-intelligence-core.mjs'
export const expressPracticeMemoryFromProgress=progress=>projectPracticeMemory(progress,{readTension:readRelaxTensionNote,isClosed:expressRelaxNoteClosed})
// The current course, script version and exact existing Daybook anchors remain authoritative.
export const PRACTICE_REGISTRY=buildExpressPracticeRegistry(EXPRESS_RELAX_LESSONS,expressRelaxScript,expressRelaxExercisesHref,EXPRESS_RELAX_VERSION)
export const registeredPractice=id=>practiceById(PRACTICE_REGISTRY,id)
export const choosePractice=context=>selectPractice(PRACTICE_REGISTRY,context)
