import { inject, Injectable, Injector, OnDestroy } from '@angular/core';
import {
  BehaviorSubject,
  catchError,
  Observable,
  of,
  switchMap,
  tap,
  throwError,
  timer,
  Subscription,
} from 'rxjs';
import { Router } from '@angular/router';
import { ApiService, LoginResponse } from './api.service';

@Injectable({ providedIn: 'root' })
export class AuthService implements OnDestroy {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly tokenKey = 'access_token';
  private readonly refreshTokenKey = 'refresh_token';

  private isAuthenticatedSubject = new BehaviorSubject<boolean>(this.hasValidToken());
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  // Subject for session expiry notifications
  private sessionExpiredSubject = new BehaviorSubject<string | null>(null);
  public sessionExpired$ = this.sessionExpiredSubject.asObservable();

  // Subject for JWT claim errors
  private jwtErrorSubject = new BehaviorSubject<string | null>(null);
  public jwtError$ = this.jwtErrorSubject.asObservable();

  // Auto-logout functionality
  private logoutTimer?: Subscription;
  private readonly logoutWarningSubject = new BehaviorSubject<number | null>(null);
  public logoutWarning$ = this.logoutWarningSubject.asObservable();

  private readonly WARNING_TIME_SECONDS = 30; // Show warning 30 seconds before logout
  private readonly CHECK_INTERVAL_MS = 10000; // Check every 10 seconds

  constructor() {
    this.startTokenExpiryMonitoring();
  }

  ngOnDestroy(): void {
    this.stopLogoutTimer();
  }

  // Get user role from token
  get userRole(): string | null {
    if (!this.accessToken) return null;

    try {
      const payload = this.parseJwtPayload(this.accessToken);
      if (!payload) return null;

      const role = payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
      if (!role) {
        this.jwtErrorSubject.next('User role claim is missing from token');
        return null;
      }
      return role;
    } catch (error) {
      this.jwtErrorSubject.next('Failed to parse user role from token');
      return null;
    }
  }

  // Get allowed routes from token
  get allowedRoutes(): string[] {
    if (!this.accessToken) return [];

    try {
      const payload = this.parseJwtPayload(this.accessToken);
      if (!payload) return [];

      // JWT claims with the same name are typically returned as an array
      const allowedRouteClaims = payload['allowed_route'];
      if (Array.isArray(allowedRouteClaims)) {
        return allowedRouteClaims;
      } else if (typeof allowedRouteClaims === 'string') {
        return [allowedRouteClaims];
      }

      // Log warning if no allowed routes found but user is authenticated
      if (this.isAuthenticated) {
        this.jwtErrorSubject.next('No allowed routes found in token - access may be restricted');
      }
      return [];
    } catch (error) {
      this.jwtErrorSubject.next('Failed to parse allowed routes from token');
      return [];
    }
  }

  // Check if user has access to a specific route
  hasRouteAccess(routePath: string): boolean {
    // Handle empty path (root route)
    if (!routePath || routePath === '') {
      return true; // Allow access to root route
    }

    // Normalize the route path - ensure it starts with a forward slash
    const normalizedPath = routePath.startsWith('/') ? routePath : `/${routePath}`;

    // Check if the route is in allowed routes
    return this.allowedRoutes.includes(normalizedPath);
  }

  // Track access token requests to prevent multiple concurrent calls
  private accessTokenSubject = new BehaviorSubject<string | null>(null);
  private isRefreshing = false;

  get accessToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  get refreshToken(): string | null {
    return localStorage.getItem(this.refreshTokenKey);
  }

  get isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  login(userName: string, password: string) {
    return this.api.login(userName, password);
  }

  logout() {
    const refreshToken = this.refreshToken;

    // Clear tokens immediately
    this.clearTokens();

    // Call logout API if refresh token exists
    if (refreshToken) {
      return this.api.logout(refreshToken).pipe(
        catchError(() => of({ message: 'Logged out locally' })),
        tap(() => {
          // Ensure tokens are cleared even if API call fails
          this.clearTokens();
        })
      );
    }

    return of({ message: 'Logged out' });
  }

  refreshTokens(): Observable<LoginResponse> | null {
    const rt = this.refreshToken;
    if (!rt) {
      this.clearTokens();
      this.sessionExpiredSubject.next('No refresh token available');
      return null;
    }

    // Check if refresh token is expired
    if (this.isTokenExpired(rt)) {
      this.clearTokens();
      this.sessionExpiredSubject.next('Refresh token has expired');
      return null;
    }

    // If already refreshing, return the current access token subject
    if (this.isRefreshing) {
      return this.accessTokenSubject.pipe(
        switchMap((accessToken) =>
          accessToken
            ? of({ accessToken: accessToken, refreshToken: rt })
            : throwError(() => new Error('Token refresh failed'))
        ),
        catchError(() => {
          this.clearTokens();
          this.sessionExpiredSubject.next('Token refresh failed');
          return throwError(() => new Error('Token refresh failed'));
        })
      );
    }

    // Start refresh process
    this.isRefreshing = true;
    this.accessTokenSubject.next(null);

    return this.api.refresh(rt).pipe(
      tap((response) => {
        // Token rotation: set new tokens and clear old ones
        this.setTokens(response.accessToken, response.refreshToken);
        this.accessTokenSubject.next(response.accessToken);
        this.isRefreshing = false;
      }),
      catchError((error) => {
        this.clearTokens();
        this.accessTokenSubject.next(null);
        this.isRefreshing = false;
        this.sessionExpiredSubject.next(
          'Token refresh failed: ' + (error.message || 'Unknown error')
        );
        throw error;
      })
    );
  }

