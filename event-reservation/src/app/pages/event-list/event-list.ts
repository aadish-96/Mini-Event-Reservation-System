import { Component, inject, signal, effect, OnDestroy, EffectRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService, EventDto, EventQuery, PagedResult } from '../../services/api.service';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { HttpStatusCode } from '@angular/common/http';
import {
  catchError,
  of,
  switchMap,
  Subject,
  debounceTime,
  distinctUntilChanged,
  takeUntil,
} from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-event-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './event-list.html',
  styleUrl: './event-list.scss',
})
export class EventListComponent implements OnDestroy {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  // Component state using signals
  events = signal<EventDto[]>([]);
  errorMessage = signal<string | null>(null);
  isLoading = signal(false);
  isReserving = signal(false);
  pagedResult = signal<PagedResult<EventDto> | null>(null);

  // Pagination state
  currentPage = signal(1);
  pageSize = signal(5);
  searchTerm = signal('');
  Math = Math;

  // Individual forms for each event row
  private reservationForms = new Map<number, any>();

  // Filter form
  filterForm = this.fb.group({
    searchTerm: [''],
  });

  // HTTP request trigger subjects
  private loadEventsTrigger$ = new Subject<boolean>();
  private reservationRequest$ = new Subject<{ eventId: number; userName: string }>();
  // Internal destroy notifier
  private readonly destroy$ = new Subject<void>();

  // Keep references to created effects so we can destroy them
  private eventsEffectRef?: EffectRef;
  private reservationEffectRef?: EffectRef;

  // Convert HTTP calls to signals
  eventsResult = toSignal(
    this.loadEventsTrigger$.pipe(
      switchMap((trigger) =>
        trigger
          ? this.api.getEvents(this.buildQuery()).pipe(
              catchError((error) => {
                this.handleLoadEventsError(error);
                return of({
                  items: [],
                  totalCount: 0,
                  page: 1,
                  pageSize: 10,
                  totalPages: 0,
                  hasPreviousPage: false,
                  hasNextPage: false,
                });
              })
            )
          : of({
              items: [],
              totalCount: 0,
              page: 1,
              pageSize: 10,
              totalPages: 0,
              hasPreviousPage: false,
              hasNextPage: false,
            })
      )
    ),
    {
      initialValue: {
        items: [],
        totalCount: 0,
        page: 1,
        pageSize: 10,
        totalPages: 0,
        hasPreviousPage: false,
        hasNextPage: false,
      },
    }
  );

  reservationResult = toSignal(
    this.reservationRequest$.pipe(
      switchMap((request) =>
        this.api.reserveSeat(request).pipe(
          catchError((error) => {
            this.handleReservationError(error);
            return of(null);
          })
        )
      )
    ),
    { initialValue: null }
  );

  // Effects to handle results
  constructor() {
    // Capture effect refs so they can be destroyed later
    this.eventsEffectRef = effect(() => {
      const result = this.eventsResult();
      if (result && result.items && Array.isArray(result.items)) {
        this.events.set(result.items);
        this.pagedResult.set(result);
      }

      // Always clear loading when eventsResult produces a value
      this.isLoading.set(false);
    });

    this.reservationEffectRef = effect(() => {
      const result = this.reservationResult();
      // When reservationResult emits a non-null result, update UI
      if (result) {
        this.isReserving.set(false);
        // Reset the specific form for the event that was reserved
        const form = this.getReservationForm(result.eventId);
        form?.reset();
        
        // Optimistic update: decrease seat count immediately without API call
        this.events.update(events => 
          events.map(event => 
            event.id === result.eventId 
              ? { ...event, seatsAvailable: Math.max(0, event.seatsAvailable - 1) }
              : event
          )
        );
        
        // Update paged result as well to keep data consistent
        this.pagedResult.update(pagedResult => {
          if (!pagedResult) return pagedResult;
          return {
            ...pagedResult,
            items: pagedResult.items.map(event => 
              event.id === result.eventId 
                ? { ...event, seatsAvailable: Math.max(0, event.seatsAvailable - 1) }
                : event
            )
          };
        });
      }
    });
  }

  ngOnInit() {
    this.loadEvents();
    this.setupFilterForm();
  }

  ngOnDestroy(): void {
    // Stop any ongoing subscriptions
    this.destroy$.next();
    this.destroy$.complete();

    // Complete Subjects used to trigger requests
    try {
      this.loadEventsTrigger$.complete();
    } catch {}
    try {
      this.reservationRequest$.complete();
    } catch {}

    // Destroy effects
    try {
      this.eventsEffectRef?.destroy();
    } catch {}
    try {
      this.reservationEffectRef?.destroy();
    } catch {}
  }

