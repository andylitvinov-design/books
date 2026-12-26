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

// Anonymous browser entry only; Next still owns RSC, actions, cookies and any
// account-aware request. The route target is the same as the ordinary server page.
export function fastAnonymousHomeEntry({pathname,method,headers,searchParams}) {
  if(pathname!=='/'||!['GET','HEAD'].includes(method)||!headers||!searchParams)return null;
  if(!/\btext\/html\b/i.test(headers.get('accept')||'')||searchParams.has('_rsc'))return null;
  for(const name of ['cookie','authorization','rsc','next-router-state-tree','next-router-prefetch',
    'next-router-segment-prefetch','next-url','x-nextjs-data','next-action','range','x-hh-snapshot-source','x-hh-snapshot-rewrite']){
    if(headers.has(name))return null;
  }
  const grouped=Object.create(null);
  for(const [key,value] of searchParams)(grouped[key]??=[]).push(value);
  return resolveHomeEntry(grouped).redirectTo;
}
