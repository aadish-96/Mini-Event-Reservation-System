# Event Reservation System — Backend (ASP.NET Core)

## Overview

This folder contains the ASP.NET Core Web API for the Event Reservation System. It implements a clean architecture (Presentation / Application / Domain / Infrastructure), JWT-based authentication, and EF Core with PostgreSQL.

## 🚀 Quick start (development)

Prerequisites

- .NET SDK 9
- PostgreSQL (local or cloud)
- Optional: Visual Studio 2022 / VS Code with C# extensions

Get up and running

1. Open a terminal in the repository root or use the solution folder:

```pwsh
# from repository root
cd ./event-reservation-api
```

2. Restore NuGet packages:

```pwsh
dotnet restore
```

3. (First time) create and apply EF migrations or update DB:

```pwsh
# run from repo root; adjust project paths if necessary
dotnet tool restore
dotnet ef database update -p EventReservation.API -s EventReservation.API
```

4. Run the API in development (Kestrel):

```pwsh
dotnet run --project EventReservation.API
```

Default URLs

- HTTPS: https://localhost:5001
- HTTP: http://localhost:5000

## What's in this project

- `EventReservation.API/` — API project, controllers, swagger, DI wiring
- `EventReservation.Application/` — DTOs, interfaces, and application services
- `EventReservation.Domain/` — domain entities and interfaces
- `EventReservation.Infrastructure/` — DbContext, EF Core migrations, repositories

## API contract (used by the frontend)

The frontend expects a JSON REST API. Core endpoints:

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

  - Response: demo users for local development (username/password pairs)

- GET /api/events

  - Query params: page, pageSize, search, sort
  - Response: paged list of events (id, title, startDate (yyyy-mm-dd), price, seatsAvailable, ...)

- POST /api/events

  - Admin only. Body: { title, startDate (yyyy-mm-dd), price, seatsAvailable }

- POST /api/reservations
  - Body: { eventId, name }

Notes

- The frontend expects dates stored as `yyyy-mm-dd`.
- Ensure CORS allows the frontend origin (default: `https://localhost:4200`).

## Configuration

Config lives in `appsettings.json` and environment-specific files. Important sections:

- `ConnectionStrings:DefaultConnection` — PostgreSQL connection string
- `Jwt` — Issuer, Audience, SigningKey, expiry settings
- `Cors` — AllowedOrigins, Methods, Headers
- `Auth:DemoUsers` — demo users used for local dev (if enabled)

Example (appsettings.json snippet):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Database=EventReservation;Username=postgres;Password=password"
  },
  "Jwt": {
    "Issuer": "EventReservation.API",
    "Audience": "EventReservation.Client",
    "AccessTokenExpiryMinutes": 15,
    "RefreshTokenExpiryDays": 7,
    "SigningKey": "your-secret-key-here"
  },
  "Cors": {
    "AllowedOrigins": ["https://localhost:4200"]
  }
}
```

Tip: For local development you can keep demo credentials in `appsettings.Development.json`, but do not commit secrets to source control.

## Migrations

Common EF Core commands (run from repository root):

```pwsh
# add migration (Infrastructure project contains DbContext)
dotnet ef migrations add MigrationName -p EventReservation.Infrastructure -s EventReservation.API

# apply migrations to DB
dotnet ef database update -p EventReservation.API -s EventReservation.API

# remove last migration
dotnet ef migrations remove -p EventReservation.Infrastructure -s EventReservation.API
```

If `dotnet ef` is not available, install the global tool or restore local tools: `dotnet tool install --global dotnet-ef` or `dotnet tool restore`.

## Swagger / API docs

Swagger UI is available in development at `https://localhost:5001/swagger` for interactive testing and to inspect request/response shapes.

## Security summary

- JWT access tokens (short-lived) + refresh tokens (rotating) for session management
- Route-based access control (custom `RouteAccessAttribute`)
- Refresh token cleanup runs in a background service

## Troubleshooting

- Database connection errors: verify PostgreSQL is running, connection string, and credentials.
- Migrations fail: check EF Core package versions and that the Infrastructure project has the correct DbContext.
- CORS errors: ensure frontend origin is present in `Cors:AllowedOrigins`.
- JWT signature/validation errors: confirm `Jwt:SigningKey` matches the key used to sign tokens.

## Tests

Run unit and integration tests with:

```pwsh
dotnet test
```

For coverage (if configured):

```pwsh
dotnet test --collect:"XPlat Code Coverage"
```

## Contributing

- Follow the existing solution structure and keep public APIs stable.
- Run tests and linting before submitting PRs.
- Keep secrets out of source control.

---

If you need a minimal mock backend for frontend development, see the frontend README for recommendations (JSON Server or simple Express mock).

## 🤝 Contributing

### Code Standards

- Follow C# coding conventions
- Use async/await for all I/O operations
- Implement proper error handling
- Write comprehensive unit tests
- Use meaningful commit messages

### Development Workflow

1. Create feature branch from main
2. Implement changes with tests
3. Run linting and tests
4. Submit pull request
5. Code review and merge

---

**Built with ❤️ using .NET 9 and modern web technologies**