  private loadEvents() {
    // Prevent multiple simultaneous API calls
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    // Trigger the HTTP request via subject
    this.loadEventsTrigger$.next(true);
  }

  reserve(e: EventDto) {
    const form = this.getReservationForm(e.id);

    if (form?.invalid) {
      this.markFormGroupTouched(form);
      return;
    }

    // Prevent multiple submissions
    if (this.isReserving()) {
      return;
    }

    this.isReserving.set(true);
    this.errorMessage.set(null);

    const userName = form?.get('userName')?.value!;

    // Trigger the HTTP request via subject
    this.reservationRequest$.next({ eventId: e.id, userName });
  }

  private markFormGroupTouched(form: any) {
    Object.keys(form.controls).forEach((key) => {
      const control = form.get(key);
      control?.markAsTouched();
    });
  }

  private handleLoadEventsError(error: any) {
    this.isLoading.set(false);

    if (error?.status === HttpStatusCode.Unauthorized) {
      this.errorMessage.set('You are not authorized to view events. Please log in.');
    } else if (error?.status === 0) {
      this.errorMessage.set(
        'Unable to connect to the server. Please check your internet connection.'
      );
    } else if (error?.status >= HttpStatusCode.InternalServerError) {
      this.errorMessage.set('Server error occurred. Please try again later.');
    } else {
      this.errorMessage.set('Failed to load events. Please try again.');
    }
  }

  private handleReservationError(error: any) {
    this.isReserving.set(false);

    if (error?.status === HttpStatusCode.BadRequest) {
      this.errorMessage.set(error?.error || 'Invalid reservation data. Please check your input.');
    } else if (error?.status === HttpStatusCode.Unauthorized) {
      this.errorMessage.set('You are not authorized to make reservations. Please log in.');
    } else if (error?.status === 0) {
      this.errorMessage.set(
        'Unable to connect to the server. Please check your internet connection.'
      );
    } else if (error?.status >= HttpStatusCode.InternalServerError) {
      this.errorMessage.set('Server error occurred. Please try again later.');
    } else {
      this.errorMessage.set('Reservation failed. Please try again.');
    }
  }

  clearError() {
    this.errorMessage.set(null);
  }

  get canAddEvent(): boolean {
    return this.auth.hasRouteAccess('/add-event');
  }

  // Get or create form for a specific event
  getReservationForm(eventId: number) {
    if (!this.reservationForms.has(eventId)) {
      this.reservationForms.set(
        eventId,
        this.fb.group({
          userName: ['', [Validators.required, Validators.minLength(2)]],
        })
      );
    }
    return this.reservationForms.get(eventId);
  }

  // Check if a specific event's form is invalid
  isFormInvalid(eventId: number): boolean {
    const form = this.getReservationForm(eventId);
    return form?.get('userName')?.invalid || false;
  }

  // Check if a specific event's form is touched
  isFormTouched(eventId: number): boolean {
    const form = this.getReservationForm(eventId);
    return form?.get('userName')?.touched || false;
  }

  // Build query object for API call
  private buildQuery(): EventQuery {
    return {
      page: this.currentPage(),
      pageSize: this.pageSize(),
      searchTerm: this.searchTerm() || undefined,
    };
  }

  // Setup filter form with debounced search
  private setupFilterForm() {
    // Debounced search
    this.filterForm
      .get('searchTerm')
      ?.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((value) => {
        this.searchTerm.set(value || '');
        this.currentPage.set(1); // Reset to first page
        this.loadEvents();
      });
  }

  // Pagination methods
  goToPage(page: number) {
    if (page >= 1 && page <= (this.pagedResult()?.totalPages || 1)) {
      this.currentPage.set(page);
      this.loadEvents();
    }
  }

  previousPage() {
    if (this.pagedResult()?.hasPreviousPage) {
      this.goToPage(this.currentPage() - 1);
    }
  }

  nextPage() {
    if (this.pagedResult()?.hasNextPage) {
      this.goToPage(this.currentPage() + 1);
    }
  }

  // Clear search only
  clearSearch() {
    this.filterForm.patchValue({
      searchTerm: '',
    });
    this.searchTerm.set('');
    this.currentPage.set(1);
    this.loadEvents();
  }

  // Clear all filters
  clearFilters() {
    this.filterForm.patchValue({
      searchTerm: '',
    });
    this.searchTerm.set('');
    this.currentPage.set(1);
    this.loadEvents();
  }

  // Get page numbers for pagination display
  getPageNumbers(): number[] {
    const result = this.pagedResult();
    if (!result || result.totalPages <= 1) return [];

    const currentPage = result.page;
    const totalPages = result.totalPages;
    const pages: number[] = [];

    // Show up to 5 pages around current page
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }
}
