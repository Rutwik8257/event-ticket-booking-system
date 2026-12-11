# REST API Contract

## Base URL

`/api`

## Authentication

Protected endpoints require a valid JWT stored in an HttpOnly cookie.

Authenticated state-changing requests require CSRF protection. Administrative endpoints additionally require the admin role.

## Authentication Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| POST | /api/auth/logout | Authenticated |
| GET | /api/auth/me | Authenticated |
| GET | /api/auth/csrf-token | Authenticated |

### Registration Request

Required fields: name, email and password.

### Login Request

Required fields: email and password.

Successful login sets the authentication cookie and returns safe user information.

## Event Endpoints

| Method | Endpoint | Access |
|---|---|---|
| GET | /api/events | Authenticated |
| GET | /api/events/search | Authenticated |
| POST | /api/events | Admin |
| PUT | /api/events/:id | Admin |
| DELETE | /api/events/:id | Admin |
| POST | /api/events/:id/add-seats | Admin |

### Create Event Request

Required fields:

- eventCode
- name
- venue
- category
- dateTime
- ticketPrice
- seatsAvailable

Total capacity is initialized from the available seat count.

### Update Event Request

Accepts permitted event fields. Seat availability and total capacity cannot be directly overwritten.

### Search Query Parameters

- name
- venue
- category
- startDate
- endDate
- minPrice
- maxPrice

Multiple filters are combined using AND conditions. Text searches are case-insensitive, and range boundaries are inclusive.

### Add Seats Request

Required field: seats, a positive integer.

Both total capacity and available seats are increased atomically.

## Booking Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/events/:id/book | Authenticated |
| GET | /api/bookings/me | Authenticated |
| POST | /api/bookings/:id/cancel | Booking owner |

### Book Tickets Request

Required field: tickets, a positive integer.

The backend determines the authenticated user, ticket price, total price and booking status.

### Cancel Booking Request

The booking identifier is provided through the URL. The backend verifies ownership, status and event start time.

## Data Conventions

- Dates use ISO 8601 format.
- Monetary values are represented as integer paise.
- Resource identifiers are MongoDB ObjectIds.
- Booking statuses are confirmed and cancelled.

## Response Conventions

Successful responses contain:

- success: true
- message: Human-readable message
- data: Response payload, when applicable

Error responses contain:

- success: false
- message: Human-readable error message
- code: Machine-readable error code

HTTP 204 responses contain no response body.

## HTTP Status Codes

| Status | Usage |
|---|---|
| 200 | Successful retrieval or update |
| 201 | Successful resource creation |
| 204 | Successful deletion |
| 400 | Invalid request data |
| 401 | Missing or invalid authentication |
| 403 | Insufficient permissions or invalid CSRF protection |
| 404 | Resource not found |
| 409 | Business rule or uniqueness conflict |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error |

## Example Error Codes

- VALIDATION_ERROR
- INVALID_CREDENTIALS
- UNAUTHORIZED
- FORBIDDEN
- INVALID_CSRF_TOKEN
- EMAIL_ALREADY_EXISTS
- EVENT_CODE_ALREADY_EXISTS
- EVENT_NOT_FOUND
- EVENT_ALREADY_STARTED
- EVENT_HAS_BOOKINGS
- INSUFFICIENT_SEATS
- BOOKING_NOT_FOUND
- BOOKING_ALREADY_CANCELLED
- INTERNAL_SERVER_ERROR

The API contract will be refined through test-driven development as implementation progresses.