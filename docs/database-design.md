# Database Design

## Database

MongoDB with Mongoose is used for persistent data storage.

The application contains three primary collections: users, events and bookings.

## Users Collection

| Field | Type | Constraints |
|---|---|---|
| _id | ObjectId | Primary identifier |
| name | String | Required |
| email | String | Required, unique, lowercase |
| passwordHash | String | Required |
| role | String | user or admin |
| createdAt | Date | Automatically generated |
| updatedAt | Date | Automatically updated |

The default role is user. Password hashes are excluded from normal API responses.

## Events Collection

| Field | Type | Constraints |
|---|---|---|
| _id | ObjectId | Primary identifier |
| eventCode | String | Required, unique, uppercase |
| name | String | Required |
| venue | String | Required |
| category | String | Required |
| dateTime | Date | Required, UTC |
| ticketPrice | Number | Non-negative integer in paise |
| totalSeats | Number | Non-negative integer |
| seatsAvailable | Number | Non-negative integer |
| createdAt | Date | Automatically generated |
| updatedAt | Date | Automatically updated |

Available seats must never exceed total capacity or fall below zero.

## Bookings Collection

| Field | Type | Constraints |
|---|---|---|
| _id | ObjectId | Primary identifier |
| userId | ObjectId | References users |
| eventId | ObjectId | References events |
| tickets | Number | Positive integer |
| unitPrice | Number | Ticket price at booking time |
| totalPrice | Number | Unit price multiplied by tickets |
| status | String | confirmed or cancelled |
| bookedAt | Date | Booking timestamp |
| cancelledAt | Date | Null until cancellation |

Booking prices are preserved independently of subsequent event price updates.

## Relationships

- One user can have multiple bookings.
- One event can have multiple bookings.
- Users and events have a many-to-many relationship through bookings.

MongoDB references are used instead of embedding booking records inside users or events.

## Indexes

| Collection | Index | Purpose |
|---|---|---|
| users | email (unique) | Authentication and uniqueness |
| events | eventCode (unique) | Event code uniqueness |
| events | dateTime | Upcoming event retrieval |
| events | category, dateTime | Event filtering |
| bookings | userId, bookedAt | User booking history |
| bookings | eventId | Event booking lookup |

## Data Integrity

The following invariants must be maintained:

- Available seats are always between zero and total capacity.
- Total capacity equals available seats plus confirmed booked tickets.
- Booking ticket counts are positive integers.
- Booking totals equal the stored unit price multiplied by ticket count.
- Cancelled bookings cannot transition back to confirmed.
- Booking records must reference existing users and events.

## Booking Transaction

1. Validate the event and requested ticket count.
2. Conditionally decrement available seats.
3. Calculate the booking price using the current event price.
4. Create the confirmed booking record.
5. Commit the transaction.

If any operation fails, abort the transaction.

## Cancellation Transaction

1. Verify booking ownership and confirmed status.
2. Verify that the event has not started.
3. Conditionally mark the booking as cancelled.
4. Restore the booked ticket quantity to available seats.
5. Commit the transaction.

If any operation fails, abort the transaction.

## Concurrency Handling

Conditional atomic updates, unique indexes and database transactions prevent overbooking, duplicate records and repeated cancellation.

Event deletion and booking creation must coordinate through transactional operations to prevent orphaned booking records.

## Database Environments

- Development: MongoDB Atlas development database.
- Testing: Temporary MongoDB replica set.
- Production: Separate persistent MongoDB database.

Database credentials must not be committed to version control.