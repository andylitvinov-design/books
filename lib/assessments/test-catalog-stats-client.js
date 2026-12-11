// Keep the catalogue API and XHR export; share the document lifetime with booking status.
import { startOptionalDocumentJsonGet } from '../browser/optional-document-json-get.js'
export { readOptionalGetWithXhr as readStatsWithXhr } from '../browser/optional-document-json-get.js'
export function startTestCatalogStatsRequest(onStats, options) {
  return startOptionalDocumentJsonGet('/api/test-catalog/stats', value => {
    if (Array.isArray(value?.stats)) onStats(value.stats)
  }, options)
}
