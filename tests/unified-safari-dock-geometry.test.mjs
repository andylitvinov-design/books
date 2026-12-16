import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mobileVisualBottomGap,visualDockBottomOffset,visualKeyboardOpen} from '../lib/mobile-visual-bottom.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('the seven-button dock stays fixed and corrects only measured Safari gaps',()=>{
 const dock=read('components/unified-mobile-dock.tsx');
 const css=read('components/unified-mobile-dock.module.css');
 const global=read('app/unified-mobile-dock.css');
 assert.match(css,/position:fixed;z-index:58;bottom:0;/);
 assert.match(css,/safe-area-inset-bottom/);
 const dockRule=css.match(/\.dock\{([^}]+)\}/)?.[1];
 assert.ok(dockRule,'Shared fixed dock rule exists');
 assert.match(dockRule,/left:0;right:0;margin-inline:auto;/);
 assert.doesNotMatch(dockRule,/transform:/,'The fixed dock has no transformed containing layer');
 assert.match(dock,/visualKeyboardOpen\(/);
 assert.match(dock,/viewport\?\.addEventListener\("resize"/);
 assert.doesNotMatch(dock,/visualDockBottomCorrection\(|mobileVisualBottomGap\(/);
 assert.doesNotMatch(dock,/--hh-unified-viewport-inset/);
 assert.doesNotMatch(css,/--hh-unified-viewport-inset|100vh\s*-\s*100dvh/);
 assert.doesNotMatch(global,/--hh-unified-viewport-inset/);
 assert.match(dock,/visualDockBottomOffset\(\{/);
 assert.match(dock,/Math\.abs\(nextOffset - currentOffset\) > 1/);
 assert.match(dock,/window\.addEventListener\("scroll", update, \{ passive: true \}\)/);
 assert.equal(visualDockBottomOffset({dockBottom:680,visualBottom:680}),0);
 assert.equal(visualDockBottomOffset({dockBottom:740,visualBottom:680}),60);
 assert.equal(visualDockBottomOffset({dockBottom:680,visualBottom:680,currentOffset:60}),60);
 assert.equal(visualDockBottomOffset({dockBottom:620,visualBottom:680}),-60);
 assert.match(dock,/data-keyboard-open=\{keyboardOpen \|\| undefined\}/);
});

test('keyboard visibility is detected from real focused viewport loss, not browser chrome',()=>{
 assert.equal(visualKeyboardOpen({editing:false,layoutHeight:844,visualHeight:420,lastUnfocusedVisualHeight:844}),false);
 assert.equal(visualKeyboardOpen({editing:true,layoutHeight:844,visualHeight:420,lastUnfocusedVisualHeight:844}),true);
 assert.equal(visualKeyboardOpen({editing:true,layoutHeight:844,visualHeight:780,lastUnfocusedVisualHeight:844}),false);
 // The old pure helper remains available to other clients but must not drive the dock.
 assert.equal(mobileVisualBottomGap({layoutHeight:844,visualHeight:720}),124);
 assert.equal(mobileVisualBottomGap({layoutHeight:844,visualHeight:844}),0);
});
