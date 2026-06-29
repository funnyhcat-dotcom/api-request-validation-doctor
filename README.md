# api-request-validation-doctor

A zero-dependency CLI that grades API request-validation documentation so developers know exactly why a request is accepted or rejected.

```bash
npx api-request-validation-doctor docs/validation.md --min-score 85
```

## Checks

- OpenAPI / JSON Schema source of truth
- Required vs optional fields
- Field types and formats
- Constraints: min/max, regex, enum, nullable, oneOf/anyOf
- Unknown/additional field behavior
- 400/422 validation error shape
- Strict parsing vs coercion
- Defaults, null, omitted, empty values
- Nested objects and arrays
- Cross-field rules
- Valid and invalid examples
- Security/sanitization
- Compatibility and versioning
- Troubleshooting guidance

## Usage

```bash
api-request-validation-doctor README.md
api-request-validation-doctor docs/validation.md --min-score 90
api-request-validation-doctor docs/validation.md --json
```

Exit code is non-zero when the score is below the minimum, so it works in CI.

## CI

```yaml
- run: npx api-request-validation-doctor docs/validation.md --min-score 85
```

## Local development

```bash
npm install
npm run check
```

## License

MIT
