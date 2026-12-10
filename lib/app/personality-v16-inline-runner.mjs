// Client presentation check. The authenticated canonical API and persisted server link remain authoritative.
export function v16InlineRunMatches(value,expected,owner){
 const pin=expected?.edition
 return Boolean(owner&&pin&&expected?.navigation?.activePlacementId===expected.placementId&&expected.navigation.steps?.some(step=>step.kind==='test'&&step.placementId===expected.placementId)&&value?.accountId===owner&&value.id===expected.runId&&value.definitionId===pin.definitionId&&value.definitionKey===expected.definitionKey&&value.instrumentLocale==='ru'&&pin.locale==='ru'&&value.definitionVersion===pin.definitionVersion&&value.translationVersion===pin.translationVersion&&value.scoringVersion===pin.scoringVersion&&value.contentHash===pin.contentHash)
}
