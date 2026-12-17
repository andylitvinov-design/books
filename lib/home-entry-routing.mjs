export function resolveHomeEntry(params={}) {
  const query=new URLSearchParams();
  for(const [key,raw] of Object.entries(params)){
    for(const value of Array.isArray(raw)?raw:[raw]){
      if(typeof value==='string')query.append(key,value);
    }
  }
  const lang=query.get('lang');
  const welcome=query.get('welcome');
  if(query.size===0||query.size===1&&(welcome==='ru'||welcome==='es'||welcome==='en'))
    return {locale:welcome==='ru'||welcome==='es'?welcome:'en',redirectTo:null};
  const locale=lang==='ru'||lang==='es'?lang:'en';
  // Preserve existing parameterized invitations and campaign URLs, without
  // exposing any supplied parameter to an HTML body or an external redirect.
  return {locale,redirectTo:'/'+locale+'/my-coach?'+query.toString()};
}
