# Mini Event Reservation System

Stack: .NET 9 Web API, EF Core (PostgreSQL), Angular 17+/20.

## Prerequisites

- .NET SDK 9
- Node.js 18+ and npm 9+
- PostgreSQL running locally (update connection string if needed)

## Backend

```
cd event-reservation-api
# Apply migrations (optional, app also migrates on startup)
dotnet ef database update -p EventReservation.API -s EventReservation.API

# Run API with HTTPS (recommended for development)
dotnet run --project EventReservation.API --urls https://localhost:5001

# Or run with HTTP (alternative)
dotnet run --project EventReservation.API --urls http://localhost:5000
```

Endpoints:

- GET /api/events → list events (supports pagination and filtering)
- POST /api/events → add event (Admin only, JWT)
- POST /api/reservations → reserve seat
- POST /api/auth/login → get JWT
- POST /api/auth/refresh → refresh JWT token
- POST /api/auth/logout → logout and revoke tokens
- GET /api/auth/demo-users → get demo user credentials from configuration

Demo credentials (configurable in appsettings.json):

- admin / admin123 → role Admin (can access all routes)
- user / user123 → role User (limited route access)

## Frontend

```
cd event-reservation
npm install

# Run with HTTPS (recommended)
npm start -- --ssl
# https://localhost:4200

# Or run with HTTP
npm start
# http://localhost:4200
```

Configure API base URL in:

