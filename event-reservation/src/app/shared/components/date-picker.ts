import {
  Component,
  input,
  output,
  signal,
  forwardRef,
  OnInit,
  OnDestroy,
  effect,
  EffectRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [CommonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatePickerComponent),
      multi: true,
    },
  ],
  template: `
    <div class="position-relative">
      <input
        type="text"
        class="form-control"
        [class.pe-5]="!invalid()"
        [class.pe-4]="!!invalid()"
        [id]="inputId()"
        [value]="displayValue()"
        placeholder="DD-MM-YYYY"
        [disabled]="disabled()"
        [class.is-invalid]="!!invalid()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-describedby]="validationMessage() ? validationMessageId() : ''"
        [attr.aria-invalid]="!!invalid()"
        (input)="onInputChange($event)"
        (blur)="onBlur()"
        (keydown)="onKeyDown($event)"
        (focus)="onInputFocus()"
      />
      <button
        type="button"
        class="btn btn-link position-absolute top-50 end-0 translate-middle-y p-0 border-0 bg-transparent d-flex align-items-center justify-content-center"
        [disabled]="disabled()"
        (click)="toggleCalendarPopup()"
        [attr.aria-label]="'Open date picker'"
        style="z-index: 10; width:34px; height:34px; margin-right:4px;"
      >
        <i class="bi bi-calendar3 text-muted" style="font-size: 1.1rem;"></i>
      </button>
      @if (isCalendarOpen()) {
      <div
        class="position-absolute shadow-lg border rounded-3 p-3 bg-white"
        style="z-index: 1000; left: 0; top: calc(100% + 8px); width: 300px; box-shadow: 0 10px 25px rgba(0,0,0,0.1);"
      >
        <!-- Header with month navigation -->
        <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
          <button
            class="btn btn-sm btn-outline-secondary border-0 rounded-circle d-flex align-items-center justify-content-center"
            type="button"
            (click)="prevCalendarMonth()"
            style="width: 32px; height: 32px;"
          >
            <i class="bi bi-chevron-left" style="font-size: 0.8rem;"></i>
          </button>
          <div class="fw-semibold text-dark fs-6">
            {{ calendarMonth().toLocaleString(undefined, { month: 'long', year: 'numeric' }) }}
          </div>
          <button
            class="btn btn-sm btn-outline-secondary border-0 rounded-circle d-flex align-items-center justify-content-center"
            type="button"
            (click)="nextCalendarMonth()"
            style="width: 32px; height: 32px;"
          >
            <i class="bi bi-chevron-right" style="font-size: 0.8rem;"></i>
          </button>
        </div>

        <!-- Day headers -->
        <div class="d-flex mb-2">
          @for (day of ['Su','Mo','Tu','We','Th','Fr','Sa']; track day) {
          <div
            class="text-center text-muted small fw-medium"
            style="width: 36px; line-height: 24px;"
          >
            {{ day }}
          </div>
          }
        </div>

        <!-- Calendar grid -->
        <div class="d-flex flex-wrap">
          @for (d of calendarGrid(); track formatDateForStoragePublic(d)) {
          <button
            type="button"
            class="btn btn-sm border-0 rounded-2 d-flex align-items-center justify-content-center"
            style="width:36px; height:36px; margin: 1px;"
            [class.text-muted]="d.getMonth() !== calendarMonth().getMonth()"
            [class.text-dark]="d.getMonth() === calendarMonth().getMonth()"
            [class.bg-light]="d.getMonth() === calendarMonth().getMonth()"
            [class.bg-white]="d.getMonth() !== calendarMonth().getMonth()"
            [class.fw-semibold]="d.getMonth() === calendarMonth().getMonth()"
            [class.fw-normal]="d.getMonth() !== calendarMonth().getMonth()"
            [style.background-color]="isSelectedDate(d) ? '#0d6efd' : ''"
            [style.color]="isSelectedDate(d) ? 'white' : ''"
            (click)="selectDateFromCalendar(formatDateForStoragePublic(d))"
            (mouseenter)="onDateHover($event, true)"
            (mouseleave)="onDateHover($event, false)"
          >
            {{ d.getDate() }}
          </button>
          }
        </div>
      </div>
      }
    </div>
  `,
})
export class DatePickerComponent implements ControlValueAccessor, OnInit, OnDestroy {
  // Signal-based inputs
  inputId = input<string>('');
  invalid = input<boolean | undefined>(false);
  ariaLabel = input<string>('Select date');
  validationMessage = input<string>('');
  defaultToToday = input<boolean>(false);

