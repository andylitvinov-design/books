// Local, offline comparison. No app build, server, deployment or CI changes.
// Run: node scripts/verify-my-coach-catalog-icons.mjs [--engine=webkit|chromium]
// Optional HH_CATALOG_ICON_REPORT_DIR / HH_PLAYWRIGHT_PACKAGE / HH_CHROMIUM_EXECUTABLE_PATH.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {runInNewContext} from 'node:vm';

const require=createRequire(import.meta.url);
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const lucide=require('lucide-react'),ts=require('typescript');
const read=path=>readFileSync(join(root,path),'utf8');
const h=React.createElement;

function loadSource(path){
  const compiled=ts.transpileModule(read(path),{fileName:path,reportDiagnostics:true,compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,
  }});
  assert.deepEqual((compiled.diagnostics??[]).filter(row=>row.category===ts.DiagnosticCategory.Error),[]);
  const exports={};runInNewContext(compiled.outputText,{exports,require});return exports;
}
export const catalogIcons=loadSource('components/my-coach-catalog-icons.jsx');
export const referenceIcons=lucide;
export const renderIcon=(icons,name,props={})=>renderToStaticMarkup(h(icons[name],props));
export const renderDefs=()=>renderToStaticMarkup(h(catalogIcons.MyCoachCatalogIconDefs));
export function engineScope(args=[]){
  if(!args.length)return ['chromium','webkit'];
  assert.equal(args.length,1,'Only --engine=chromium or --engine=webkit is supported');
  const match=/^--engine=(chromium|webkit)$/.exec(args[0]);
  assert.ok(match,'Unknown browser scope; use --engine=chromium or --engine=webkit');
  return [match[1]];
}

export function collectionBytes(){
  const collection=icons=>Array.from({length:9},(_,index)=>h('article',{'data-coach-fixture':index,key:index},
    h('p',null,h(icons.Sparkles,{size:13,'aria-hidden':true}),'AI coach'),
    h('a',{href:'/en/my-coach/profile/fixture-'+index},'Coach profile',h(icons.ArrowRight,{size:14})),
    h('a',{href:'/en/my-coach/session/fixture-'+index},'Start',h(icons.ArrowRight,{size:16,'aria-hidden':true})),
    h('button',{'aria-pressed':index%2===0},h(icons.Heart,{size:21,fill:index%2===0?'currentColor':'none','aria-hidden':true})),
  ));
  const before=renderToStaticMarkup(h('section',null,collection(lucide)));
  const after=renderToStaticMarkup(h('section',null,h(catalogIcons.MyCoachCatalogIconDefs),collection(catalogIcons)));
  return {coaches:9,icons:36,definitionBytes:Buffer.byteLength(renderDefs()),before:Buffer.byteLength(before),
    after:Buffer.byteLength(after),saved:Buffer.byteLength(before)-Buffer.byteLength(after)};
}

// All current direct and dynamic Icon sizes, plus the default. Fill and parent
// colors are crossed, including the selected Favorite state and the 1.8px topic.
const sizes=[13,14,15,16,17,18,19,21,24,27];
const colors=['#164539','#ffffff','#b7536c'];
export const rawCases=Object.keys({ArrowRight:1,Heart:1,Sparkles:1}).flatMap(name=>sizes.flatMap(size=>
  colors.flatMap(color=>(name==='Heart'?['none','currentColor']:['none']).map(fill=>({
    id:[name,size,color,fill].join('-'),name,props:{size,fill,'aria-hidden':true},color,
  })))));
rawCases.push({id:'Heart-topic-stroke-1.8',name:'Heart',props:{size:17,strokeWidth:1.8,'aria-hidden':true},color:'#164539'});

