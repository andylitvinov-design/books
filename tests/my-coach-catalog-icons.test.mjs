import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {catalogIcons,referenceIcons,renderIcon,renderDefs,collectionBytes,rawCases,styledCases,engineScope} from '../scripts/verify-my-coach-catalog-icons.mjs';

const names={ArrowRight:'arrow-right',Heart:'heart',Sparkles:'sparkles'};
const paths=markup=>[...markup.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map(match=>match[1]);
const attribute=(markup,name)=>markup.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];

test('local definitions contain exact lucide paths and avoid a second SVG viewport',()=>{
  const defs=renderDefs();
  assert.equal((defs.match(/<g\b/g)||[]).length,3);
  assert.doesNotMatch(defs,/<symbol\b/,'nested symbol viewport changes WebKit non-square icon pixels');
  assert.equal(attribute(defs,'width'),'0');assert.equal(attribute(defs,'height'),'0');
  assert.equal(attribute(defs,'aria-hidden'),'true');assert.equal(attribute(defs,'focusable'),'false');
  for(const [name,id] of Object.entries(names)){
    const group=defs.match(new RegExp('<g\\b[^>]*id="hh-my-coach-icon-'+id+'"[^>]*>[\\s\\S]*?<\\/g>'))?.[0];
    assert.ok(group,name+' has a single local definition');
    assert.deepEqual(paths(group),paths(renderIcon(referenceIcons,name)),name+' paths stay byte-identical');
    assert.equal(attribute(group,'viewBox'),undefined,'only the caller SVG defines the viewport');
    assert.equal(attribute(group,'stroke'),'currentColor');
    assert.equal(attribute(group,'stroke-linecap'),'round');assert.equal(attribute(group,'stroke-linejoin'),'round');
    assert.equal(attribute(group,'stroke-width'),undefined,'group must inherit the caller strokeWidth, including 1.8');
    assert.equal(attribute(group,'fill'),undefined,'group must inherit selected favorite fill');
  }
});

test('actual catalog sizes, colors, favorite fills and the 1.8px topic keep their SVG attributes',()=>{
  for(const row of [...rawCases,...styledCases]){
    const props={...row.props,className:row.props.className||'fixture-class','aria-hidden':true,style:{color:row.color||'#205746'},'data-fixture':row.id};
    const before=renderIcon(referenceIcons,row.name,props),after=renderIcon(catalogIcons,row.name,props);
    for(const field of ['width','height','viewBox','stroke-width','fill','class','aria-hidden','style','data-fixture'])
      assert.equal(attribute(after,field),attribute(before,field),row.id+' '+field);
    assert.equal((after.match(/<use\b/g)||[]).length,1);
    assert.equal(attribute(after,'href'),'#hh-my-coach-icon-'+names[row.name]);
    assert.equal(paths(after).length,0,'paths should be shared, not copied into each icon');
  }
  const source=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8');
  assert.equal((source.match(/<MyCoachCatalogIconDefs\s*\/>/g)||[]).length,1);
  assert.match(source,/<Icon size=\{17\} strokeWidth=\{1\.8\}/,'test covers actual inherited-stroke use');
});

test('nine representative coach cards shrink SSR markup including the one-time definitions',()=>{
  const bytes=collectionBytes();assert.equal(bytes.coaches,9);assert.equal(bytes.icons,36);
  assert.ok(bytes.saved>5000,JSON.stringify(bytes));
  assert.ok(bytes.after<bytes.before*.65,'count the definitions when measuring the savings');
});

test('browser scope defaults to both engines and a single-engine run must be explicit',()=>{
  assert.deepEqual(engineScope(),['chromium','webkit']);
  assert.deepEqual(engineScope(['--engine=webkit']),['webkit']);
  assert.deepEqual(engineScope(['--engine=chromium']),['chromium']);
  assert.throws(()=>engineScope(['--engine=unknown']),/Unknown browser scope/);
  assert.throws(()=>engineScope(['--engine=webkit','--skip-checks']),/Only --engine/);
});
