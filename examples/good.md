# Request validation

Request validation uses the OpenAPI and JSON Schema contract as the source of truth. Every request schema documents required fields, optional fields, types, formats, constraints, defaults, and validation errors.

Valid request:

```bash
curl -X POST https://api.example.com/v1/customers \
  -H "Content-Type: application/json" \
  -d '{"email":"ada@example.com","age":37,"newsletter":true,"tags":["vip"],"profile":{"timezone":"UTC"}}'
```

Schema rules:

- `email`: required string, email format, max length 320
- `age`: optional integer, minimum 0, maximum 130
- `newsletter`: optional boolean, strict type, no string coercion from `"true"`
- `tags`: optional array of strings, max 20 items
- `profile`: optional nested object, max depth 3
- `external_id`: optional UUID string
- `signup_at`: optional ISO 8601 datetime
- `status`: enum `active`, `trial`, `disabled`

Constraints include min/max, minimum/maximum, length, pattern regex, enum, nullable, oneOf/anyOf, and range checks.

Unknown fields: validation is strict. Unknown fields and additionalProperties are rejected with 422 `unexpected_field`; they are not ignored or preserved.

Defaults, null, and omitted fields: omitted optional fields may receive server defaults. `null` is accepted only for nullable fields. Empty string and empty array are distinct values and are validated separately.

Nested arrays and objects return item-level field paths such as `/tags/2` or `/profile/timezone`.

Cross-field rules: `start_date` and `end_date` are required together; `coupon_code` and `promotion_id` are mutually exclusive; at least one of `email` or `phone` is required for contact creation.

Invalid request example:

```json
{
  "email": "not-an-email",
  "age": "37",
  "unknown": true
}
```

Validation error shape:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "Request body failed validation",
    "status": 422,
    "details": [
      {"field":"email","path":"/email","message":"must be a valid email"},
      {"field":"age","path":"/age","message":"expected integer, got string"},
      {"field":"unknown","path":"/unknown","message":"unknown field"}
    ]
  }
}
```

Security: validation is server-side. The API sanitizes unsafe HTML where documented, rejects obvious injection payloads, escapes logs, and does not rely on client-side validation.

Compatibility: adding optional fields is backward compatible. Making validation stricter, rejecting previously ignored fields, or changing nullable behavior is breaking and requires a new version or deprecation period.

Troubleshooting: for 400/422 errors, inspect details paths, compare with the schema, check null vs omitted behavior, strict type parsing, and request_id before contacting support.
