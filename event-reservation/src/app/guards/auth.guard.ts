import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Check if user is authenticated
  if (!authService.isAuthenticated) {
    router.navigate(['/login']);
    return false;
  }

  // Use route path directly for access control
  const routePath = route.routeConfig?.path;
  
  // Allow access to root route (empty path)
  if (!routePath || routePath === '') {
    return true;
  }
  
  // Check route access for specific routes
  if (!authService.hasRouteAccess(routePath)) {
    // User is authenticated but doesn't have access to this specific route
    // Redirect to events page (which should be accessible to all authenticated users)
    router.navigate(['/events']);
    return false;
  }

  // User is authenticated and has required route access
  return true;
};
