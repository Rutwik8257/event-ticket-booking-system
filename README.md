# EventHub — Event Ticket Booking System

A full-stack event ticket booking application developed as part of the Incubyte Test-Driven Development (TDD) Kata.

EventHub allows users to discover upcoming events, search and filter events, book tickets, view their booking history, and cancel eligible bookings. Administrators can manage events and ticket availability through a dedicated dashboard.

## Features

### User Features

- Secure user registration and login
- Browse upcoming events
- Search by event name, venue, and category
- Filter events by date and price range
- Book multiple tickets
- View booking history
- Cancel eligible bookings
- Responsive desktop and mobile interface

### Administrator Features

- Create, update, and delete events
- Manage event capacity
- Add additional seats
- View upcoming event availability
- Role-based access control

### Business Rules

- Event codes must be unique.
- Ticket quantities must be positive whole numbers.
- Bookings cannot exceed available seats.
- Past events cannot be booked.
- Booking prices are calculated on the server and preserved at the time of booking.
- Only the booking owner can cancel a booking before the event starts.
- Cancellation restores the reserved seats.
- A booking cannot be cancelled twice.
- Events with booking records cannot be deleted or rescheduled.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express.js, TypeScript |
| Database | MongoDB, Mongoose |
| Authentication | JWT, HttpOnly Cookies |
| Security | bcryptjs, Helmet, CSRF Protection, Rate Limiting, RBAC |
| Validation | Zod |
| Backend Testing | Jest, Supertest, MongoDB Memory Server |
| Frontend Testing | Vitest, React Testing Library |
| Version Control | Git, GitHub |
| Continuous Integration | GitHub Actions |

## System Architecture

```text
React Frontend
      |
      | REST API / HTTP
      v
Express Routes
      |
Authentication, Authorization and Validation
      |
Controllers
      |
Services / Business Logic
      |
Mongoose Models
      |
MongoDB
```

The backend follows a layered architecture to separate HTTP request handling, business logic, security, validation, and database operations.

MongoDB transactions and conditional atomic updates are used for booking and cancellation to maintain consistency between booking records and event seat availability.

## Database Design

The application uses three primary collections:

- **Users:** User information, password hashes, and roles.
- **Events:** Event information, ticket prices, total capacity, and available seats.
- **Bookings:** User and event references, ticket quantities, booking prices, timestamps, and booking status.

Monetary values are stored as integer paise to avoid floating-point precision issues.

## Project Structure

```text
event-ticket-booking-system/
├── .github/workflows/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   └── validators/
│   └── tests/
├── frontend/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── routes/
│       ├── services/
│       ├── types/
│       └── utils/
├── docs/
├── prompts/
├── test-reports/
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 24 LTS or another compatible Node.js version
- npm
- Git
- MongoDB Atlas or a local MongoDB replica set

MongoDB must support multi-document transactions. A standalone MongoDB instance is not sufficient for the booking transaction implementation.

### Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd YOUR_REPOSITORY_DIRECTORY
```

### Backend Setup

```bash
cd backend
npm ci
```

Create a `.env` file using `.env.example` as a reference.

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=1h
CSRF_SECRET=your_secure_csrf_secret
CLIENT_URL=http://localhost:5173

ADMIN_NAME=Administrator
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_admin_password
```

Generate independent secure values for the JWT and CSRF secrets:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Run this command separately for each secret.

### Administrator Setup

After configuring the administrator environment variables, run:

```bash
npm run seed:admin
```

Public registration creates regular user accounts only. Administrator accounts are provisioned through the seed script.

### Start the Backend

```bash
npm run dev
```

The backend runs at `http://localhost:5000`.

Health check: `http://localhost:5000/api/health`

### Frontend Setup

Open another terminal from the project root.

```bash
cd frontend
npm ci
```

Create a `.env` file:

```env
VITE_API_BASE_URL=/api
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173`.

The Vite development proxy forwards API requests to the backend.

## API Endpoints

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Authenticated |
| GET | /api/auth/csrf-token | Authenticated |
| POST | /api/auth/logout | Session-dependent |

### Events

