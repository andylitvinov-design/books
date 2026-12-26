// The editor owns one lock across draft, photo and release actions. The
// server still checks the exact revision and idempotency receipt.
export function submitStudioForm(event, mutation, busy, dispatch, transition, makeForm = (form, submitter) => new FormData(form, submitter)) {
  event.preventDefault()
  if (busy || mutation.current) return false
  const form = makeForm(event.currentTarget, event.nativeEvent?.submitter)
  mutation.current = true
  try {
    transition(() => dispatch(form))
  } catch (error) {
    mutation.current = false
    throw error
  }
  return true
}

const revisionValue = value => typeof value === 'string' && /^(?:0|[1-9]\d{0,9})$/.test(value) && Number(value)<2147483647 ? Number(value) : null
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
// Do not advance editor state from a lost, unrelated, or stale successful response.
// This is a client consistency guard, not a substitute for server authorization.
export function studioMutationReceipt(result,form,kind) {
 const draft=result?.draft,revision=revisionValue(form?.get?.('revision')),id=form?.get?.('id')
 if(!object(draft)||typeof id!=='string'||!id||draft.id!==id||revision===null||!Number.isSafeInteger(draft.revision)||!object(draft.content))return false
 if(kind==='draft')return result.status==='saved'&&draft.revision===revision+1&&draft.slug===form.get('slug')
 if(kind==='photo')return result.status==='photo_saved'&&draft.revision===revision+1&&object(draft.media)&&typeof draft.media.version==='string'&&draft.media.version.length>0&&object(draft.media.alt)
 if(draft.revision!==revision)return false
 if(kind==='release'&&result.status==='reviewed')return form.get('intent')==='review'&&draft.reviewed_revision===revision
 if(kind!=='release'||result.status!=='released')return false
 const intent=form.get('intent')
 if(intent==='unpublish')return draft.active_version===null
 const target=intent==='publish'?revision:intent==='rollback'?revisionValue(form.get('targetVersion')):null
 return target!==null&&target>0&&draft.active_version===target
}

// Track form edits independently of server revisions. A confirmed save may
// cover only the form snapshot sent before the administrator kept typing.
export function createStudioDraftEdits() {
 let edited=0,saved=0
 return {
  changed(){edited++;return edited},
  snapshot(){return edited},
  confirm(snapshot){if(Number.isSafeInteger(snapshot)&&snapshot>=saved&&snapshot<=edited)saved=snapshot;return edited!==saved},
  dirty(){return edited!==saved},
 }
}
// Review and publish require saved edits. Emergency withdrawal and an
// explicit rollback still operate on immutable, previously saved versions.
export function studioReleaseIntentAllowed(dirty,intent) {
 return !dirty||intent==='rollback'||intent==='unpublish'
}
