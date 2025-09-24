# Event Reservation System - Frontend

## Overview

Modern Angular 17+ frontend application for the Event Reservation System. Built with standalone components, signals, and modern Angular patterns for optimal performance and maintainability.

## 🚀 Quick Start

# Event Reservation System — Frontend (Angular)

This repository contains the Angular frontend for the Event Reservation System. The UI is built with modern Angular (20.x), standalone components and signals for reactive state, and Bootstrap 5 for styling.

## What's in this repo

- An Angular 20 application using standalone components and Angular Signals.
- Custom components: date picker, notification toasts, and reusable form patterns.
- Pages: Login, Event List (with reservation), Add Event (admin-only).
- Services: `ApiService`, `AuthService`, `NotificationService`.

## Prerequisites

- Node.js 18+ and npm 9+
- Angular CLI 20.x (optional; the project uses the local @angular/cli in devDependencies)
- A running backend API (see `backend/README.md` for the expected API contract)

## Install and run (frontend)

1. Install dependencies:

```bash
npm install
```

2. Start the dev server:

```bash
npm start
# or explicitly: npx ng serve
```

The app will be served at http://localhost:4200 by default.

3. Build for production:

```bash
npm run build
```

## Available scripts

- `npm start` — runs `ng serve` and starts the dev server
- `npm run build` — production build
- `npm test` — run unit tests

## Key technologies

- Angular 20.x (standalone components, signals)
- RxJS
- TypeScript 5.x
- Bootstrap 5 + Bootstrap Icons

## Project layout (high level)

```
src/
├── app/
│   ├── app.config.ts      # App-level providers and config
│   ├── app.routes.ts      # Router and route config
│   ├── app.ts             # App bootstrap / shell wiring
│   ├── guards/            # Route guards (auth, admin) — present
+│   ├── interceptors/      # HTTP interceptors (auth) — present
│   ├── pages/             # Feature pages (login, event-list, add-event)
│   ├── services/          # ApiService, AuthService, NotificationService
│   ├── shared/            # Reusable components (date-picker, notifications)
│   └── shell/             # App shell and routing
├── environments/         # environment.ts and environment.production.ts
└── styles.scss           # Global styles
```

## API contract (what the frontend expects)

The frontend expects a JSON REST API available at the base URL configured in `src/environments/*.ts` (default: `http://localhost:5000`). The core endpoints used by the frontend are:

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

- GET /api/events

  - Query params: page, pageSize, search, sort
  - Response: paged list of events (id, title, startDate (yyyy-mm-dd), price, seatsAvailable, ...)

- POST /api/events

  - Creates a new event. Request body must include title, startDate (yyyy-mm-dd), price, seatsAvailable
  - Response: the created event DTO

- POST /api/reservations
  - Creates a reservation for an event. Request body: { eventId, name }
  - Response: created reservation DTO

Notes:

- The frontend uses `yyyy-mm-dd` storage format for dates and displays them as `DD-MM-YYYY`.
- CORS must be enabled on the backend to allow requests from the frontend origin.

## Running with a backend (ASP.NET Core recommended)

This project was developed to integrate with an ASP.NET Core Web API, but any backend matching the API contract above will work.

If you use ASP.NET Core, common steps:

1. Open the backend project in your IDE (Visual Studio / VS Code)
2. Restore packages and build the backend
3. Run the backend (default port 5000 for HTTP)
4. Update `src/environments/environment.ts` if your backend runs on a different base URL

If you prefer a quick mocked backend during development, you can use JSON Server or a simple Express mock that implements the endpoints above.

## Security and tokens

- The frontend stores tokens in localStorage and forwards JWT via an `AuthInterceptor`.
- The AuthService handles token refresh and auto-logout when tokens expire.

## Troubleshooting

- If you see CORS or network errors, verify the backend is running and that the `apiBaseUrl` in `src/environments/environment.ts` is correct.
- For HTTPS-related development issues, ensure the backend's dev certificate is trusted (ASP.NET Core: `dotnet dev-certs https --trust`).

## Contributing

- Follow the Angular style guide and use TypeScript strict mode when possible.
- Run unit tests and linting before submitting PRs.

---

For backend implementation guidance, see `backend/README.md` (added alongside this file).

## Troubleshooting