| Method | Endpoint | Access |
|---|---|---|
| GET | /api/events | Authenticated |
| GET | /api/events/search | Authenticated |
| POST | /api/events | Admin |
| PUT | /api/events/:id | Admin |
| DELETE | /api/events/:id | Admin |
| POST | /api/events/:id/add-seats | Admin |

### Bookings

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/events/:id/book | Authenticated |
| GET | /api/bookings/me | Authenticated |
| POST | /api/bookings/:id/cancel | Booking owner |

Authenticated requests use the JWT cookie. Protected state-changing requests also require the CSRF token in the `X-CSRF-Token` header.

## Testing

The project follows a Test-Driven Development approach, particularly for backend business logic.

The development workflow includes:

1. RED — Write a failing test that defines the expected behavior.
2. GREEN — Implement the functionality required to pass the test.
3. REFACTOR — Improve code structure while preserving existing behavior.

### Backend Tests

```bash
cd backend
npm test
npm run test:coverage
npm run typecheck
npm run build
```

Backend tests use an isolated MongoDB replica set to verify API behavior and database transactions without modifying the development database.

### Frontend Tests

```bash
cd frontend
npm test
npm run test:coverage
npm run lint
npm run build
```

### Test Reports

Detailed test results and coverage reports are available in the [test-reports](./test-reports/) directory.

## Continuous Integration

GitHub Actions is configured to install dependencies, run automated tests, perform code checks, and build both the frontend and backend.

## Application Screenshots

### Login

<img width="1917" height="867" alt="image" src="https://github.com/user-attachments/assets/f517d21d-dad3-4c94-adf4-9af15e655dbb" />


### Registration

![Registration](docs/screenshots/register.png)

### Event Dashboard

![Event Dashboard](docs/screenshots/events-dashboard.png)

### Event Search and Filters

![Event Search](docs/screenshots/event-search.png)

### Ticket Booking

![Ticket Booking](docs/screenshots/ticket-booking.png)

### Booking History

![My Bookings](docs/screenshots/my-bookings.png)

### Administrator Dashboard

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

### Mobile Interface

![Mobile View](docs/screenshots/mobile-view.png)

## Security

The application implements:

- Password hashing using bcrypt
- JWT authentication through HttpOnly cookies
- CSRF protection for authenticated mutations
- Role-based authorization
- Booking ownership validation
- Request validation using Zod
- Authentication rate limiting
- Helmet security headers
- Restricted CORS configuration
- Environment-based secret management
- Centralized API error handling

## My AI Usage

### AI Tools Used

ChatGPT was used as an AI development assistant throughout this assessment.

### How AI Was Used

I used ChatGPT for:

- Requirement analysis and identification of business rules and edge cases.
- Evaluating technology choices and database design.
- Planning the layered backend architecture.
- Generating and reviewing test cases and implementation code.
- Designing authentication, authorization, and CSRF protection.
- Implementing transaction-based booking and cancellation logic.
- Debugging TypeScript compilation errors and failed integration tests.
- Generating frontend components and API integration code.
- Planning documentation, test reports, and continuous integration.

### Reflection

AI helped accelerate the development process by providing implementation suggestions, identifying edge cases, and assisting with debugging.

During development, I encountered issues with MongoDB test configuration, undefined validation schemas, and missing booking service exports. These required examining error logs, checking TypeScript compilation, and correcting the implementation.

This experience demonstrated that AI-generated suggestions require verification through testing and code review. Automated tests provided a way to evaluate whether the implementation satisfied the expected business rules.

AI-assisted commits include co-author attribution. The complete AI conversation histories used during this assessment are available in the [prompts](./prompts/) directory.

## Scope and Limitations

- Ticket booking does not involve real payment processing.
- The administrator dashboard focuses on upcoming events.
- Authentication uses expiring JWT sessions without refresh tokens.
- Authentication rate limiting uses an in-memory store suitable for a single backend instance.
- Additional production-scale features such as distributed rate limiting and booking pagination can be introduced in future versions.

## Author

Developed by Rutwik as part of the Incubyte TDD Kata assessment.
