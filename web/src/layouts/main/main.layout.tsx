import { ChevronDown, House, LogOut, PanelLeft, Send } from 'lucide-react';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router';

import juscashLogo from '../../assets/images/juscash-logo.png';
import { authService } from '../../core/auth/auth.service';
import { useAuth } from '../../core/auth/use-auth';
import styles from './main.layout.module.scss';

/** Matches the SCSS breakpoint for the sidebar integrated into the desktop grid. */
const desktopSidebarQuery = '(min-width: 768px)';

/**
 * Derives the avatar initials from the name already available in the session.
 * @param name Full name associated with the authenticated session.
 * @returns Uppercase initials from the first and last names, or one for a single name.
 */
function getUserInitials(name: string): string {
  const [firstName, ...remainingNames] = name.trim().split(/\s+/);
  const lastName = remainingNames.at(-1);

  return (firstName.charAt(0) + (lastName?.charAt(0) ?? '')).toUpperCase();
}

/**
 * Hosts private pages beneath a shared header and sidebar. Route changes and
 * lazy page loading stay inside the content area while the shell remains mounted.
 */
export default function MainLayout() {
  const { session } = useAuth();

  /** Keeps the viewport mode and its sidebar visibility in sync on breakpoint changes. */
  const [sidebar, setSidebar] = useState(() => {
    const isDesktop = window.matchMedia(desktopSidebarQuery).matches;

    return { isDesktop, isOpen: isDesktop };
  });

  /** Blocks focus and pointer interaction with page content while the mobile overlay is open. */
  const isSidebarOverlayOpen = !sidebar.isDesktop && sidebar.isOpen;

  /** Returns focus to the header when the mobile sidebar is dismissed. */
  const sidebarButtonRef = useRef<HTMLButtonElement>(null);

  /** Controls the visibility of session actions without affecting the active route. */
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  /** Contains the trigger and disclosure so outside interactions can dismiss the menu. */
  const userMenuRef = useRef<HTMLDivElement>(null);

  /** Restores keyboard focus to the trigger when Escape dismisses the disclosure. */
  const userMenuButtonRef = useRef<HTMLButtonElement>(null);

  /** Restores the default visibility only when the viewport crosses the desktop breakpoint. */
  useEffect(() => {
    const desktopViewport = window.matchMedia(desktopSidebarQuery);

    /** Applies the default open or closed state for the viewport mode just entered. */
    function handleBreakpointChange(event: MediaQueryListEvent): void {
      setSidebar({ isDesktop: event.matches, isOpen: event.matches });
    }

    desktopViewport.addEventListener('change', handleBreakpointChange);

    return () => {
      desktopViewport.removeEventListener('change', handleBreakpointChange);
    };
  }, []);

  /** Dismisses the mobile sidebar from its overlay or keyboard shortcut. */
  const closeSidebar = useCallback((): void => {
    setSidebar((previous) => ({ ...previous, isOpen: false }));
    sidebarButtonRef.current?.focus();
  }, []);

  /** Enables Escape dismissal for the mobile sidebar when the user menu is closed. */
  useEffect(() => {
    if (!isSidebarOverlayOpen || isUserMenuOpen) {
      return;
    }

    /** Closes the mobile sidebar without leaving focus in the dismissed panel. */
    function handleEscape(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        closeSidebar();
      }
    }

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [closeSidebar, isSidebarOverlayOpen, isUserMenuOpen]);

  /** Registers dismissal listeners only while the disclosure is open. */
  useEffect(() => {
    if (!isUserMenuOpen) {
      return;
    }

    /** Closes the menu for pointer interactions outside the trigger and its contents. */
    function handleOutsidePointer(event: PointerEvent): void {
      if (event.target instanceof Node && !userMenuRef.current?.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    }

    /** Dismisses the disclosure and returns focus to its trigger. */
    function handleEscape(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false);
        userMenuButtonRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', handleOutsidePointer);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isUserMenuOpen]);

  /** Toggles the sidebar within the current viewport mode. */
  function toggleSidebar(): void {
    setSidebar((previous) => ({ ...previous, isOpen: !previous.isOpen }));
  }

  /** Toggles the disclosure while keeping keyboard focus on the native button. */
  function toggleUserMenu(): void {
    setIsUserMenuOpen((previous) => !previous);
  }

  /** Ends the session so the existing route guard can return the user to login. */
  function handleLogout(): void {
    setIsUserMenuOpen(false);
    authService.logout();
  }

  return (
    <div className={sidebar.isOpen ? `${styles.layout} ${styles.sidebarOpen}` : styles.layout}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <button
            type="button"
            className={styles.iconButton}
            ref={sidebarButtonRef}
            aria-label={sidebar.isOpen ? 'Fechar painel lateral' : 'Abrir painel lateral'}
            aria-expanded={sidebar.isOpen}
            aria-controls="main-sidebar"
            onClick={toggleSidebar}
          >
            <PanelLeft size={16} aria-hidden="true" />
          </button>

          <span className={styles.logo}>
            <img src={juscashLogo} alt="JusCash" />
          </span>
        </div>

        <div className={styles.userMenuContainer} ref={userMenuRef}>
          <button
            type="button"
            className={styles.userButton}
            ref={userMenuButtonRef}
            aria-label="Menu do usuário"
            aria-expanded={isUserMenuOpen}
            aria-controls="main-user-menu"
            onClick={toggleUserMenu}
          >
            <span className={styles.avatar} aria-hidden="true">
              {getUserInitials(session?.name ?? '')}
            </span>
            <ChevronDown size={14} aria-hidden="true" />
          </button>

          <div id="main-user-menu" className={styles.userMenu} hidden={!isUserMenuOpen}>
            <button type="button" className={styles.logoutButton} onClick={handleLogout}>
              <LogOut size={16} aria-hidden="true" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <div className={styles.sidebarOverlay} aria-hidden="true" onClick={closeSidebar} />

      <aside
        id="main-sidebar"
        className={styles.sidebar}
        aria-label="Painel lateral"
        inert={!sidebar.isOpen}
      >
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Início"
          aria-disabled="true"
        >
          <House size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Comunicações"
          aria-disabled="true"
        >
          <Send size={16} aria-hidden="true" />
        </button>
      </aside>

      <div className={styles.content} inert={isSidebarOverlayOpen}>
        <Suspense fallback={<p role="status">Carregando…</p>}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}
