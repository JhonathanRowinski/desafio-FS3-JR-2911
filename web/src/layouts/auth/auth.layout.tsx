import { Outlet } from 'react-router';
import juscashLogo from '../../assets/images/juscash-logo.png';
import styles from './auth.layout.module.scss';

/** Places public auth pages within the responsive brand and footer shared by the module. */
export function AuthLayout() {
  return (
    <div className={styles.layout}>
      <header className={styles.institutionalPanel}>
        <img className={styles.logo} src={juscashLogo} alt="JusCash" />
        <p>Antecipe honorários advocatícios com a JusCash</p>
      </header>

      <div className={styles.authArea}>
        <div className={styles.content}>
          <header className={styles.mobileBrand}>
            <span className={styles.mobileLogo}>
              <img className={styles.logo} src={juscashLogo} alt="JusCash" />
            </span>
            <p>Antecipe honorários advocatícios com a JusCash</p>
          </header>

          <Outlet />
        </div>

        <footer className={styles.footer}>
          © 2026 • Juscash Administração de Pagamentos e Recebimentos SA
        </footer>
      </div>
    </div>
  );
}
