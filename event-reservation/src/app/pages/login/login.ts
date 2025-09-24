import { Component, inject, signal, effect, OnDestroy, EffectRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { LoginResponse } from '../../services/api.service';
import { ApiService, DemoUser } from '../../services/api.service';
import { Router } from '@angular/router';
import { catchError, of, switchMap, Subject } from 'rxjs';
import { HttpStatusCode } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class LoginComponent implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  // Component state using signals
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  isLoading = signal(false);
  showPassword = false;
  demoUsers = signal<DemoUser[]>([]);

  // HTTP request trigger subject
  private loginRequest$ = new Subject<{ userName: string; password: string }>();

  // Convert HTTP call to signal with proper error handling
  loginResult = toSignal(
    this.loginRequest$.pipe(
      switchMap((request) =>
        this.auth.login(request.userName, request.password).pipe(
          catchError((error) => {
            this.handleLoginError(error);
            return of(null);
          })
        )
      )
    ),
    { initialValue: null }
  );

  // Keep a reference to the effect so we can destroy it on teardown
  private loginEffectRef?: EffectRef;

  // Effect to handle login result
  constructor() {
    this.loginEffectRef = effect(() => {
      const result = this.loginResult();
      if (result) {
        this.handleLoginSuccess(result);
        this.isLoading.set(false);
      }
    });

    // Check if user is already authenticated and redirect
    if (this.auth.isAuthenticated) {
      this.router.navigate(['/events']);
      return;
    }

    // Load demo users on component initialization
    this.loadDemoUsers();
  }

  // Form with enhanced validation
  form = this.fb.group({
    userName: ['', [Validators.required, Validators.minLength(2)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  submit() {
    if (this.form.invalid) {
      this.markFormGroupTouched();
      return;
    }

    // Prevent multiple submissions
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.clearMessages();

    const { userName, password } = this.form.getRawValue();

    // Trigger the HTTP request via subject
    this.loginRequest$.next({ userName: userName!, password: password! });
  }

  private handleLoginSuccess(response: LoginResponse) {
    // Set tokens and success message
    this.auth.setTokens(response.accessToken, response.refreshToken);
    this.successMessage.set('Login successful! Redirecting...');

    // Disable form controls after successful login
    this.form.disable();

    // Navigate directly to events page instead of root
    setTimeout(() => {
      this.router.navigate(['/events']);
    }, 250);
  }

  private handleLoginError(error: any) {
    this.isLoading.set(false);

    if (error?.status === HttpStatusCode.Unauthorized) {
      this.errorMessage.set(
        'Invalid username or password. Please check your credentials and try again.'
      );
    } else if (error?.status === 0) {
      this.errorMessage.set(
        'Unable to connect to the server. Please check your internet connection and try again.'
      );
    } else if (error?.status >= HttpStatusCode.InternalServerError) {
      this.errorMessage.set('Server error occurred. Please try again later.');
    } else {
      this.errorMessage.set('Login failed. Please try again.');
    }
  }

  private markFormGroupTouched() {
    Object.keys(this.form.controls).forEach((key) => {
      const control = this.form.get(key);
      control?.markAsTouched();
    });
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  clearError() {
    this.errorMessage.set(null);
  }

  clearSuccess() {
    this.successMessage.set(null);

    // Re-enable form controls when clearing success message
    this.form.enable();
  }

  clearMessages() {
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  private loadDemoUsers() {
    this.api.getDemoUsers().subscribe({
      next: (response) => {
        this.demoUsers.set(response.demoUsers);
      },
      error: (error) => {
        // Fallback to empty array if API fails
        this.demoUsers.set([]);
      },
    });
  }

  ngOnDestroy(): void {
    // Destroy effect and complete subject to avoid leaks
    try {
      this.loginEffectRef?.destroy();
    } catch {}

    try {
      this.loginRequest$.complete();
    } catch {}
  }
}
