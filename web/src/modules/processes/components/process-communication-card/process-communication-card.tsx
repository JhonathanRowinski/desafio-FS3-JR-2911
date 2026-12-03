import { CalendarDays, FileText, Info, Sparkles, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import Skeleton from 'react-loading-skeleton';

import { formatCivilDateForDisplay } from '../../../../shared/utils/civil-date.formatter';
import type { ProcessCommunicationModel } from '../../pages/models/process-details.model';

import styles from './process-communication-card.module.scss';

/** Identifies full phrases for presentation, preserving original case and whitespace. */
const FINAL_JUDGMENT_PATTERN = /(\btransitou\s+em\s+julgado\b)/gi;

/** Lets a placeholder share the layout of a movement without requiring fake data. */
type ProcessCommunicationCardProps =
  | { isLoading: true; communication?: never }
  | { isLoading?: false; communication: ProcessCommunicationModel };

/**
 * Displays one movement and preserves its full text. Local phrase detection
 * controls this card's indicator independently of the process header.
 */
export function ProcessCommunicationCard({
  isLoading,
  communication,
}: ProcessCommunicationCardProps) {
  const contentParts = (communication?.content || '—').split(FINAL_JUDGMENT_PATTERN);
  const hasFinalJudgment = contentParts.length > 1;
  const date = communication && formatCivilDateForDisplay(communication.availableAt);
  const recipients = communication?.recipients.join(', ') || '—';

  /**
   * Replaces each field with a placeholder in the same grid position during loading.
   *
   * @param area Responsive position shared by the real field and placeholder.
   * @param label Accessible name of the displayed field.
   * @param Icon Decorative icon paired with the label.
   * @param value Formatted field content.
   * @param width Width of the placeholder value.
   * @param lines Placeholder line count for this field.
   */
  function renderField(
    area: string,
    label: string,
    Icon: LucideIcon,
    value: ReactNode,
    width: number | string,
    lines = 1,
  ) {
    return (
      <div className={`${styles.field} ${area}`}>
        <dt className={styles.label}>
          {isLoading ? <Skeleton width={100} /> : (
            <>
              <Icon size={16} aria-hidden="true" />
              {label}
            </>
          )}
        </dt>
        <dd className={styles.value}>
          {isLoading ? <Skeleton width={width} count={lines} /> : value}
        </dd>
      </div>
    );
  }

  return (
    <article className={styles.card} aria-hidden={isLoading || undefined}>
      <div className={styles.actions}>
        {isLoading && <Skeleton width={126} height={24} />}
        {hasFinalJudgment && (
          <span className="final-judgment-badge">
            <Info size={14} aria-hidden="true" />
            Transitou em julgado
          </span>
        )}

        {isLoading ? <Skeleton width={92} height={32} /> : (
          <button className="button button-secondary button-summary" type="button" aria-disabled="true">
            <Sparkles size={14} aria-hidden="true" />
            Resumir
          </button>
        )}
      </div>

      <dl className={styles.fields}>
        {renderField(styles.date, 'Data', CalendarDays, date, 100)}
        {renderField(styles.recipients, 'Destinatários', Users, recipients, '60%')}
        {renderField(styles.content, 'Conteúdo da movimentação', FileText, (
          <p className={styles.text}>
            {contentParts.map((part, index) => (
              // The captured matches are the odd entries in the split output.
              index % 2 === 1
                ? <strong className={styles.highlight} key={index}>{part}</strong>
                : part
            ))}
          </p>
        ), '100%', 3)}
      </dl>
    </article>
  );
}
