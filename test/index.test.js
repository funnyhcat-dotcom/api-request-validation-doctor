import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditRequestValidationDocs, formatReport, parseArgs } from '../src/index.js';

const good = readFileSync(new URL('../examples/good.md', import.meta.url), 'utf8');
const bad = readFileSync(new URL('../examples/bad.md', import.meta.url), 'utf8');

test('good request validation docs score highly', () => {
  const report = auditRequestValidationDocs(good, { minScore: 90 });
  assert.equal(report.passed, true);
  assert.equal(report.score, 100);
});

test('bad docs fail with recommendations', () => {
  const report = auditRequestValidationDocs(bad, { minScore: 80 });
  assert.equal(report.passed, false);
  assert.ok(report.score < 30);
  assert.ok(report.recommendations.some(r => r.includes('OpenAPI')));
});

test('warnings catch validation rough edges', () => {
  const report = auditRequestValidationDocs('validation schema unknown extra field null default string number boolean.', { minScore: 1 });
  assert.ok(report.warnings.length >= 2);
});

test('formats readable report', () => {
  assert.match(formatReport(auditRequestValidationDocs(bad)), /api-request-validation-doctor score/);
});

test('parses args', () => {
  assert.deepEqual(parseArgs(['docs.md', '--min-score', '90', '--json']), { file: 'docs.md', minScore: 90, json: true, help: false, expectFail: false });
});
