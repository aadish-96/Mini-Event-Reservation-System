import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

export interface EventDto {
  readonly id: number;
  readonly title: string;
  readonly startDate: string; // ISO date string (YYYY-MM-DD)
  readonly price: number;
  readonly seatsAvailable: number;
}

export interface CreateEventRequest {
  readonly title: string;
  readonly startDate: string; // ISO date string (YYYY-MM-DD)
  readonly price: number;
  readonly seatsAvailable: number;
}

export interface ReservationDto {
  readonly id: number;
  readonly eventId: number;
  readonly userName: string;
  readonly reservedOn: string;
}

export interface ReserveSeatRequest {
  readonly eventId: number;
  readonly userName: string;
}

export interface DemoUser {
  readonly userName: string;
  readonly password: string;
  readonly role: string;
  readonly allowedRoutes: string[];
  readonly displayName: string;
}

export interface DemoUsersResponse {
  readonly demoUsers: DemoUser[];
}

// Auth related DTOs
export interface LoginRequest {
  readonly userName: string;
  readonly password: string;
}

export interface LoginResponse {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly roles?: string[];
}

export interface RefreshRequest {
  readonly refreshToken: string;
}

export interface LogoutRequest {
  readonly refreshToken: string;
}

export interface LogoutResponse {
  readonly message: string;
}

export interface EventQuery {
  page?: number;
  pageSize?: number;
  searchTerm?: string;
}

export interface PagedResult<T> {
  readonly items: T[];
  readonly totalCount: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
  readonly hasPreviousPage: boolean;
  readonly hasNextPage: boolean;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  getEvents(query?: EventQuery) {
    const params = new URLSearchParams();
    if (query?.page) params.set('page', query.page.toString());
    if (query?.pageSize) params.set('pageSize', query.pageSize.toString());
    if (query?.searchTerm) params.set('searchTerm', query.searchTerm);

    const queryString = params.toString();
    const url = queryString
      ? `${this.baseUrl}/api/events?${queryString}`
      : `${this.baseUrl}/api/events`;

    return this.http.get<PagedResult<EventDto>>(url);
  }

  createEvent(payload: CreateEventRequest) {
    return this.http.post<EventDto>(`${this.baseUrl}/api/events`, payload);
  }

  reserveSeat(payload: ReserveSeatRequest) {
    return this.http.post<ReservationDto>(`${this.baseUrl}/api/reservations`, payload);
  }

  getDemoUsers() {
    return this.http.get<DemoUsersResponse>(`${this.baseUrl}/api/auth/demo-users`);
  }

  // Authentication endpoints centralized here so other services don't call HttpClient directly
  login(userName: string, password: string) {
    const payload: LoginRequest = { userName, password };
    return this.http.post<LoginResponse>(`${this.baseUrl}/api/auth/login`, payload);
  }

  refresh(refreshToken: string) {
    const payload: RefreshRequest = { refreshToken };
    return this.http.post<LoginResponse>(`${this.baseUrl}/api/auth/refresh`, payload);
  }

  logout(refreshToken: string) {
    const payload: LogoutRequest = { refreshToken };
    return this.http.post<LogoutResponse>(`${this.baseUrl}/api/auth/logout`, payload);
  }
}