  // Signal-based outputs
  valueChange = output<string>();

  // Signal-based internal state
  value = signal<string>('');
  displayValue = signal<string>('');
  disabled = signal<boolean>(false);
  private destroyEffect?: EffectRef;
  // Calendar popup state
  isCalendarOpen = signal<boolean>(false);
  // Current calendar view month (Date set to 1st of month)
  calendarView = signal<string>('');

  // ControlValueAccessor implementation
  private onChange = (_: string) => {};
  private onTouched = () => {};

  validationMessageId = signal<string>('');

  ngOnInit(): void {
    const id = this.inputId() || 'date-picker-' + Math.random().toString(36).substring(2, 11);
    this.validationMessageId.set(id + '-validation');

    const currentValue = this.value();
    this.displayValue.set(this.formatDateForDisplay(currentValue));

    this.destroyEffect = effect(() => {
      const currentValue = this.value();

      if (!currentValue && this.defaultToToday()) {
        const today = this.formatDateForStorage(new Date());
        const todayDisplay = this.formatDateForDisplay(new Date());
        this.value.set(today);
        this.displayValue.set(todayDisplay);
        this.onChange(today);
      }
    });

    // initialize calendar view from current value
    this.calendarView.set(this.value() || '');
  }

  ngOnDestroy(): void {
    if (this.destroyEffect) {
      this.destroyEffect.destroy();
    }
  }

  onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const formattedInput = this.formatInputAsUserTypes(target.value);
    target.value = formattedInput;

