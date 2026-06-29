const CHECKS = [
  { id: 'schema-source', points: 9, message: 'Documents validation schema/source of truth.', test: t => /(schema|OpenAPI|JSON Schema|request schema|source of truth|contract)/i.test(t) },
  { id: 'required-fields', points: 8, message: 'Documents required fields.', test: t => /(required|required field|mandatory|missing field|must include)/i.test(t) },
  { id: 'types-formats', points: 9, message: 'Documents types and formats.', test: t => /(string|number|integer|boolean|array|object|enum|format|ISO 8601|email|uuid)/i.test(t) },
  { id: 'constraints', points: 8, message: 'Documents constraints.', test: t => /(min|max|minimum|maximum|length|pattern|regex|range|oneOf|anyOf|nullable)/i.test(t) },
  { id: 'unknown-fields', points: 7, message: 'Explains unknown/additional fields.', test: t => /(unknown field|additionalProperties|extra field|strict|ignored|rejected|unexpected field)/i.test(t) },
  { id: 'validation-errors', points: 10, message: 'Defines validation error shape.', test: t => /(validation|invalid_request|422|400|error)/i.test(t) && /(field|path|parameter|details|message|code)/i.test(t) && /```json/i.test(t) },
  { id: 'coercion', points: 6, message: 'Explains coercion/parsing behavior.', test: t => /(coerc|parse|casting|strict type|string "true"|numeric string|trim)/i.test(t) },
  { id: 'defaults-null', points: 7, message: 'Explains defaults/null/omitted fields.', test: t => /(default|null|nullable|omitted|missing|empty string|empty array)/i.test(t) },
  { id: 'nested-arrays', points: 6, message: 'Covers nested objects and arrays.', test: t => /(nested|array|items|object|depth|list|children)/i.test(t) },
  { id: 'cross-field', points: 6, message: 'Documents cross-field rules.', test: t => /(mutually exclusive|required together|at least one|cross-field|depends on|conditional|if.*then)/i.test(t) },
  { id: 'examples', points: 10, message: 'Includes concrete valid/invalid examples.', test: t => /(curl|```bash|```json|POST\s+\/|PATCH\s+\/)/i.test(t) && /(valid|invalid|request|validation|422)/i.test(t) },
  { id: 'security', points: 5, message: 'Mentions security/sanitization.', test: t => /(sanitize|injection|XSS|SQL|security|escape|unsafe|strip|HTML)/i.test(t) },
  { id: 'compatibility', points: 5, message: 'Mentions compatibility/versioning.', test: t => /(backward compatible|breaking|version|deprecat|new field|schema evolution)/i.test(t) },
  { id: 'troubleshooting', points: 4, message: 'Has troubleshooting guidance.', test: t => /(troubleshooting|debug|common errors|diagnose|support)/i.test(t) }
];

export function parseArgs(argv) {
  const options = { file: '', minScore: 80, json: false, help: false, expectFail: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--expect-fail') options.expectFail = true;
    else if (arg === '--min-score') {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('--min-score must be 0-100');
      options.minScore = n;
    } else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

export function auditRequestValidationDocs(documentText, options = {}) {
  const text = String(documentText || '');
  const checks = CHECKS.map(c => ({ id: c.id, points: c.points, passed: c.test(text), message: c.message }));
  const earned = checks.filter(c => c.passed).reduce((s, c) => s + c.points, 0);
  const possible = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / possible) * 100);
  const minScore = options.minScore ?? 80;
  const warnings = buildWarnings(text);
  return { score, minScore, passed: score >= minScore, earned, possible, checks, warnings, recommendations: checks.filter(c => !c.passed).map(c => recommendationFor(c.id)) };
}
export const auditQueryParamDocs = auditRequestValidationDocs;

function buildWarnings(text) {
  const warnings = [];
  if (/(validation|schema)/i.test(text) && !/(field|path|details|code)/i.test(text)) warnings.push('Validation docs should show field/path/details error output.');
  if (/(unknown|extra|additional)/i.test(text) && !/(strict|ignored|rejected|additionalProperties)/i.test(text)) warnings.push('Unknown field docs should define strict vs ignored behavior.');
  if (/(null|omitted|default)/i.test(text) && !/(nullable|missing|empty)/i.test(text)) warnings.push('Null/default docs should distinguish omitted, null, and empty values.');
  if (/(string|number|boolean)/i.test(text) && !/(coerc|strict|parse|casting)/i.test(text)) warnings.push('Type docs should explain strict parsing vs coercion.');
  return warnings;
}

function recommendationFor(id) {
  return {
    'schema-source': 'Identify OpenAPI/JSON Schema/request schema as the validation source of truth.',
    'required-fields': 'List required and optional fields and missing-field behavior.',
    'types-formats': 'Document field types and formats: string, integer, boolean, enum, email, UUID, ISO 8601.',
    constraints: 'Document min/max, length, regex, enum, nullable, oneOf/anyOf, and range constraints.',
    'unknown-fields': 'Explain whether unknown/additional fields are rejected, ignored, or preserved.',
    'validation-errors': 'Show standard 400/422 validation error JSON with code, field/path, details, and message.',
    coercion: 'Explain strict type parsing, coercion, numeric strings, booleans, trimming, and casting behavior.',
    'defaults-null': 'Explain defaults, omitted fields, null, nullable, empty string, and empty array semantics.',
    'nested-arrays': 'Document nested object and array validation, item errors, and depth limits.',
    'cross-field': 'Describe conditional/cross-field rules such as mutually exclusive or required together.',
    examples: 'Add curl/JSON examples for valid requests, invalid requests, missing fields, type errors, and cross-field errors.',
    security: 'Mention sanitization, injection safety, HTML/script handling, escaping, and server-side validation.',
    compatibility: 'Explain additive fields, stricter validation as breaking, schema evolution, and versioning.',
    troubleshooting: 'Add troubleshooting for 400/422 errors, field paths, null handling, and schema mismatches.'
  }[id] || `Improve ${id}.`;
}

export function formatReport(report) {
  const lines = [`${report.passed ? '✅' : '❌'} api-request-validation-doctor score: ${report.score}/100 (minimum ${report.minScore})`, ''];
  for (const c of report.checks) lines.push(`${c.passed ? '✅' : '❌'} ${c.id} (+${c.points}) — ${c.message}`);
  if (report.warnings.length) lines.push('', 'Warnings:', ...report.warnings.map(w => `- ${w}`));
  if (report.recommendations.length) lines.push('', 'Recommendations:', ...report.recommendations.map(r => `- ${r}`));
  return lines.join('\n');
}
