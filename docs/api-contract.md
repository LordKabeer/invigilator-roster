# API Contract: Invigilator Roster and Venue Allocation

Base URL: `/api`. All requests and responses use JSON.
Protected routes need the header `Authorization: Bearer <token>`.

## Roles
- **admin**: Exam Officer
- **invigilator**: Staff member

## Status codes
| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 400 | Invalid input |
| 401 | Not signed in |
| 403 | Wrong role |
| 404 | Not found |
| 409 | Conflict (clash, capacity, duplicate) |

## Endpoints

| Method | Path | Role | Body | Success response |
|--------|------|------|------|------------------|
| GET | /api/health | public | none | `{ ok: true }` |
| POST | /api/auth/login | public | `{ email, password }` | `{ token, role, name }` |
| GET | /api/venues | any | none | array of venues |
| POST | /api/venues | admin | `{ name, capacity, location }` | created venue |
| GET | /api/exams | any | none | array of exams with venue name |
| POST | /api/exams | admin | `{ course_code, exam_date, start_time, end_time, student_count, venue_id }` | created exam |
| POST | /api/exams/:id/auto-assign | admin | none | `{ assigned: [user ids] }` |
| GET | /api/assignments/mine | invigilator | none | array of my duties |
| PATCH | /api/assignments/:id | invigilator | `{ status: "confirmed" or "declined" }` | updated assignment |
| POST | /api/availability | invigilator | `{ unavailable_date, reason }` | created record |
| GET | /api/reports/workload | admin | none | `[{ full_name, duties }]` |
| POST | /api/exams/import | admin | CSV file upload | `{ imported, errors }` |

## Business rules (enforced on the server)
1. Venue capacity must be at least the exam's student count.
2. A venue cannot host two overlapping exams on the same date.
3. An invigilator cannot have two overlapping duties.
4. An invigilator cannot be assigned on a date they marked unavailable.
5. Invigilators needed = ceil(student_count / 40).
6. Auto-assign picks the invigilators with the fewest duties first.

## Error format
Every error returns `{ "error": "message" }` with the matching status code.