- `event-reservation/src/environments/environment*.ts` (default https://localhost:5001)

## HTTPS Development Setup

### Option A: Trust Self-Signed Certificate (Recommended)

1. **Trust the development certificate**:

   ```bash
   dotnet dev-certs https --trust
   ```

2. **Verify certificate is trusted**:

   ```bash
   dotnet dev-certs https --check --trust
   ```

3. **Start both services with HTTPS**:
   - Backend: `dotnet run --project EventReservation.API --urls https://localhost:5001`
   - Frontend: `npm start -- --ssl`

### Option B: Use HTTP for Development

1. **Update environment files** to use `http://localhost:5000`
2. **Update CORS policy** to allow `http://localhost:4200`
3. **Start services with HTTP**

## Recent Improvements

### 🔐 Enhanced Authentication & Security

- **Improved Refresh Token Logic**: Prevents multiple concurrent refresh requests
- **Proper Logout Implementation**: Clears tokens immediately and calls logout API
- **HTTPS Support**: Full HTTPS configuration with trusted certificates
- **Token Management**: Automatic token refresh on 401 errors
- **Dynamic Route Access Control**: Configurable route permissions per user role

### 🚫 Multiple Click Prevention

- **Button Click Guards**: Prevents multiple API calls during form submissions
- **Loading States**: Visual feedback during API operations
- **Form Validation**: Enhanced client-side validation
- **Reactive Form Best Practices**: Proper disabled state management through FormControl

### 🎨 UI/UX Improvements

- **Scrollbar Removal**: Login page fits perfectly within viewport
- **Responsive Design**: Optimized for different screen sizes
- **Loading Indicators**: Clear feedback during operations

### 🏗️ Architecture & Code Quality

- **Clean Architecture**: Onion architecture with proper separation of concerns
- **Dependency Injection**: Proper DI for repositories and services
- **Configuration Management**: IOptionsMonitor pattern for all settings
- **No Hard-coding**: All configuration values externalized to appsettings.json
- **Dynamic Demo Users**: Frontend fetches demo credentials from backend configuration
- **Error Handling**: Comprehensive error handling across all layers
- **Type Safety**: Full TypeScript implementation
- **Modern Angular Patterns**: Uses latest Angular control flow syntax (@if instead of \*ngIf)
- **Performance Optimized Navigation**: Uses router.navigate() throughout the application for optimal performance
- **Advanced Pagination & Filtering**: Full pagination support with search by event name and date range filtering

## Technical Details

### Authentication Flow

1. **Login**: User provides credentials → JWT (15min) + Refresh Token (1 week)
2. **Token Rotation**: Both tokens are rotated on refresh for enhanced security
3. **Proactive Refresh**: Tokens are refreshed 5 minutes before expiry
4. **Automatic Refresh**: Fallback refresh on 401 errors
5. **Logout**: Immediate token clearing + API call to revoke
6. **Concurrent Requests**: Single refresh token request for multiple 401s

### Token Management Strategy

- **Access Token**: 15 minutes expiry with 5-minute refresh buffer
- **Refresh Token**: 1 week expiry with proper validation
- **Token Rotation**: New tokens generated on each refresh
- **Security**: Refresh tokens are validated server-side before rotation
- **Storage**: Tokens stored in localStorage with automatic cleanup

### Database

- **EF Core Migrations**: Located in `EventReservation.Infrastructure/Data/Migrations`
- **Auto-Migration**: Database migrates automatically on startup
- **Seed Data**: Sample events are created if none exist

### CORS Configuration

- **HTTPS**: Allows `https://localhost:4200`
- **HTTP**: Allows `http://localhost:4200` (if using HTTP setup)

### Guards & Interceptors

- **Auth Guard**: Protects authenticated routes
- **Auth Interceptor**: Handles JWT tokens and refresh logic

## Configuration Management

### Configuration Sections

All application settings are externalized to `appsettings.json`:

- **JWT Settings**: Token configuration, expiry times, signing keys
- **CORS Settings**: Allowed origins, methods, headers
- **Auth Settings**: Demo users and credentials
- **Seed Data Settings**: Initial data configuration
- **Swagger Settings**: API documentation configuration

### IOptionsMonitor Pattern

- **Type-safe Configuration**: Strongly typed configuration classes
- **Runtime Updates**: Configuration changes without restart
- **Validation**: Built-in configuration validation
- **Environment-specific**: Different settings per environment

### Configuration Examples

```json
{
  "Jwt": {
    "AccessTokenExpiryMinutes": 15,
    "RefreshTokenExpiryDays": 7,
    "ClockSkewMinutes": 0
  },
  "Auth": {
    "DemoUsers": [
      {
        "UserName": "admin",
        "Password": "admin123",
        "Role": "Admin",
        "IsActive": true,
        "AllowedRoutes": ["/events", "/add-event", "/reservations"]
      },
      {
        "UserName": "user",
        "Password": "user123",
        "Role": "User",
        "IsActive": true,
        "AllowedRoutes": ["/events", "/reservations"]
      }
    ]
  }
}
```

## Dynamic Route Access Control

### Overview

The system implements a flexible route access control mechanism that allows you to configure which routes each user can access directly in the `appsettings.json` file.

### How It Works

1. **Configuration**: Each demo user has an `AllowedRoutes` array defining accessible routes
2. **JWT Claims**: Allowed routes are embedded as claims in the JWT token during login
3. **Frontend Protection**: The `adminGuard` checks route access before allowing navigation
4. **UI Hiding**: Navigation links are conditionally shown based on user permissions
5. **Backend Protection**: API endpoints still use route-access-based authorization as additional security

### Route Access Examples

- **Admin User**: Can access `/events`, `/add-event`, `/reservations`
- **Regular User**: Can only access `/events`, `/reservations` (cannot add event)

### Benefits

- **Dynamic Configuration**: Change permissions without code changes
- **Granular Control**: Fine-grained route-level permissions
- **Security**: Multiple layers of protection (frontend + backend)
- **User Experience**: Clean UI that hides inaccessible features
- **Maintainable**: Easy to add new routes and users

## Pagination & Filtering

### Overview

The events list now supports advanced pagination and filtering capabilities to handle large datasets efficiently.

### Features

- **Pagination**: Configurable page size with navigation controls
- **Search**: Real-time search by event name with debounced input
- **Date Range Filter**: Filter events by start date range (max 30 days)
- **Performance**: Server-side pagination and filtering for optimal performance

### API Parameters

```
GET /api/events?page=1&pageSize=10&searchTerm=conference&startDate=2024-01-01&endDate=2024-01-31
```

### Benefits

- **Scalability**: Handles thousands of events efficiently
- **User Experience**: Fast, responsive filtering and pagination
- **Performance**: Server-side processing reduces client load
- **Flexibility**: Easy to extend with additional filters

## Development Notes

- **Hot Reload**: Both frontend and backend support hot reload
- **Swagger UI**: Available at `https://localhost:5001` (or `http://localhost:5000`)
- **Environment Variables**: Configure in `appsettings.json` or `appsettings.Development.json`
- **Logging**: Built-in ASP.NET Core logging
- **Error Handling**: Comprehensive error handling with user-friendly messages
- **Configuration**: All settings externalized - no hard-coded values
