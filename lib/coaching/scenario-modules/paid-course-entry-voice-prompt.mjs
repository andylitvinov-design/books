import {replaceCoachLivePromptSections} from '../coach-live-prompt.mjs'
import {paidEntryVoiceReceiptMatches} from './paid-course-entry-voice.mjs'
// Only the public presentation and generic choice enter the nonpersonal
// owner rehearsal. The sealed navigation proof and account/run data do not.
export function paidEntryVoicePrompt(original,descriptor){
 if(!paidEntryVoiceReceiptMatches(descriptor,descriptor))throw Error('PAID_ENTRY_VOICE_INVALID')
 const choices=Object.entries(descriptor.acknowledgements).map(([action,line])=>action+': '+JSON.stringify(line)).join('; ')
 return replaceCoachLivePromptSections(original,{
  dialogue:['For this bounded course-entry rehearsal, listen to the actual human choice. Acknowledge a clear choice once in the selected voice. Do not ask another question. If the answer is ambiguous, wait for the existing on-screen choice.'],
  scenario:['FREE COURSE ENTRY ONLY. On the initial application start, say exactly '+JSON.stringify(descriptor.opening)+' in the selected natural coach voice. Then wait for real speech. Never repeat or rephrase this invitation. Only after the distinct application control confirming restart, if the initial phase was a previous-course choice, say exactly '+JSON.stringify(descriptor.presentationOpening)+' and wait. Only after the application control verifying unavailable access, say exactly '+JSON.stringify(descriptor.accessUnavailable)+' and finish without a question. Only after the separate application control opening the funding form, say exactly '+JSON.stringify(descriptor.paymentInvitation)+' and finish without a question.'],
  protocol:['No substantive session or private facts. The application independently verifies final microphone evidence. On an explicit choice say only its single acknowledgement: '+choices+'. After an application-confirmed restart and new presentation, acknowledge only accept: '+JSON.stringify(descriptor.presentationAcknowledgements.accept)+' or decline: '+JSON.stringify(descriptor.presentationAcknowledgements.decline)+'. Never claim a balance, payment, admission, progress, or saved protocol. Do not begin the paid course.'],
  tools:['No tools. No model-issued payment or navigation authority.'],
  startFinish:['One invitation and at most one acknowledgement per admitted entry module. A verified restart can advance to the second module once; it cannot repeat the history question. No reminder or paid lesson. The application owns the access check and UI. Stop when asked.']
 })
}
