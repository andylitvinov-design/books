import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const element=(type,props)=>({type,props});
const jsxRuntime={jsx:element,jsxs:element,Fragment:'Fragment'};
const mounts=[
 ['document-pathname','DocumentPathProvider'],['pwa-registration','PwaRegistration'],
 ['native-link-handler','NativeLinkHandler'],['native-external-links','NativeExternalLinks'],
 ['csp-navigation-boundary','CspNavigationBoundary'],['ga4-analytics','Ga4Analytics'],
 ['sitewide-review-ribbon','SitewideAntistressBanner'],['home-personal-space','HomePersonalSpaceProvider'],
 ['sitewide-lead-capture-deferred','SitewideLeadCaptureDeferred'],['analytics-consent','AnalyticsConsent'],
 ['public-page-traffic','PublicPageTraffic'],['mobile-bottom-navigation','MobileBottomNavigation'],
 ['unified-mobile-dock','UnifiedMobileDock'],['sitewide-ihelp','SitewideIHelp'],
];

function load(path,dependencies){
 const compiled=ts.transpileModule(read(path),{fileName:path,reportDiagnostics:true,
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}});
 assert.deepEqual((compiled.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error),[]);
 const exports={};
 runInNewContext(compiled.outputText,{exports,require:name=>{
  assert.ok(Object.hasOwn(dependencies,name),'Unexpected shell dependency: '+name);
  return dependencies[name];
 }});
 return exports;
}

function flattened(nodes){
 return Array.from(Array.isArray(nodes)?nodes:[nodes]).flatMap(node=>
  !node?[]:node.type==='Fragment'?flattened(node.props.children):[node]);
}

test('shared shell preserves mount order, server page slot, locale and request-specific nonce',()=>{
 const dependencies=Object.fromEntries(mounts.map(([file,name])=>['@/components/'+file,{[name]:name}]));
 const {SiteShell}=load('components/site-shell.tsx',{'react/jsx-runtime':jsxRuntime,...dependencies});
 for(const locale of ['en','ru','es'])for(const privateAnalysis of [false,true]){
  const children={type:'server-page',props:{locale}};
  const tree=SiteShell({initialPathname:'/'+locale+'/my-coach',locale,nonce:'request-nonce',privateAnalysis,children});
  assert.equal(tree.type,'DocumentPathProvider');
  assert.equal(tree.props.pathname,'/'+locale+'/my-coach');
  const nodes=flattened(tree.props.children);
  const optional=['Ga4Analytics','SitewideLeadCaptureDeferred','AnalyticsConsent','PublicPageTraffic'];
  assert.deepEqual(nodes.map(node=>node.type),mounts.slice(1).map(([,name])=>name).filter(name=>!privateAnalysis||!optional.includes(name)));
  assert.equal(nodes.find(node=>node.type==='HomePersonalSpaceProvider').props.children,children);
  assert.equal(nodes.find(node=>node.type==='HomePersonalSpaceProvider').props.locale,locale);
  for(const name of ['SitewideAntistressBanner','MobileBottomNavigation','UnifiedMobileDock'])
   assert.equal(nodes.find(node=>node.type===name).props.initialLocale,locale);
  if(!privateAnalysis)assert.equal(nodes.find(node=>node.type==='Ga4Analytics').props.nonce,'request-nonce');
 }
});

test('server layout keeps CSP headers and standalone bypass outside the client boundary',async()=>{
 const source=read('app/layout.tsx');
 assert.doesNotMatch(source,/^["']use client["']/);
 const cssImports=[...source.matchAll(/import ["']([^"']+\.css)["']/g)].map(match=>match[1]);
 for(const locale of ['en','ru','es'])for(const standalone of [false,true])for(const privateAnalysis of [false,true]){
  const request={'x-hh-document-pathname':'/'+locale+'/my-coach','x-public-page-locale':locale,
   'x-nonce':'one-request-only','x-csp-class':'public-video','x-hh-express-analysis':privateAnalysis?'1':'0',
   'x-standalone-commander':standalone?'1':'0'};
  const {default:RootLayout}=load('app/layout.tsx',{
   'react/jsx-runtime':jsxRuntime,
   'next/headers':{headers:async()=>({get:key=>request[key]??null})},
   '@/data/site-metadata':{metadataBaseFor:()=>new URL('https://holistichouse.vercel.app/')},
   '@/components/site-shell':{SiteShell:'SiteShell'},
   '@/lib/csp-prehydration':{CSP_PREHYDRATION_SCRIPT:'history-guard'},
   ...Object.fromEntries(cssImports.map(path=>[path,{}])),
  });
  const children={type:'protected-server-page'};
  const tree=await RootLayout({children});
  assert.equal(tree.props.lang,locale);
  const [head,body]=tree.props.children;
  assert.equal(body.props['data-csp-class'],'public-video');
  const history=flattened(head.props.children).find(node=>node.props.dangerouslySetInnerHTML?.__html==='history-guard');
  assert.equal(history.props.nonce,'one-request-only');
  if(standalone)assert.equal(body.props.children,children);
  else{
   const shell=body.props.children;
   assert.equal(shell.type,'SiteShell');
   assert.deepEqual(Object.keys(shell.props).sort(),['children','initialPathname','locale','nonce','privateAnalysis']);
   assert.equal(shell.props.children,children);
   assert.equal(shell.props.initialPathname,request['x-hh-document-pathname']);
   assert.equal(shell.props.locale,locale);
   assert.equal(shell.props.nonce,'one-request-only');
   assert.equal(shell.props.privateAnalysis,privateAnalysis);
  }
 }
});
