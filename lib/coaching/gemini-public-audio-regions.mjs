// https://aistudio.google.com/docs/available-regions and /docs/terms, reviewed 2026-11-29.
// Google-supported territories excluding the EEA (including separately coded EU
// outermost territories), Switzerland and the UK, which require a paid service.
const countries = new Set([
  'AD AE AG AI AL AM AO AQ AR AS AU AW AZ BA BB BD BF BH BI BJ BL BM BN BO BQ BR',
  'BS BT BW BZ CA CC CD CF CG CI CK CL CM CO CR CV CW CX DJ DM DO DZ EC EG EH ER',
  'ET FJ FK FM FO GA GD GE GG GH GI GL GM GN GQ GS GT GU GW GY HM HN HT ID IL IM',
  'IN IO IQ JE JM JO JP KE KG KH KI KM KN KR KW KY KZ LA LB LC LK LR LS LY MA MC',
  'MD ME MG MH MK ML MN MP MR MS MU MV MW MX MY MZ NA NC NE NF NG NI NP NR NU NZ',
  'OM PA PE PG PH PK PM PN PR PS PW PY QA RS RW SA SB SC SD SG SH SL SM SN SO SR',
  'SS ST SV SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ',
  'VA VC VE VG VI VN VU WF WS XK YE ZA ZM ZW'
].join(' ').split(' '))

export function mayRenderPublicGeminiAudio(country) {
  return countries.has(country)
}

const paidOnlyCountries = new Set((
  'AT AX BE BG CH CY CZ DE DK EE ES FI FR GB GF GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RE RO SE SI SK'
).split(' '))

export function mayUsePrivateGeminiAudio(country) {
  return countries.has(country)||paidOnlyCountries.has(country)
}
