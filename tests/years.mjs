import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/lib/dateUtils.ts', import.meta.url), 'utf8');
const {outputText} = ts.transpileModule(source, {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}
});
for (const [instant, year] of [
  ['2026-12-31T15:59:59Z', 2026],
  ['2026-12-31T16:00:00Z', 2027],
  ['2027-12-31T16:00:00Z', 2028]
]) {
  const api = {};
  class Clock extends Date { constructor(){ super(instant); } }
  runInNewContext(outputText, {exports: api, Date: Clock});
  assert.equal(api.reportingYear(), year);
  assert.equal(api.getAvailableYearsUntilCurrent()[0], year);
  assert.deepEqual([...api.macroWindow()], Array.from({length:5}, (_,i)=>String(year-4+i)));
}
console.log('WITA year checks passed');
