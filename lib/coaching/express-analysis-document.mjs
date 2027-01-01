// A single express=1 selects the private intake document. Keep this decision
// identical at the edge and on client navigation, including sign-in returns.
export function isExpressAnalysisDocument(pathname, searchParams) {
  return /^\/(en|ru|es)\/coaching\/intake\/?$/.test(pathname)
    && searchParams.getAll('express').length === 1 && searchParams.get('express') === '1'
}