    const storageValue = this.convertDisplayToStorage(formattedInput);
    this.value.set(storageValue);
    this.displayValue.set(formattedInput);
    this.onChange(storageValue);
    this.valueChange.emit(storageValue);
  }

  onKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLInputElement;
    const key = event.key;

    if (
      [
        'Backspace',
        'Delete',
        'Tab',
        'Escape',
        'Enter',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
      ].includes(key)
    )
      return;
    if (!/[\d-]/.test(key)) {
      event.preventDefault();
      return;
    }

    const cursorPosition = target.selectionStart || 0;
    if (key === '-' && (cursorPosition === 2 || cursorPosition === 5)) return;

    if (/\d/.test(key)) {
      const currentValue = target.value;
      if (cursorPosition === 2 && currentValue.length === 2) {
        target.value = currentValue + '-';
        target.setSelectionRange(3, 3);
      } else if (cursorPosition === 5 && currentValue.length === 5) {
        target.value = currentValue + '-';
        target.setSelectionRange(6, 6);
      }
    }
  }

  onBlur(): void {
    this.onTouched();
  }

  writeValue(value: string | null | undefined): void {
    const val = value || '';
    const storageValue = this.formatDateForStorage(val);
    this.value.set(storageValue);
    this.displayValue.set(this.formatDateForDisplay(val));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  private formatDateForStorage(dateValue: string | Date): string {
    if (!dateValue) return '';

    if (typeof dateValue === 'string') {
      if (dateValue === '') return '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return dateValue;
      if (/^\d{2}-\d{2}-\d{4}$/.test(dateValue)) {
        const [day, month, year] = dateValue.split('-');
        return `${year}-${month}-${day}`;
      }
    }

    const date = typeof dateValue === 'string' ? new Date(dateValue) : dateValue;
    if (isNaN(date.getTime())) {
      console.warn('Invalid date format provided to SimpleDatePickerComponent:', dateValue);
      return '';
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private formatDateForDisplay(dateValue: string | Date): string {
    if (!dateValue) return '';

    let date: Date;
    if (typeof dateValue === 'string') {
      if (dateValue === '') return '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        const [year, month, day] = dateValue.split('-');
        date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      } else {
        date = new Date(dateValue);
      }
      if (isNaN(date.getTime())) {
        console.warn('Invalid date format for display:', dateValue);
        return '';
      }
    } else {
      date = dateValue;
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${day}-${month}-${year}`;
  }

  private formatInputAsUserTypes(inputValue: string): string {
    const digits = inputValue.replace(/\D/g, '').substring(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.substring(0, 2)}-${digits.substring(2)}`;
    return `${digits.substring(0, 2)}-${digits.substring(2, 4)}-${digits.substring(4)}`;
  }

  private convertDisplayToStorage(displayValue: string): string {
    if (!displayValue || !/^\d{2}-\d{2}-\d{4}$/.test(displayValue)) return '';

    const [day, month, year] = displayValue.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));

    if (
      isNaN(date.getTime()) ||
      date.getDate() !== parseInt(day) ||
      date.getMonth() !== parseInt(month) - 1 ||
      date.getFullYear() !== parseInt(year)
    ) {
      return '';
    }

    return `${year}-${month}-${day}`;
  }

  onInputFocus(): void {
    // Optional: Add focus handling if needed
  }
  // Toggle the inline calendar popup (or fallback to native picker if desired)
  toggleCalendarPopup(): void {
    if (this.disabled()) return;
    this.isCalendarOpen.set(!this.isCalendarOpen());

    // If opening, initialize calendarView to current value or today
    if (this.isCalendarOpen()) {
      const current = this.value();
      if (current) {
        this.calendarView.set(current);
      } else {
        this.calendarView.set(this.formatDateForStorage(new Date()));
      }
    }
  }

  // Select a date from the inline calendar (accepts yyyy-mm-dd storage format)
  selectDateFromCalendar(storageDate: string): void {
    this.value.set(storageDate);
    this.displayValue.set(this.formatDateForDisplay(storageDate));
    this.onChange(storageDate);
    this.valueChange.emit(storageDate);
    this.isCalendarOpen.set(false);
  }

  // Public wrapper for use in template bindings
  formatDateForStoragePublic(dateValue: string | Date): string {
    return this.formatDateForStorage(dateValue);
  }

  // Simple helpers for calendar navigation
  calendarMonth(): Date {
    const val = this.calendarView();
    if (!val) return new Date();
    const [y, m] = val.split('-');
    return new Date(Number(y), Number(m) - 1, 1);
  }

  prevCalendarMonth(): void {
    const d = this.calendarMonth();
    d.setMonth(d.getMonth() - 1);
    this.calendarView.set(this.formatDateForStorage(d));
  }

  nextCalendarMonth(): void {
    const d = this.calendarMonth();
    d.setMonth(d.getMonth() + 1);
    this.calendarView.set(this.formatDateForStorage(d));
  }

  // Generates array of Date objects for visible month grid (6 weeks)
  calendarGrid(): Date[] {
    const month = this.calendarMonth();
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
    const startDay = firstDay.getDay();
    const gridStart = new Date(firstDay);
    gridStart.setDate(firstDay.getDate() - startDay);

    const dates: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      dates.push(d);
    }
    return dates;
  }

  // Check if a date is the currently selected date
  isSelectedDate(date: Date): boolean {
    const currentValue = this.value();
    if (!currentValue) return false;
    const dateStr = this.formatDateForStorage(date);
    return dateStr === currentValue;
  }

  // Handle date hover effects
  onDateHover(event: Event, isHover: boolean): void {
    const target = event.target as HTMLElement;
    if (isHover && !this.isSelectedDate(new Date(target.textContent || ''))) {
      target.style.backgroundColor = '#f8f9fa';
      target.style.transform = 'scale(1.05)';
      target.style.transition = 'all 0.2s ease';
    } else if (!isHover && !this.isSelectedDate(new Date(target.textContent || ''))) {
      target.style.backgroundColor = '';
      target.style.transform = 'scale(1)';
    }
  }
}
