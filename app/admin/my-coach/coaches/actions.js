'use server'

import {inspectCoachStudioDraft, readCoachStudioDraft} from '@/lib/coaching/coach-studio-draft.mjs'
import {releaseCoachStudioCard, reviewCoachStudioDraft, saveCoachStudioDraft, saveCoachStudioPhoto, studioEditorView} from '@/lib/app/my-coach-studio-drafts'
import {requireAdminActor} from '@/lib/prescriptions/admin'

export async function submitCoachStudioDraft(_previous, form) {
  if (form.get('intent') !== 'check') {
    const result = await saveCoachStudioDraft(form)
    return result.draft ? {...result, draft: studioEditorView(result.draft)} : result
  }
  if (!await requireAdminActor()) return {status: 'forbidden'}
  try {
    const {draft} = readCoachStudioDraft(form)
    return {status: 'checked', checks: inspectCoachStudioDraft(draft)}
  } catch (error) {
    return {status: 'invalid', reason: error.message}
  }
}

export async function submitCoachStudioPhoto(_previous, form) {
  return saveCoachStudioPhoto(form)
}

export async function submitCoachStudioRelease(_previous, form) {
  return form.get('intent') === 'review' ? reviewCoachStudioDraft(form) : releaseCoachStudioCard(form)
}
