import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { HttpStatusCode } from '@angular/common/http';
import { catchError, switchMap, throwError, tap } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  // Skip auth endpoints
  if (req.url.includes('/auth/')) {
    return next(req);
  }

  // Check if we need to refresh token proactively
  if (authService.shouldRefreshToken() && authService.refreshToken) {
    const refreshRequest = authService.refreshTokens();
    if (refreshRequest) {
      return refreshRequest.pipe(
        switchMap((response) => {
          const newReq = req.clone({
            setHeaders: {
              Authorization: `Bearer ${response.accessToken}`,
            },
          });
          return next(newReq);
        }),
        catchError((error) => {
          console.error('Proactive token refresh failed:', error);
          authService.clearTokens();
          return throwError(() => new Error('Token refresh failed'));
        })
      );
    }
  }

  if (authService.accessToken) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${authService.accessToken}`,
      },
    });
  }

  return next(req).pipe(
    tap(() => {
      // Log successful requests for debugging (only in development)
      if (!req.url.includes('/auth/')) {
        console.debug('HTTP request successful:', req.method, req.url);
      }
    }),
    catchError((error) => {
      console.error('HTTP request failed:', req.method, req.url, error);

      if (error.status === HttpStatusCode.Unauthorized) {
        const refreshToken = authService.refreshToken;
        if (refreshToken) {
          const refreshRequest = authService.refreshTokens();
          if (refreshRequest) {
            return refreshRequest.pipe(
              switchMap((response) => {
                const newReq = req.clone({
                  setHeaders: {
                    Authorization: `Bearer ${response.accessToken}`,
                  },
                });
                return next(newReq);
              }),
              catchError((refreshError) => {
                console.error('Token refresh failed in interceptor:', refreshError);
                authService.clearTokens();
                return throwError(() => error);
              })
            );
          }
        }
        authService.clearTokens();
      }

      // Log other HTTP errors for debugging
      if (error.status >= 500) {
        console.error('Server error:', error.status, error.message);
      } else if (error.status >= 400) {
        console.warn('Client error:', error.status, error.message);
      }

      return throwError(() => error);
    })
  );
};
