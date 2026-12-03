import { Search } from 'lucide-react';

import styles from './communications-empty-state.module.scss';

/** Presents a completed search with no results, independently of the current filters. */
export function CommunicationsEmptyState() {
  return (
    <div className={styles.emptyState}>
      <span className={styles.icon}>
        <Search size={32} aria-hidden="true" />
      </span>
      <h2>Nenhuma comunicação encontrada</h2>
      <p>
        Não encontramos resultados para os filtros aplicados. Tente ajustar
        os critérios de busca.
      </p>
    </div>
  );
}
