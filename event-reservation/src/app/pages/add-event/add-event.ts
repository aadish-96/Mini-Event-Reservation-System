import { Component, inject, signal, effect, OnDestroy, EffectRef, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { Router } from '@angular/router';
import { HttpStatusCode } from '@angular/common/http';
import { catchError, of, switchMap, Subject } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { DatePickerComponent } from '../../shared/components/date-picker';

@Component({
  selector: 'app-add-event',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePickerComponent],
  templateUrl: './add-event.html',
  styleUrl: './add-event.scss',
})
export class AddEventComponent implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  // Component state using signals
  errorMessage = signal<string | null>(null);
  isLoading = signal(false);

  // HTTP request trigger subject
  private createEventRequest$ = new Subject<{
    title: string;
    startDate: string;
    price: number;
    seatsAvailable: number;
  }>();

  // Convert HTTP call to signal
  createEventResult = toSignal(
    this.createEventRequest$.pipe(
      switchMap((request) =>
        this.api.createEvent(request).pipe(
          catchError((error) => {
            this.handleCreateEventError(error);
            return of(null);
          })
        )
      )
    ),
    { initialValue: null }
  );

  // Keep a reference to the effect for teardown
  private createEventEffectRef?: EffectRef;

  // Effect to handle result
  constructor() {
    this.createEventEffectRef = effect(() => {
      const result = this.createEventResult();
      if (result) {
        this.isLoading.set(false);
        this.router.navigate(['/']);
      }
    });
  }

  form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(2)]],
    startDate: ['', [Validators.required]],
    price: ['0', [Validators.required, Validators.min(0)]],
    seatsAvailable: ['0', [Validators.required, Validators.min(0)]],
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
    this.errorMessage.set(null);

    const { title, startDate, price, seatsAvailable } = this.form.getRawValue();

    // Clean the formatted values for API submission
    const cleanPrice = price?.toString().replace(/,/g, '') || '0';
    const cleanSeats = seatsAvailable?.toString().replace(/,/g, '') || '0';

    // Trigger the HTTP request via subject
    this.createEventRequest$.next({
      title: title!,
      startDate: startDate!, // Send as YYYY-MM-DD format for DateOnly
      price: Number(cleanPrice),
      seatsAvailable: Number(cleanSeats),
    });
  }

  private handleCreateEventError(error: any) {
    this.isLoading.set(false);

    if (error?.status === HttpStatusCode.Unauthorized) {
      this.errorMessage.set('You are not authorized to create events. Please log in as an admin.');
    } else if (error?.status === HttpStatusCode.BadRequest) {
      this.errorMessage.set(error?.error || 'Invalid event data. Please check your input.');
    } else if (error?.status === 0) {
      this.errorMessage.set(
        'Unable to connect to the server. Please check your internet connection.'
      );
    } else if (error?.status >= HttpStatusCode.InternalServerError) {
      this.errorMessage.set('Server error occurred. Please try again later.');
    } else {
      this.errorMessage.set('Failed to create event. Please try again.');
    }
  }

  private markFormGroupTouched() {
    Object.keys(this.form.controls).forEach((key) => {
      const control = this.form.get(key);
      control?.markAsTouched();
    });
  }

  clearError() {
    this.errorMessage.set(null);
  }

  cancel() {
    this.router.navigate(['/events']);
  }

  // Handle price input focus - clear if it's just "0"
  onPriceFocus() {
    const priceControl = this.form.get('price');
    if (priceControl?.value === '0') {
      priceControl.setValue('');
    }
  }

  // Handle seats input focus - clear if it's just "0"
  onSeatsFocus() {
    const seatsControl = this.form.get('seatsAvailable');
    if (seatsControl?.value === '0') {
      seatsControl.setValue('');
    }
  }

  // Handle price input with comma formatting
  onPriceInput(event: any) {
    const input = event.target;
    let value = input.value.replace(/[^\d.]/g, ''); // Remove non-numeric characters except decimal point

    // Handle decimal places (max 2)
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    if (parts[1] && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // Add comma formatting for the integer part
    if (parts[0]) {
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      value = parts.join('.');
    }

    input.value = value;
    this.form.get('price')?.setValue(value);
  }

  // Handle seats input with comma formatting
  onSeatsInput(event: any) {
    const input = event.target;
    let value = input.value.replace(/[^\d]/g, ''); // Remove non-numeric characters

    // Add comma formatting
    if (value) {
      value = value.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    input.value = value;
    this.form.get('seatsAvailable')?.setValue(value);
  }

  ngOnDestroy(): void {
    try {
      this.createEventEffectRef?.destroy();
    } catch (err: unknown) {
      // ignore
    }

    try {
      this.createEventRequest$.complete();
    } catch (err: unknown) {
      // ignore
    }
  }
}
