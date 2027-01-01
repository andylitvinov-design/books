import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('../app/[locale]/wu-xing/page.tsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../app/[locale]/wu-xing/wu-xing-manual.module.css', import.meta.url), 'utf8');
test('Wu Xing uses the shared responsive header outside the constrained article', () => {
  assert.match(css, /\.page\s*\{[^}]*width:\s*min\(800px,\s*calc\(100%\s*-\s*40px\)\)/);
  assert.equal((page.match(/<PublicSiteHeader\s+locale=\{locale\}\s*\/>/g) || []).length, 1);
  assert.match(page, /<>\s*<PublicSiteHeader locale=\{locale\} \/>\s*<main className=\{styles\.page\} lang=\{locale\}>/);
  const article = page.split('<main className={styles.page} lang={locale}>')[1].split('</main>')[0];
  assert.doesNotMatch(article, /<PublicSiteHeader/);
});
test('article language, hero imagery, navigation and authored stage data remain present', () => {
  for (const k of ['ru', 'en', 'es']) assert.match(page, new RegExp('\\b'+k+':\\s*\\{'));
  assert.match(page, /<Image src="\/academy\/reiki-yggdrasil\/source\/eastern-tradition\.png"/);
  assert.match(page, /stages\.slice\(0, 7\)/);
  assert.match(page, /stages\.slice\(7, 14\)/);
  assert.match(page, /stages\.slice\(14\)/);
  assert.match(page, /id="next-step"/);
});
