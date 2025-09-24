import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface NotificationMessage {
  id: string;
  type: 'error' | 'warning' | 'info' | 'success';
  title: string;
  message: string;
  duration?: number; // Auto-dismiss after this many milliseconds
  action?: {
    label: string;
    callback: () => void;
  };
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly notificationsSubject = new BehaviorSubject<NotificationMessage[]>([]);
  public notifications$ = this.notificationsSubject.asObservable();

  private notificationIdCounter = 0;

  showNotification(notification: Omit<NotificationMessage, 'id'>): string {
    const id = `notification-${++this.notificationIdCounter}`;
    const fullNotification: NotificationMessage = {
      id,
      duration: 5000, // Default 5 seconds
      ...notification,
    };

    // Enqueue the notification asynchronously to avoid synchronous cascades
    // that may run in the same call stack (which can lock the main thread).
    setTimeout(() => {
      const currentNotifications = this.notificationsSubject.value;
      this.notificationsSubject.next([...currentNotifications, fullNotification]);

      // Auto-dismiss if duration is specified (start timer after enqueue)
      if (fullNotification.duration && fullNotification.duration > 0) {
        setTimeout(() => {
          this.dismissNotification(id);
        }, fullNotification.duration);
      }
    }, 0);

    return id;
  }

  showError(
    title: string,
    message: string,
    action?: { label: string; callback: () => void }
  ): string {
    return this.showNotification({
      type: 'error',
      title,
      message,
      duration: 0, // Don't auto-dismiss errors
      action,
    });
  }

  showWarning(
    title: string,
    message: string,
    action?: { label: string; callback: () => void }
  ): string {
    return this.showNotification({
      type: 'warning',
      title,
      message,
      duration: 8000, // 8 seconds for warnings
      action,
    });
  }

  showInfo(title: string, message: string): string {
    return this.showNotification({
      type: 'info',
      title,
      message,
      duration: 4000,
    });
  }

  showSuccess(title: string, message: string): string {
    return this.showNotification({
      type: 'success',
      title,
      message,
      duration: 3000,
    });
  }

  dismissNotification(id: string): void {
    const currentNotifications = this.notificationsSubject.value;
    const updatedNotifications = currentNotifications.filter((n) => n.id !== id);
    this.notificationsSubject.next(updatedNotifications);
  }

  dismissAll(): void {
    this.notificationsSubject.next([]);
  }

  // Convenience methods for common scenarios
  showSessionExpiredWarning(secondsRemaining: number, onExtend?: () => void): string {
    return this.showWarning(
      'Session Expiring Soon',
      `Your session will expire in ${secondsRemaining} seconds. Please save your work.`,
      onExtend
        ? {
            label: 'Extend Session',
            callback: onExtend,
          }
        : undefined
    );
  }

  showJwtError(message: string): string {
    return this.showError('Authentication Error', message, {
      label: 'Login Again',
      callback: () => {
        // This will be handled by the component that subscribes to this
      },
    });
  }

  showTokenRefreshFailed(): string {
    return this.showError(
      'Session Expired',
      'Your session has expired. Please log in again to continue.',
      {
        label: 'Go to Login',
        callback: () => {
          // This will be handled by the component that subscribes to this
        },
      }
    );
  }
}
