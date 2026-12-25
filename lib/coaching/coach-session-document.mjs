// Only the known same-origin route is a voice document. Do not broaden CSP.
export const isCoachSessionDocumentHref=href=>typeof href==='string'&&/^\/(?:en|ru|es)\/coaching\/sessions\/?(?:[?#]|$)/u.test(href)
