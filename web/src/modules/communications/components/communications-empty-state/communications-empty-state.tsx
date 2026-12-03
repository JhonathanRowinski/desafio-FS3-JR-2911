import { Search } from 'lucide-react';

import styles from './communications-empty-state.module.scss';

/** Presents a completed search with no results, independently of the current filters. */
export function CommunicationsEmptyState() {
  return (
    <div className={styles.emptyState}>
      <span className={styles.icon}>
        <Search size={24} aria-hidden="true" />
      </span>
      <h2>Nenhuma comunicação encontrada</h2>
      <p>Tente ajustar os filtros para encontrar outras comunicações.</p>
    </div>
  );
}
