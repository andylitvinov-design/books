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
