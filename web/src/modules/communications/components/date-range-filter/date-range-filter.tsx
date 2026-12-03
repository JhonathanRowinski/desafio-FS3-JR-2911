import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useId, useState } from 'react';
import type { RefObject } from 'react';
import { DayPicker } from 'react-day-picker';
import type { ChevronProps, DateRange as CalendarRange } from 'react-day-picker';
import { ptBR } from 'react-day-picker/locale';
import 'react-day-picker/style.css';

import styles from './date-range-filter.module.scss';

/** Applied interval expressed as civil dates for the page's filters. */
export interface DateRange {
  /** First day included in the filter, as yyyy-MM-dd. */
  startDate: string;
  /** Last day included in the filter, as yyyy-MM-dd. */
  endDate: string;
}

/** Connects the calendar's draft selection to the interval applied by the page. */
interface DateRangeFilterProps {
  /** Applied interval, or null when the page has no date filter. */
  value: DateRange | null;
  /** Applies a completed interval or clears the date filter with null. */
  onChange: (value: DateRange | null) => void;
  /** Indicates whether the page has chosen the calendar as the active dropdown. */
  isOpen: boolean;
  /** Requests visibility changes without opening another filter simultaneously. */
  onOpenChange: (isOpen: boolean) => void;
  /** Lets the page restore focus when it dismisses the calendar with Escape. */
  triggerRef: RefObject<HTMLButtonElement | null>;
}

const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const monthNameFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long' });

/**
 * Preserves the local calendar day in the value sent to the page.
 * @param date Day selected in DayPicker.
 * @returns The selected date in yyyy-MM-dd format, with no time or offset.
 */
function formatCivilDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/** Converts an applied civil date to a local Date for DayPicker's selection model. */
function parseCivilDate(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

/** Formats the applied date using the short Brazilian order shown in the trigger. */
function formatDisplayDate(value: string): string {
  return value.split('-').reverse().join('/');
}

/** Displays a Portuguese month caption using the calendar's visual convention. */
function formatMonthCaption(date: Date): string {
  const monthName = monthNameFormatter.format(date);

  return `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} ${date.getFullYear()}`;
}

/** Uses the project's icons inside DayPicker's native navigation buttons. */
function CalendarChevron({ orientation }: ChevronProps) {
  const Icon = orientation === 'left' ? ChevronLeft : ChevronRight;

  return <Icon size={16} aria-hidden="true" />;
}

/** Collects a two-click interval while preserving the page's last applied dates. */
export function DateRangeFilter({
  value,
  onChange,
  isOpen,
  onOpenChange,
  triggerRef,
}: DateRangeFilterProps) {
  const panelId = useId();

  /** Holds the first click until the second click completes the current selection. */
  const [draftStart, setDraftStart] = useState<Date | null>(null);

  const appliedRange = value
    ? { from: parseCivilDate(value.startDate), to: parseCivilDate(value.endDate) }
    : undefined;
  const selectedRange = draftStart ? { from: draftStart, to: undefined } : appliedRange;
  const rangeLabel = value
    ? `${formatDisplayDate(value.startDate)} - ${formatDisplayDate(value.endDate)}`
    : 'Data inicial - Data final';

  /** Starts a fresh draft on every open, including after dismissal from outside the calendar. */
  function toggleCalendar(): void {
    if (!isOpen) {
      setDraftStart(null);
    }

    onOpenChange(!isOpen);
  }

  /**
   * Uses two explicit day activations even for a same-day interval.
   * @param _range DayPicker's default range, which can complete on the first click.
   * @param date Day activated by mouse or keyboard.
   */
  function handleSelection(_range: CalendarRange | undefined, date: Date): void {
    if (!draftStart) {
      setDraftStart(date);
      return;
    }

    const earlier = date < draftStart ? date : draftStart;
    const later = date < draftStart ? draftStart : date;
    const startDate = formatCivilDate(earlier);
    const endDate = formatCivilDate(later);

    setDraftStart(null);

    if (value?.startDate !== startDate || value.endDate !== endDate) {
      onChange({ startDate, endDate });
    }
  }

  /** Clears the dates independently of the button that opens and closes the calendar. */
  function clearRange(): void {
    setDraftStart(null);
    onChange(null);
    triggerRef.current?.focus();
  }

  return (
    <>
      <div className={`input filter-control ${styles.control}`}>
        <button
          type="button"
          className={styles.trigger}
          ref={triggerRef}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={isOpen ? panelId : undefined}
          title={value ? rangeLabel : undefined}
          onClick={toggleCalendar}
        >
          <Calendar size={16} aria-hidden="true" />
          <span className={value ? undefined : 'filter-placeholder'}>
            {rangeLabel}
          </span>
        </button>
        {(value || (isOpen && draftStart)) && (
          <button
            type="button"
            className="filter-icon-button"
            aria-label="Limpar intervalo de datas"
            onClick={clearRange}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          id={panelId}
          className={`filter-popup ${styles.calendar}`}
          role="dialog"
          aria-label="Selecionar intervalo de datas"
        >
          <DayPicker
            className={styles.picker}
            mode="range"
            locale={ptBR}
            weekStartsOn={0}
            numberOfMonths={2}
            showOutsideDays
            defaultMonth={appliedRange?.from}
            selected={selectedRange}
            onSelect={handleSelection}
            autoFocus
            components={{ Chevron: CalendarChevron }}
            labels={{
              labelPrevious: () => 'Mês anterior',
              labelNext: () => 'Próximo mês',
            }}
            formatters={{
              formatCaption: formatMonthCaption,
              formatWeekdayName: (date) => weekdays[date.getDay()],
            }}
          />
        </div>
      )}
    </>
  );
}