const C=name=>'qaCatalog_'+name,H=name=>'qaHero_'+name;
const simple=(tag,className,attrs='')=>icon=>`<${tag} class="${className}" ${attrs}>${icon}</${tag}>`;
export const styledCases=[
  ...[false,true].flatMap(active=>[
    {id:'favorite-card-'+active,name:'Heart',props:{size:21,fill:active?'currentColor':'none'},wrap:simple('button',C('heart'),`aria-pressed="${active}"`)},
    {id:'favorite-filter-'+active,name:'Heart',props:{size:18,fill:active?'currentColor':'none'},wrap:icon=>`<div class="${C('quickActions')}"><button class="${C(active?'pillActive':'pill')}" aria-pressed="${active}">${icon}<span>Favorites</span></button></div>`},
    {id:'relationship-topic-'+active,name:'Heart',props:{size:17,strokeWidth:1.8},wrap:simple('button',C(active?'compactTopicActive':'compactTopic'),`aria-pressed="${active}"`)},
    ...['Heart','Sparkles'].map(name=>({id:'landing-kind-'+name+'-'+active,name,props:{size:16},wrap:icon=>`<button class="${H('landingKindButton')}" aria-pressed="${active}"><span>${icon}Coach</span></button>`})),
    {id:'coach-kind-'+active,name:'Sparkles',props:{size:19},wrap:simple('button',C(active?'coachKindActive':'coachKind'))},
  ]),
  {id:'hero-heart',name:'Heart',props:{size:19},wrap:simple('a',H('talkButton'))},
  {id:'hero-arrow',name:'ArrowRight',props:{size:17},wrap:simple('a',H('talkButton'))},
  {id:'compact-course',name:'ArrowRight',props:{size:15},wrap:icon=>`<a class="${H('compactCourseCard')}"><span>Course</span>${icon}</a>`},
  {id:'all-coaches',name:'ArrowRight',props:{size:18},wrap:icon=>`<div class="${H('coachRailHeading')}"><a>All coaches${icon}</a></div>`},
  {id:'benefit',name:'Sparkles',props:{size:27},wrap:icon=>`<div class="${H('benefitTiles')}"><a>${icon}<strong>Coaches</strong></a></div>`},
  {id:'sort',name:'Sparkles',props:{size:18},wrap:simple('label',C('sortControl'))},
  {id:'card-meta',name:'Sparkles',props:{size:13},wrap:simple('p',C('cardMeta'))},
  {id:'card-profile',name:'ArrowRight',props:{size:14},wrap:icon=>`<a style="display:inline-flex;align-items:center;min-height:44px;font-weight:700;text-decoration:underline;color:inherit">Coach profile${icon}</a>`},
  {id:'card-start',name:'ArrowRight',props:{size:16},wrap:simple('a',C('cardButton'))},
  {id:'expanded-start',name:'ArrowRight',props:{size:19},wrap:simple('a',C('startButton'))},
  {id:'diagnostic',name:'ArrowRight',props:{size:17,className:C('diagnosticArrow')},wrap:icon=>`<a class="${C('diagnosticCard')}"><strong>Diagnostics</strong>${icon}</a>`},
  {id:'human-session',name:'ArrowRight',props:{size:16},wrap:simple('a',C('humanSessionLink'))},
  {id:'human-more',name:'ArrowRight',props:{size:16},wrap:simple('a',C('humanMore'))},
];

function moduleCss(file,prefix){
  const postcss=require('postcss'),parser=require('postcss-selector-parser');
  const sheet=postcss.parse(read(file));
  sheet.walkRules(rule=>{rule.selector=parser(selectors=>{
    selectors.walkClasses(node=>{
      let parent=node.parent,global=false;
      while(parent){if(parent.type==='pseudo'&&parent.value===':global')global=true;parent=parent.parent;}
      if(!global)node.value=prefix+node.value;
    });
    selectors.walkPseudos(node=>{if(node.value===':global')node.replaceWith(...node.nodes[0].nodes);});
  }).processSync(rule.selector);});
  return sheet.toString();
}

async function actualStyles(){
  const globals=[...read('app/layout.tsx').matchAll(/import ["']\.\/([^"']+\.css)["']/g)].map(match=>'app/'+match[1]);
  const config=loadSource('tailwind.config.ts').default;
  // Preserve real theme/preflight/@apply rules, without scanning the application
  // or starting a second app build for this isolated SVG comparison.
  const css=await require('postcss')([require('tailwindcss')({...config,content:[{raw:'<body class="font-sans">',extension:'html'}]}),require('autoprefixer')])
    .process(globals.map(read).join('\n'),{from:undefined});
  return css.css+'\n'+moduleCss('components/my-coach-catalog.module.css','qaCatalog_')+'\n'+
    moduleCss('components/my-coach-mira-landing.module.css','qaHero_');
}

