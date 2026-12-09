// Path-only, archive-only identity for the two staged editorial greetings.
// The alias never selects a voice provider or accepts a user-supplied version.
export function editorialCoachArchivePath(personaId,locale){
  if(locale!=='ru'&&locale!=='en')return null
  if(personaId==='carmen')return '/api/coaching/intro/'+locale+'/carmen-v15'
  if(personaId==='cleopatra')return '/api/coaching/intro/'+locale+'/cleopatra-v16'
  return null
}
export function parseEditorialCoachArchivePath(pathname){
  const match=/^\/api\/coaching\/intro\/(ru|en)\/(carmen-v15|cleopatra-v16)\/?$/.exec(pathname)
  if(!match)return null
  const [,locale,identity]=match
  return identity==='carmen-v15'?{locale,personaId:'carmen',version:'v15'}:{locale,personaId:'cleopatra',version:'v16'}
}
