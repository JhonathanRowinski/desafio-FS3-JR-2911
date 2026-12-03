import { Search, X } from 'lucide-react';
import { useId, useState } from 'react';
import type { SubmitEvent } from 'react';

import { isValidCnj } from '../../../../shared/utils/cnj.validator';
import styles from './process-number-filter.module.scss';

/** Connects explicit process number searches to the page's applied filters. */
interface ProcessNumberFilterProps {
  /** Process number already applied, or null when the page has no process filter. */
  value: string | null;
  /** Applies a validated number or clears the process filter with null. */
  onChange: (value: string | null) => void;
}

/** Validates the draft CNJ number only when the user requests a search. */
export function ProcessNumberFilter({ value, onChange }: ProcessNumberFilterProps) {
  const errorId = useId();

  /** Keeps unsubmitted edits separate from the number currently applied by the page. */
  const [draft, setDraft] = useState(value ?? '');

  /** Associates the validation message with the field after an invalid search. */
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /** Removes both the draft and the applied filter through the same clear action. */
  function clearSearch(): void {
    setDraft('');
    setErrorMessage(null);
    onChange(null);
  }

  /**
   * Applies a valid CNJ number to the page and leaves any prior filter intact on failure.
   * @param event Native form submission from the search button or the Enter key.
   */
  function handleSearch(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();

    const processNumber = draft.trim();

    if (!processNumber) {
      clearSearch();
      return;
    }

    if (!isValidCnj(processNumber)) {
      setErrorMessage('Informe um número de processo válido.');
      return;
    }

    setErrorMessage(null);
    onChange(processNumber);
  }

  return (
    <form className={styles.search} onSubmit={handleSearch} role="search" noValidate>
      <div className={`input filter-control ${styles.control}`} data-invalid={Boolean(errorMessage)}>
        <button type="submit" className="filter-icon-button" aria-label="Buscar processo">
          <Search size={16} aria-hidden="true" />
        </button>
        <input
          type="text"
          name="processNumber"
          className={styles.searchInput}
          placeholder="Buscar por número do processo"
          autoComplete="off"
          aria-label="Número do processo"
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby={errorMessage ? errorId : undefined}
          value={draft}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            setErrorMessage(null);
          }}
        />
        {(draft || value) && (
          <button
            type="button"
            className="filter-icon-button"
            aria-label="Limpar número do processo"
            onClick={clearSearch}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {errorMessage && (
        <p id={errorId} className="field-error" role="alert">
          {errorMessage}
        </p>
      )}
    </form>
  );
}
