# System Architecture

## Architecture Overview

The application follows a layered monolithic architecture with a separate React frontend and Express backend communicating through REST APIs.

## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios

### Backend
- Node.js
- Express.js
- TypeScript
- Zod
- Mongoose

### Database
- MongoDB Atlas

### Security
- JWT authentication
- HttpOnly cookies
- Role-based access control
- bcryptjs
- Helmet
- CORS
- Rate limiting
- CSRF protection

### Testing
- Jest
- Supertest
- MongoMemoryReplSet

## Backend Architecture

The backend separates responsibilities into the following layers:

| Layer | Responsibility |
|---|---|
| Routes | Define API endpoints |
| Middleware | Authentication, authorization and validation |
| Controllers | Handle HTTP requests and responses |
| Services | Implement business rules and transactions |
| Models | Define database schemas and indexes |
| Utilities | Provide reusable helper functions |
| Configuration | Manage environment and database configuration |

The Express application and HTTP server are separated to support integration testing without starting the production server.

## Frontend Architecture

The frontend is organized into reusable components, pages, layouts, services, hooks, route guards and authentication context.

React Context manages authentication state. Axios handles communication with the backend.

Frontend route guards improve navigation and user experience, while the backend independently enforces authorization.

## Authentication Strategy

- Hash passwords before database storage.
- Generate signed JWTs after successful authentication.
- Store JWTs in HttpOnly cookies.
- Verify token signatures and expiration on protected requests.
- Retrieve current user permissions from the database.
- Apply role-based access control to administrative endpoints.
- Clear authentication cookies during logout.

## Security Strategy

- Use Secure cookies in production.
- Configure SameSite cookie restrictions.
- Protect state-changing requests using CSRF tokens and Origin validation.
- Use Helmet to configure security headers.
- Validate request data using Zod.
- Restrict allowed CORS origins.
- Apply rate limiting to authentication endpoints.
- Avoid unsafe HTML rendering and uncontrolled database queries.
- Store secrets in environment variables.

## Transaction Strategy

Booking creation and cancellation involve multiple database operations.

MongoDB transactions ensure that seat availability and booking records are updated atomically.

Conditional database updates prevent overbooking and repeated cancellation. Unique indexes prevent duplicate email addresses and event codes.

## Testing Strategy

The application follows the Red-Green-Refactor TDD cycle.

- Unit tests verify isolated business rules and utilities.
- Integration tests verify API endpoints and database operations.
- Transaction tests verify rollback behavior.
- Concurrency tests verify booking and cancellation consistency.
- Security tests verify authentication, authorization and input validation.

A temporary MongoDB replica set provides an isolated integration testing environment.

## Architectural Trade-offs

- A monolithic architecture reduces implementation and deployment complexity.
- MongoDB references require application-managed referential integrity.
- Multi-document transactions require a replica set.
- HttpOnly cookies reduce direct token exposure but require CSRF protection.
- TypeScript improves type safety while introducing additional configuration.
- Short-lived access tokens simplify authentication but require users to log in again after expiration.

## Development Approach

Features are implemented incrementally using TDD, meaningful Git commits and transparent AI attribution.