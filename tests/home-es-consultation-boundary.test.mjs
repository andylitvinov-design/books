import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Spanish root remains a server redirect without mounting consultation or commerce dependencies', () => {
  const source = read('app/es/page.tsx');
  const imports = [];
  const redirects = [];
  const sentinel = new Error('NEXT_REDIRECT');
  const modules = {
    'next/navigation': { redirect(path) { redirects.push(path); throw sentinel; } },
    '@/lib/spanish-metadata': { spanishMetadata: (...args) => args },
  };
  const compiled = ts.transpileModule(source, {
    fileName: 'app/es/page.tsx',
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  runInNewContext(compiled, {
    exports,
    require(name) {
      imports.push(name);
      assert.ok(Object.hasOwn(modules, name), 'Unexpected eager Spanish Home dependency: ' + name);
      return modules[name];
    },
  });
  assert.throws(() => exports.default(), error => error === sentinel);
  assert.deepEqual(redirects, ['/es/my-coach']);
  assert.deepEqual(imports, ['next/navigation', '@/lib/spanish-metadata']);
  assert.equal(exports.metadata[0], '/es');
  assert.ok(exports.metadata[1].includes('My Coach'));
  assert.doesNotMatch(source, /["']use client["']|HomeSpanishConsultationCta|PublicConsultationCta|ConsultationCartEntry/);
});
