import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { NotificationService, NotificationMessage } from '../../services/notification.service';
import { AuthService } from '../../services/auth.service';
import { NotificationComponent } from './notification';

@Component({
  selector: 'app-notification-container',
  standalone: true,
  imports: [CommonModule, NotificationComponent],
  template: `
    <div class="notification-container">
      @for (notification of notifications; track notification.id) {
      <app-notification
        [notification]="notification"
        (dismiss)="onDismiss($event)"
        (action)="onAction($event)"
      ></app-notification>
      }
    </div>
  `,
  styles: [
    `
      .notification-container {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        max-width: 500px;
      }

      @media (max-width: 768px) {
        .notification-container {
          top: 10px;
          right: 10px;
          left: 10px;
          max-width: none;
        }
      }
    `,
  ],
})
export class NotificationContainerComponent implements OnInit, OnDestroy {
  notifications: NotificationMessage[] = [];

  // use a single composite subscription to manage all child subscriptions
  private subscriptions = new Subscription();

  constructor(private notificationService: NotificationService, private authService: AuthService) {}

  ngOnInit(): void {
    // Subscribe to notifications
    this.subscriptions.add(
      this.notificationService.notifications$.subscribe(
        (notifications) => (this.notifications = notifications)
      )
    );

    // Subscribe to JWT errors
    this.subscriptions.add(
      this.authService.jwtError$.subscribe((error) => {
        if (error) {
          this.notificationService.showJwtError(error);
        }
      })
    );

    // Subscribe to session expiry warnings
    this.subscriptions.add(
      this.authService.logoutWarning$.subscribe((secondsRemaining: number | null) => {
        if (secondsRemaining !== null) {
          this.notificationService.showSessionExpiredWarning(secondsRemaining, () =>
            this.authService.extendSession()
          );
        }
      })
    );

    // Subscribe to session expired notifications
    this.subscriptions.add(
      this.authService.sessionExpired$.subscribe((message) => {
        if (message) {
          this.notificationService.showTokenRefreshFailed();

          // Clear the error after showing notification
          this.authService.clearSessionExpired();
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  onDismiss(notificationId: string): void {
    this.notificationService.dismissNotification(notificationId);
  }

  onAction(callback: () => void): void {
    try {
      callback?.();
    } catch (e) {
      // swallow action errors to avoid breaking the container
      console.error('Notification action failed', e);
    }
  }

  trackByNotification(_: number, item: NotificationMessage) {
    return item.id;
  }
}
