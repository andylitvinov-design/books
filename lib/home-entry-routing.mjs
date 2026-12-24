export function resolveHomeEntry(params={}) {
  const query=new URLSearchParams();
  for(const [key,raw] of Object.entries(params)){
    for(const value of Array.isArray(raw)?raw:[raw]){
      if(typeof value==='string')query.append(key,value);
    }
  }
  const supported=new Set(['en','ru','es']);
  const lang=query.get('lang'),welcome=query.get('welcome');
  const locale=supported.has(lang)?lang:supported.has(welcome)?welcome:'en';
  const suffix=query.toString();
  return {locale,redirectTo:'/'+locale+'/my-coach'+(suffix?'?'+suffix:'')};
}
