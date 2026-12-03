import { CalendarDays, FileText, Gavel, Info, Scale, Sparkles, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import Skeleton from 'react-loading-skeleton';

import { formatCivilDateForDisplay } from '../../../../shared/utils/civil-date.formatter';
import type { CommunicationModel } from '../../pages/models/communication.model';
import styles from './communication-card.module.scss';

/** Distinguishes the decorative placeholder from a card backed by a search result. */
type CommunicationCardProps =
  | {
      /** Places the card in the loading state before data is available. */
      isLoading: true;
      communication?: never;
      onSelect?: never;
    }
  | {
      isLoading?: false;

      /** Communication supplied by the current search. */
      communication: CommunicationModel;

      /** Receives the formatted process number when process selection is connected. */
      onSelect?: (processNumber: string) => void;
    };

/**
 * Displays a judicial communication using the same field layout for data and
 * loading placeholders. Process selection is enabled only when a caller can
 * handle it and is separate from the summary control.
 */
export function CommunicationCard({ isLoading, communication, onSelect }: CommunicationCardProps) {
  const processLabel = communication?.className
    ? `${communication.processNumber} - ${communication.className}`
    : communication?.processNumber;

  const dateLabel = communication && formatCivilDateForDisplay(communication.availableAt);
  const recipients = communication?.recipients.join(', ');

  /**
   * Keeps each placeholder in the space reserved for its corresponding label
   * and value so a completed query can replace the card in place.
   *
   * @param label Field label shown with its metadata icon.
   * @param Icon Decorative icon identifying the field.
   * @param area Grid position across desktop and mobile layouts.
   * @param value Formatted display value, when available.
   * @param labelWidth Width of the loading label placeholder.
   * @param valueWidth Width of the loading value placeholder.
   * @param lines Maximum placeholder lines for the content region.
   */
  function renderField(
    label: string,
    Icon: LucideIcon,
    area: string,
    value: ReactNode,
    labelWidth: number,
    valueWidth: number | string,
    lines = 1,
  ) {
    return (
      <div className={`${styles.field} ${area}`}>
        <dt className={styles.label}>
          {isLoading ? <Skeleton width={labelWidth} /> : (
            <>
              <Icon size={16} aria-hidden="true" />
              {label}
            </>
          )}
        </dt>
        <dd className={styles.value}>
          {isLoading
            ? <Skeleton width={valueWidth} count={lines} containerClassName={styles.placeholder} />
            : value}
        </dd>
      </div>
    );
  }

  return (
    <article className={styles.card} aria-hidden={isLoading || undefined}>
      <div className={styles.summary}>
        {isLoading ? <Skeleton width={92} height={32} /> : (
          <button
            className="button button-secondary button-summary"
            type="button"
            aria-disabled="true"
          >
            <Sparkles size={14} aria-hidden="true" />
            Resumir
          </button>
        )}
      </div>

      <dl className={styles.fields}>
        {renderField('Processo', Scale, styles.process, onSelect ? (
          <button
            className={styles.processButton}
            type="button"
            onClick={() => onSelect(communication.processNumber)}
          >
            {processLabel}
          </button>
        ) : processLabel, 80, '80%')}
        {renderField('Data', CalendarDays, styles.date, dateLabel, 48, '65%')}
        {renderField('Tribunal', Gavel, styles.court, communication?.courtAcronym, 77, 50)}
        {renderField('Tipo da comunicação', Info, styles.type, communication?.type ?? '—', 152, '65%')}
        {renderField('Destinatários', Users, styles.recipients, recipients || '—', 112, '68%')}
        {renderField('Conteúdo', FileText, styles.content, (
          <p className={styles.excerpt}>{communication?.content ?? '—'}</p>
        ), 85, '100%', 10)}
      </dl>
    </article>
  );
}
