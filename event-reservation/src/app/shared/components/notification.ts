import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationMessage } from '../../services/notification.service';

@Component({
  selector: 'app-notification',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="notification" [ngClass]="'notification-' + notification().type" [@slideIn]>
      <div class="notification-content">
        <div class="notification-icon">
          @if (notification().type === 'error') {
          <span>⚠️</span>
          } @if (notification().type === 'warning') {
          <span>⚠️</span>
          } @if (notification().type === 'info') {
          <span>ℹ️</span>
          } @if (notification().type === 'success') {
          <span>✅</span>
          }
        </div>

        <div class="notification-text">
          <h4 class="notification-title">{{ notification().title }}</h4>
          <p class="notification-message">{{ notification().message }}</p>
        </div>

        <div class="notification-actions">
          @if (notification().action) {
          <button class="btn btn-sm btn-outline-primary" (click)="onActionClick()">
            {{ notification().action?.label }}
          </button>
          }
          <button class="btn btn-sm btn-outline-secondary ml-2" (click)="onDismiss()">✕</button>
        </div>
      </div>

      @if (notification().duration && notification().duration! > 0) {
      <div
        class="notification-progress"
        [style.animation-duration]="notification().duration! + 'ms'"
      ></div>
      }
    </div>
  `,
  styles: [
    `
      .notification {
        position: relative;
        margin-bottom: 1rem;
        padding: 1rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        max-width: 500px;
        min-width: 300px;
        background: white;
        border-left: 4px solid;
      }

      .notification-error {
        border-left-color: #dc3545;
        background-color: #f8d7da;
      }

      .notification-warning {
        border-left-color: #ffc107;
        background-color: #fff3cd;
      }

      .notification-info {
        border-left-color: #17a2b8;
        background-color: #d1ecf1;
      }

      .notification-success {
        border-left-color: #28a745;
        background-color: #d4edda;
      }

      .notification-content {
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
      }

      .notification-icon {
        font-size: 1.25rem;
        flex-shrink: 0;
        margin-top: 0.125rem;
      }

      .notification-text {
        flex: 1;
        min-width: 0;
      }

      .notification-title {
        margin: 0 0 0.25rem 0;
        font-size: 1rem;
        font-weight: 600;
        color: #333;
      }

      .notification-message {
        margin: 0;
        font-size: 0.875rem;
        color: #666;
        line-height: 1.4;
      }

      .notification-actions {
        display: flex;
        gap: 0.5rem;
        flex-shrink: 0;
      }

      .btn {
        padding: 0.25rem 0.75rem;
        border: 1px solid;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
        font-size: 0.875rem;
        transition: all 0.2s ease;
      }

      .btn-outline-primary {
        border-color: #007bff;
        color: #007bff;
      }

      .btn-outline-primary:hover {
        background-color: #007bff;
        color: white;
      }

      .btn-outline-secondary {
        border-color: #6c757d;
        color: #6c757d;
      }

      .btn-outline-secondary:hover {
        background-color: #6c757d;
        color: white;
      }

      .ml-2 {
        margin-left: 0.5rem;
      }

      .notification-progress {
        position: absolute;
        bottom: 0;
        left: 0;
        height: 3px;
        background-color: rgba(0, 0, 0, 0.2);
        animation: progress linear;
      }

      @keyframes progress {
        from {
          width: 100%;
        }
        to {
          width: 0%;
        }
      }

      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
    `,
  ],
  animations: [
    // Add Angular animations here if needed
  ],
})
export class NotificationComponent {
  notification = input.required<NotificationMessage>();
  dismiss = output<string>();
  action = output<() => void>();

  onDismiss(): void {
    const n = this.notification?.();
    if (n && n.id) {
      this.dismiss.emit(n.id);
    }
  }

  onActionClick(): void {
    const n = this.notification?.();
    const cb = n?.action?.callback;
    if (typeof cb === 'function') {
      // emit the callback function reference; container will call it safely
      this.action.emit(cb);
    }
  }
}
