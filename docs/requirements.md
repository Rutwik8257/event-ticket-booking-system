# Requirements

## Project Objective

Develop a full-stack Event Ticket Booking System that enables users to discover events, book tickets and manage their bookings, while allowing administrators to manage events and seat availability.

## User Roles

### User
- Register and log in.
- View upcoming events.
- Search and filter events.
- Book available tickets.
- View personal booking history.
- Cancel eligible bookings.

### Admin
- Inherit authenticated user permissions.
- Create, update and delete events.
- Increase event seat availability.

## Functional Requirements

### Authentication
- Register users with unique email addresses.
- Authenticate users using email and password.
- Protect API endpoints using JWT authentication.
- Store JWTs in HttpOnly cookies.
- Enforce role-based access control.
- Support logout and current-user retrieval.

### Event Management
- Create events with unique event codes.
- Retrieve upcoming events.
- Search by name, venue, category, date range and price range.
- Update event details.
- Delete eligible events.
- Increase available seats.

### Booking Management
- Book tickets for upcoming events.
- Validate requested ticket quantities.
- Maintain accurate seat availability.
- Store booking details and prices at booking time.
- Retrieve bookings belonging to the authenticated user.
- Cancel eligible bookings and restore available seats.

## Business Rules

- Event codes must be unique during creation and updates.
- Ticket quantities must be positive integers.
- Requested tickets must not exceed available seats.
- Events that have started cannot be booked.
- Failed bookings must not modify seat availability.
- Successful bookings must create a confirmed booking record.
- Only booking owners can cancel their bookings.
- Cancellation is permitted only before the event starts.
- A booking cannot be cancelled more than once.
- Cancellation must restore the corresponding number of seats.
- Booking prices must remain unchanged when event prices are updated.

## Additional Design Decisions

- Public registration creates regular user accounts only.
- Admin accounts are created through a controlled seed script.
- Events with existing booking records cannot be deleted.
- Users can book the same event multiple times, subject to availability.
- Free events and sold-out events are supported.
- Partial booking cancellation is not supported.
- Past events cannot be created or receive additional seats.
- Events with booking records cannot be rescheduled.
- Seat availability cannot be directly overwritten through general event updates.
- Event codes are normalized to uppercase.
- Email addresses are normalized to lowercase.
- Dates are stored in UTC.
- Monetary values are stored as integer paise.

## Critical Edge Cases

- Duplicate event codes and email addresses.
- Invalid or missing request parameters.
- Unauthorized access to administrative endpoints.
- Booking more tickets than available.
- Booking sold-out or started events.
- Concurrent bookings exceeding available seats.
- Concurrent cancellation requests.
- Cancellation by an unauthorized user.
- Database failures during booking or cancellation.
- Concurrent event deletion and booking creation.

## Non-Functional Requirements

- Secure authentication and authorization.
- Atomic booking and cancellation operations.
- Responsive and accessible user interface.
- Maintainable and modular architecture.
- Consistent API responses and error handling.
- Meaningful automated test coverage.
- Incremental development using TDD.

## Out of Scope

- Real payment processing.
- Individual seat selection.
- QR-code ticket generation.
- Email notifications.
- Partial cancellation.
- Microservices architecture.