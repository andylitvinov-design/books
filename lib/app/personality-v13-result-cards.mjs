// Display-only projection; caller supplies already verified account history.
export function lessonCardResult(results, owner, locale) {
  const rows = (Array.isArray(results) ? results : []).filter(r => owner && r?.accountId === owner && r.id && ['en','ru','es'].includes(r.instrumentLocale))
  return rows.slice().sort((a,b) => Number(b.instrumentLocale === locale) - Number(a.instrumentLocale === locale) || (Date.parse(b.measurementAt)||0) - (Date.parse(a.measurementAt)||0) || String(a.id).localeCompare(String(b.id)))[0] || null
}
export function lessonCardDimensions(result) {
  return (Array.isArray(result?.dimensions) ? result.dimensions : []).filter(d => d?.key && [d.value,d.min,d.max].every(Number.isFinite) && d.max>d.min && d.value>=d.min && d.value<=d.max)
}
