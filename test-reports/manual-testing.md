# Manual Testing Results

End-to-end verification performed against a live backend connected to MongoDB Atlas with the frontend running at http://localhost:5173.

## Test Environment

- Backend: Node.js 26, Express 5, MongoDB Atlas (replica set)
- Frontend: React 19, Vite 8, Tailwind CSS 4
- Browser: Chrome (desktop) + Chrome DevTools mobile emulation

## Authentication

| Scenario | Result |
|---|---|
| Register with valid details | PASS |
| Register with duplicate email | PASS — 409 conflict shown |
| Login with valid credentials | PASS — JWT cookie set |
| Login with wrong password | PASS — error message shown |
| Access protected route without login | PASS — redirected to login |
| Logout clears session | PASS — cookie cleared, redirected |
| Expired session handled gracefully | PASS — cookie cleared on logout |

## Authorization

| Scenario | Result |
|---|---|
| Regular user cannot access /admin | PASS — 403 returned |
| Admin navbar shows Admin Dashboard only | PASS |
| User navbar shows My Bookings only | PASS |
| Admin can create events | PASS |
| User cannot create events | PASS — 403 returned |

## Event Management (Admin)

| Scenario | Result |
|---|---|
| Create event with valid data | PASS |
| Duplicate event code rejected | PASS — 409 shown |
| Update event name and price | PASS |
| Reduce seats via edit rejected | PASS — 400 returned |
| Add seats increases total and available | PASS |
| Delete event without bookings | PASS |
| Delete event with bookings rejected | PASS — error shown |

## Sample Events Created

| Code | Name | Category | Price | Seats |
|---|---|---|---|---|
| TECH001 | Hyderabad Tech Summit | Technology | ₹499 | 100 |
| MUSIC001 | Live Music Festival | Music | ₹799 | 50 |
| SPORT001 | Cricket Championship | Sports | ₹299 | 80 |
| BIZ001 | Startup Networking Meetup | Business | ₹199 | 40 |
| ART001 | Creative Arts Workshop | Workshop | ₹999 | 20 |
| CONF001 | Developer Conference | Technology | ₹599 | 0 (sold out) |

## Booking Lifecycle

| Scenario | Result |
|---|---|
| Book 3 tickets for TECH001 (100 seats) | PASS — 97 seats remaining |
| Booking price preserved after event price change | PASS |
| Add 20 seats → 117 available | PASS |
| Cancel booking → 3 seats restored (120 available) | PASS |
| Cancel same booking again | PASS — 409 double-cancel rejected |
| Book sold-out event (CONF001) | PASS — button disabled |
| Book past event | PASS — button disabled |

## Search and Filters

| Scenario | Result |
|---|---|
| Search by event name (partial, case-insensitive) | PASS |
| Search by venue | PASS |
| Search by category | PASS |
| Filter by price range | PASS |
| Filter by date range | PASS |
| Combined filters (AND logic) | PASS |
| No results returns empty state | PASS |

## Responsiveness

| Viewport | Result |
|---|---|
| Desktop (1920×1080) | PASS |
| Tablet (768×1024) | PASS |
| Mobile (375×812 — iPhone X) | PASS — hamburger menu works |

## Error Handling

| Scenario | Result |
|---|---|
| Backend unreachable | PASS — readable error shown |
| Invalid form input | PASS — validation errors shown |
| Unauthorized action | PASS — 401/403 message shown |
| Not found route | PASS — 404 page shown |
