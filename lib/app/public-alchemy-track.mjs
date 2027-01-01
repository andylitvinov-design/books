import { ALCHEMY_TABS, DEFAULT_ALCHEMY_TRACK } from './resources-menu.mjs';

const publicAlchemyTracks = new Set(ALCHEMY_TABS.map(({id})=>id));
const publicAlchemyLocales = new Set(['en','ru','es']);

export function resolvePublicAlchemyTrack(value) {
  return typeof value === 'string' && publicAlchemyTracks.has(value) ? value : DEFAULT_ALCHEMY_TRACK;
}

export function publicAlchemyTrackHref(locale, value) {
  const lang = publicAlchemyLocales.has(locale) ? locale : 'en';
  const track = resolvePublicAlchemyTrack(value);
  return '/' + lang + '/services' + (track === DEFAULT_ALCHEMY_TRACK ? '' : '?track=' + encodeURIComponent(track));
}
