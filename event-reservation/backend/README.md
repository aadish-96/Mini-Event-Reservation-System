# Backend — Event Reservation System (API)

This document describes the expected backend API for the Event Reservation System. The frontend was developed to work with a JSON REST API; the recommended server implementation is an ASP.NET Core Web API, but any server technology that adheres to the described contract will work.

## Overview

- Recommended framework: ASP.NET Core Web API (minimal APIs or Controllers)
- Authentication: JWT access tokens with optional refresh tokens
- Data model: Events, Reservations, Users (demo users for dev/testing)
- Default base URL used by the frontend: `http://localhost:5000`

## Endpoints (Contract)

Authentication

- POST /api/auth/login

  - Request: { username: string, password: string }
  - Response: { accessToken: string, refreshToken?: string, roles?: string[] }

- POST /api/auth/refresh

  - Request: { refreshToken: string }
  - Response: { accessToken: string, refreshToken?: string }

- POST /api/auth/logout

  - Request: { refreshToken?: string }
  - Response: 200 OK

- GET /api/auth/demo-users
  - Response: { users: [{ username: string, password: string, roles?: string[] }] }

Events

- GET /api/events

  - Query: page, pageSize, search, sort
  - Response: { items: EventDto[], total: number, page: number, pageSize: number }
  - EventDto: { id: string, title: string, startDate: string (yyyy-mm-dd), price: number, seatsAvailable: number }

- POST /api/events
  - Request: { title: string, startDate: string (yyyy-mm-dd), price: number, seatsAvailable: number }
  - Response: created EventDto

Reservations

- POST /api/reservations
  - Request: { eventId: string, name: string }
  - Response: created ReservationDto

## Data & Persistence

- For production: any relational database (SQL Server, PostgreSQL) or NoSQL store.
- For local development/demo: an in-memory store or SQLite works well.
- Seed demo users and some sample events for quick testing.

## Security

- Use HTTPS in production.
- Sign JWT tokens with a secure symmetric/asymmetric key.
- Implement refresh token rotation and revoke on logout.
- Configure CORS to allow the frontend origin (http://localhost:4200 during development).

## Development: ASP.NET Core quickstart

1. Create a new Web API project:

```bash
dotnet new webapi -o EventReservation.Api
cd EventReservation.Api
```

2. Add models, controllers, and services for auth, events, and reservations.
3. Configure JWT authentication in `Program.cs`.
4. Add CORS policy to allow `http://localhost:4200`.
5. Run the API:

```bash
dotnet run --urls "http://localhost:5000"
```

6. Optionally enable Swagger for local testing.

## Quick mock alternative (Node/Express)

If you prefer a quick mock server:

1. Create a minimal Express server with endpoints listed above.
2. Use an in-memory JS object to hold events and reservations.
3. Expose `/api/auth/demo-users` with a static set of demo users.

## Notes for integration

- Verify date format: frontend sends dates in `yyyy-mm-dd`; validate and store consistently.
- Ensure API responses match the expected fields (ids, totals, paging fields).
- Provide informative error messages and appropriate HTTP status codes (400, 401, 403, 500).

## Troubleshooting

- CORS errors: ensure `AllowAnyOrigin` or explicitly whitelist `http://localhost:4200` in dev.
- Authentication: verify token signature and expiration handling.
- Network errors in frontend: confirm backend is running and reachable via the configured base URL.

## Helpful references

- ASP.NET Core Authentication docs: https://docs.microsoft.com/aspnet/core/security
- Swagger/Swashbuckle: for API documentation and testing

---

This README provides a minimal, clear contract for backend developers or for setting up a mock server to develop the frontend.