  setTokens(accessToken: string, refreshToken: string) {
    localStorage.setItem(this.tokenKey, accessToken);
    localStorage.setItem(this.refreshTokenKey, refreshToken);
    this.isAuthenticatedSubject.next(true);
  }

  // Proactive token refresh - check if access token needs refresh
  shouldRefreshToken(): boolean {
    if (!this.accessToken) return false;

    try {
      const payload = this.parseJwtPayload(this.accessToken);
      if (!payload || !payload.exp) return true;

      const now = Date.now() / 1000;
      // Refresh if token expires in less than 2 minutes (120 seconds)
      // This provides a reasonable buffer without being too aggressive
      return payload.exp <= now + 120;
    } catch {
      return true;
    }
  }

  clearTokens() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
    this.isAuthenticatedSubject.next(false);
  }

  private hasValidToken(): boolean {
    if (!this.accessToken) return false;

    try {
      const payload = this.parseJwtPayload(this.accessToken);
      if (!payload || !payload.exp) return false;

      const now = Date.now() / 1000;

      // Add 2 minute buffer to refresh before expiry
      return payload.exp > now + 120;
    } catch {
      return false;
    }
  }

  private isTokenExpired(token: string): boolean {
    if (!token) return true;

    try {
      const payload = this.parseJwtPayload(token);
      if (!payload || !payload.exp) return true;

      const now = Date.now() / 1000;
      return payload.exp <= now;
    } catch {
      return true;
    }
  }

  // Helper method to safely parse JWT payload
  private parseJwtPayload(token: string): any | null {
    if (!token) return null;

    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        this.jwtErrorSubject.next('Invalid JWT token format');
        return null;
      }

      const payload = JSON.parse(atob(parts[1]));
      return payload;
    } catch (error) {
      this.jwtErrorSubject.next(
        'Failed to parse JWT token: ' + (error instanceof Error ? error.message : 'Unknown error')
      );
      return null;
    }
  }

  // Clear error notifications
  clearJwtError(): void {
    this.jwtErrorSubject.next(null);
  }

  clearSessionExpired(): void {
    this.sessionExpiredSubject.next(null);
  }

  // Auto-logout methods
  private startTokenExpiryMonitoring(): void {
    // Check token expiry every CHECK_INTERVAL_MS; delay the first check by one interval
    timer(this.CHECK_INTERVAL_MS, this.CHECK_INTERVAL_MS).subscribe(() => {
      if (this.isAuthenticated) {
        this.checkTokenExpiry();
      } else {
        this.stopLogoutTimer();
      }
    });
  }

  private checkTokenExpiry(): void {
    const accessToken = this.accessToken;
    if (!accessToken) {
      this.performAutoLogout('Token not found');
      return;
    }

    try {
      const payload = this.parseJwtPayload(accessToken);
      if (!payload || !payload.exp) {
        this.performAutoLogout('Invalid token format');
        return;
      }

      const now = Date.now() / 1000;
      const timeUntilExpiry = payload.exp - now;

      if (timeUntilExpiry <= 0) {
        this.performAutoLogout('Token has expired');
        return;
      }

      // If token expires within warning time, show warning
      if (timeUntilExpiry <= this.WARNING_TIME_SECONDS) {
        this.logoutWarningSubject.next(Math.floor(timeUntilExpiry));

        // Set timer for actual logout
        this.stopLogoutTimer();
        this.logoutTimer = timer(timeUntilExpiry * 1000).subscribe(() => {
          this.performAutoLogout('Session expired');
        });
      } else {
        this.logoutWarningSubject.next(null);
        this.stopLogoutTimer();
      }
    } catch (error) {
      this.performAutoLogout('Token validation failed');
    }
  }

  private performAutoLogout(reason: string): void {
    console.warn('Auto-logout triggered:', reason);
    this.stopLogoutTimer();
    this.logoutWarningSubject.next(null);

    // Clear tokens and redirect to login
    this.clearTokens();
    this.router.navigate(['/login'], {
      queryParams: { reason: 'session_expired' },
    });
  }

  private stopLogoutTimer(): void {
    if (this.logoutTimer) {
      this.logoutTimer.unsubscribe();
      this.logoutTimer = undefined;
    }
  }

  // Method to extend session (called when user is active)
  extendSession(): void {
    if (this.isAuthenticated) {
      this.logoutWarningSubject.next(null);
      this.stopLogoutTimer();
      this.checkTokenExpiry();
    }
  }
}