function documentHtml(icons,css){
  const raw=rawCases.map(row=>`<div class="qa-raw-case" data-qa-case="${row.id}" style="color:${row.color}">${renderIcon(icons,row.name,row.props)}</div>`).join('');
  const styled=styledCases.map(row=>{
    const markup=row.wrap(renderIcon(icons,row.name,{'aria-hidden':true,...row.props}));
    const hero=/^(landing-kind|hero-|compact-course|all-coaches|benefit)/.test(row.id);
    return `<div class="qa-styled-case" data-qa-case="${row.id}">${hero?`<section class="${H('landing')}">${markup}</section>`:markup}</div>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style>
    <style>body{margin:0}.qa-sheet{padding:8px}.qa-raw{display:grid;grid-template-columns:repeat(auto-fit,48px);gap:4px}.qa-raw-case{width:48px;height:48px;display:flex;align-items:center;justify-content:center;background:#f2e8db}.qa-styled{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}.qa-styled-case{position:relative;min-height:160px;overflow:hidden}</style></head>
    <body class="font-sans"><main class="qa-sheet ${C('root')} ${H('catalogRoot')}" data-my-coach-catalog>
    ${icons===catalogIcons?renderDefs():''}<section class="qa-raw">${raw}</section><section class="qa-styled">${styled}</section></main></body></html>`;
}

async function pixels(before,after){
  const sharp=require('sharp');
  const [a,b]=await Promise.all([before,after].map(buffer=>sharp(buffer).ensureAlpha().raw().toBuffer({resolveWithObject:true})));
  assert.deepEqual(a.info,b.info,'SVG replacement cannot change screenshot dimensions');
  let changedPixels=0,maxChannelDifference=0;
  for(let i=0;i<a.data.length;i+=4){let changed=false;for(let c=0;c<4;c++){
    const delta=Math.abs(a.data[i+c]-b.data[i+c]);if(delta)changed=true;maxChannelDifference=Math.max(maxChannelDifference,delta);
  }if(changed)changedPixels++;}
  return {imageWidth:a.info.width,imageHeight:a.info.height,changedPixels,maxChannelDifference};
}

async function main(){
  const requestedEngines=engineScope(process.argv.slice(2));
  const output=process.env.HH_CATALOG_ICON_REPORT_DIR||join(tmpdir(),'hh-my-coach-catalog-icons'+(requestedEngines.length===1?'-'+requestedEngines[0]:''));
  mkdirSync(output,{recursive:true});
  const css=await actualStyles(),beforeHtml=documentHtml(lucide,css),afterHtml=documentHtml(catalogIcons,css);
  writeFileSync(join(output,'lucide.html'),beforeHtml);writeFileSync(join(output,'symbols.html'),afterHtml);
  const report={reference:'lucide-react '+require('lucide-react/package.json').version,requestedEngines,fullBrowserMatrix:requestedEngines.length===2,
    comparison:'Replace actual SSR icon markup in the same DOM and CSS cascade; exact reference-repeat control; no pixel tolerance',collection:collectionBytes(),
    rawCases:rawCases.length,styledCases:styledCases.length,engines:[]};
  const playwright=require(process.env.HH_PLAYWRIGHT_PACKAGE||'playwright');
  const scenarios=[{width:320,scale:1},{width:355,scale:1},{width:390,scale:3},{width:540,scale:1},{width:768,scale:2},{width:1280,scale:1}];
  for(const name of requestedEngines){
    let browser;
    try{
      browser=await playwright[name].launch({headless:true,...(name==='chromium'&&process.env.HH_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.HH_CHROMIUM_EXECUTABLE_PATH}:{})});
      const engine={name,version:browser.version(),status:'passed',scenarios:[]};report.engines.push(engine);
      for(const scenario of scenarios){
        const context=await browser.newContext({viewport:{width:scenario.width,height:844},deviceScaleFactor:scenario.scale,reducedMotion:'reduce'});
        await context.route('**/*',route=>route.abort());
        const page=await context.newPage();
        const settle=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));});
        const screenshot=()=>page.screenshot({fullPage:true,animations:'disabled'});
        await page.setContent(beforeHtml,{waitUntil:'load'});await settle();
        // Keep the original real CSS/parent DOM for both versions. Reloading
        // the whole document gives WebKit different gradient rounding even
        // for lucide-to-lucide. Replace only the actual SSR SVG markup, which
        // still exposes any inherited-style, layout or path difference.
        await screenshot();
        const before=await screenshot(),repeat=await screenshot();
        const replacements=[...rawCases,...styledCases].map(row=>({id:row.id,markup:renderIcon(catalogIcons,row.name,{'aria-hidden':true,...row.props})}));
        const replaced=await page.evaluate(({defs,rows})=>{
          document.querySelector('.qa-sheet').insertAdjacentHTML('afterbegin',defs);
          const byId=new Map([...document.querySelectorAll('[data-qa-case]')].map(node=>[node.dataset.qaCase,node]));
          for(const row of rows){const svg=byId.get(row.id)?.querySelector('svg');if(!svg)throw new Error('Missing icon '+row.id);svg.outerHTML=row.markup;}
          return rows.length;
        },{defs:renderDefs(),rows:replacements});
        assert.equal(replaced,rawCases.length+styledCases.length);
        await settle();await screenshot();
        const after=await screenshot();
        const difference=await pixels(before,after),control=await pixels(before,repeat);
        engine.scenarios.push({...scenario,...difference,referenceRepeatChangedPixels:control.changedPixels});
        if(difference.changedPixels||control.changedPixels){engine.status='failed';
          writeFileSync(join(output,`${name}-${scenario.width}-${scenario.scale}-lucide.png`),before);
          writeFileSync(join(output,`${name}-${scenario.width}-${scenario.scale}-lucide-repeat.png`),repeat);
          writeFileSync(join(output,`${name}-${scenario.width}-${scenario.scale}-symbols.png`),after);
        }
        await context.close();
      }
    }catch(error){report.engines.push({name,status:'blocked',reason:String(error.message).replace(/\u001b\[[0-9;]*m/g,'').slice(0,3000)});}
    finally{if(browser)await browser.close();}
  }
  report.passed=report.engines.length===requestedEngines.length&&report.engines.every(engine=>engine.status==='passed');
  writeFileSync(join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));console.log('Artifacts: '+output);
  if(!report.passed)process.exitCode=1;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
