# API Contract — LinkDrop

A quick bookmark saver. Save links, tag them, search them.

Base URL: `http://localhost:3001/api`

## GET /links
Returns all links, newest first. Supports `?q=searchterm` to filter by title or URL.
```json
[
  { "id": 1, "url": "https://...", "title": "string", "tags": "comma,separated", "created_at": "ISO8601" }
]
```
Empty: returns `[]`

## POST /links
Save a link.
Request: `{ "url": "https://...", "title": "string", "tags": "comma,separated" }`
- `url` is required
- `title` is optional (default: empty string)
- `tags` is optional (default: empty string)
Response (201): the created link object
Error (400): `{ "error": "url is required" }`

## DELETE /links/:id
Response (204): no body
Not found (404): `{ "error": "not found" }`

## GET /tags
Returns all unique tags with counts.
```json
[
  { "tag": "dev", "count": 5 },
  { "tag": "design", "count": 3 }
]
```
