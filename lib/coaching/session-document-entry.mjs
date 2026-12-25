// Gemini Live's WebSocket permission belongs to the session document, not
// the Next.js route tree. Only canonical same-site session paths need it.
export function isCoachSessionDocumentHref(href){
 return typeof href==='string'&&/^\/(en|ru|es)\/coaching\/sessions\/?(?:[?#]|$)/.test(href)
}
