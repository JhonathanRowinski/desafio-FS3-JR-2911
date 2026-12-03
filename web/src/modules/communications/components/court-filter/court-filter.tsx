import { ChevronsUpDown } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, RefObject } from 'react';

import styles from './court-filter.module.scss';

/** Court acronyms seeded by the API from dados/tribunais.json. */
const courtOptions = [
  null, 'TJMG', 'TJMS', 'TJPR', 'TJRJ', 'TJRS', 'TJSP', 'TRF1', 'TRF3', 'TRF4', 'TRT2',
];

/** Selection and disclosure state coordinated by the communications page. */
interface CourtFilterProps {
  /** Applied court acronym, or null when all courts are included. */
  value: string | null;
  /** Applies a different court or clears the filter with null. */
  onChange: (value: string | null) => void;
  /** Indicates whether the page has chosen this filter as the active dropdown. */
  isOpen: boolean;
  /** Requests visibility changes without opening another filter simultaneously. */
  onOpenChange: (isOpen: boolean) => void;
  /** Lets the page restore focus when it dismisses the dropdown with Escape. */
  triggerRef: RefObject<HTMLButtonElement | null>;
}

/** Offers a single court selection using the same options as the backend seed. */
export function CourtFilter({ value, onChange, isOpen, onOpenChange, triggerRef }: CourtFilterProps) {
  const listId = useId();
  const selectedIndex = courtOptions.indexOf(value);

  /** Stores the native options so arrow keys can move focus through the list. */
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  /** Places focus on the applied option when the dropdown opens. */
  useEffect(() => {
    if (isOpen) {
      optionRefs.current[Math.max(0, selectedIndex)]?.focus();
    }
  }, [isOpen, selectedIndex]);

  /**
   * Supports arrow-key entry while retaining native Enter and Space activation.
   * @param event Keyboard event originating from the court trigger.
   */
  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();

      if (isOpen) {
        optionRefs.current[Math.max(0, selectedIndex)]?.focus();
      } else {
        onOpenChange(true);
      }
    }
  }

  /**
   * Moves focus without changing the selection until an option is activated.
   * @param event Keyboard event originating from an option in the listbox.
   */
  function handleOptionKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const currentIndex = optionRefs.current.findIndex((option) => option === event.target);
    const lastIndex = courtOptions.length - 1;
    let nextIndex: number;

    switch (event.key) {
      case 'ArrowDown':
        nextIndex = Math.min(currentIndex + 1, lastIndex);
        break;
      case 'ArrowUp':
        nextIndex = Math.max(currentIndex - 1, 0);
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = lastIndex;
        break;
      default:
        return;
    }

    event.preventDefault();
    optionRefs.current[nextIndex]?.focus();
  }

  /**
   * Closes the dropdown after activation and emits only a changed selection.
   * @param option Selected court acronym, or null for all courts.
   */
  function selectCourt(option: string | null): void {
    if (option !== value) {
      onChange(option);
    }

    onOpenChange(false);
    triggerRef.current?.focus();
  }

  return (
    <>
      <button
        type="button"
        className={`input filter-control ${styles.trigger}`}
        ref={triggerRef}
        aria-label={value ? `Tribunal: ${value}` : 'Selecione um tribunal'}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        onClick={() => onOpenChange(!isOpen)}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className={value ? undefined : 'filter-placeholder'}>
          {value ?? 'Selecione um tribunal'}
        </span>
        <ChevronsUpDown size={14} aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          id={listId}
          className={`filter-popup ${styles.list}`}
          role="listbox"
          aria-label="Tribunais"
          onKeyDown={handleOptionKeyDown}
        >
          {courtOptions.map((option, index) => (
            <button
              key={option ?? 'all'}
              type="button"
              className={styles.option}
              ref={(element) => { optionRefs.current[index] = element; }}
              role="option"
              aria-selected={option === value}
              tabIndex={-1}
              onClick={() => selectCourt(option)}
            >
              {option ?? 'Todos os tribunais'}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
