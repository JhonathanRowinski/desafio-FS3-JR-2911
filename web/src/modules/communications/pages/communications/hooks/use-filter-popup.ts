import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Identifies the filter currently displaying a popup,
 * or null when all filter popups are closed.
 */
type ActiveFilter = 'court' | 'dateRange' | null;

/** Identifies a filter capable of displaying a popup. */
type PopupFilter = Exclude<ActiveFilter, null>;

/**
 * Defines the preferred popup heights used to determine
 * whether each popup should open above or below its trigger.
 */
const PREFERRED_POPUP_HEIGHT: Record<PopupFilter, number> = {
  court: 320,
  dateRange: 277,
};

/** Defines the spacing between a filter trigger and its popup. */
const POPUP_GAP = 4;

/** Preserves spacing between the popup and the scrollable area's boundaries. */
const POPUP_BOUNDARY_GAP = 8;

/**
 * Calculates the available space around a filter trigger and updates
 * its popup placement without affecting the page's normal layout.
 *
 * Prefers the space below the trigger, switching to the space above
 * when the preferred popup height cannot be accommodated below and
 * more vertical space is available above.
 *
 * @param anchor Element responsible for positioning the popup.
 * @param scrollArea Scrollable content area that constrains the popup.
 * @param filter Identifies the popup whose preferred height is considered.
 */
function updatePopupPlacement(
  anchor: HTMLDivElement,
  scrollArea: HTMLElement,
  filter: PopupFilter,
): void {
  const anchorBounds = anchor.getBoundingClientRect();
  const areaBounds = scrollArea.getBoundingClientRect();

  const belowEdge = Math.max(anchorBounds.bottom, areaBounds.top);
  const aboveEdge = Math.min(anchorBounds.top, areaBounds.bottom);

  const availableBelow = areaBounds.bottom - belowEdge - POPUP_BOUNDARY_GAP;
  const availableAbove = aboveEdge - areaBounds.top - POPUP_BOUNDARY_GAP;

  const preferredHeight = PREFERRED_POPUP_HEIGHT[filter];

  const opensAbove =
    availableBelow < preferredHeight && availableAbove > availableBelow;

  const availableHeight = opensAbove ? availableAbove : availableBelow;

  const offset = opensAbove
    ? anchorBounds.top - aboveEdge
    : belowEdge - anchorBounds.bottom;

  anchor.dataset.popupPlacement = opensAbove ? 'above' : 'below';

  anchor.style.setProperty(
    '--filter-popup-gap',
    `${POPUP_GAP + offset}px`,
  );

  anchor.style.setProperty(
    '--filter-popup-height',
    `${Math.max(0, availableHeight)}px`,
  );
}

/**
 * Coordinates the filter popups used by the communications page,
 * maintaining exclusive visibility, responsive positioning and
 * consistent dismissal behavior.
 *
 * Keeps DOM measurements and interaction listeners outside the page's
 * search flow while preserving the applied filter values independently
 * of popup visibility.
 */
export function useFilterPopup() {
  /**
   * Identifies the currently expanded filter popup, ensuring that
   * court and date range selection remain mutually exclusive.
   */
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>(null);

  /**
   * References the communications page to locate the scrollable
   * content area and observe changes affecting popup positioning.
   */
  const pageRef = useRef<HTMLElement>(null);

  /**
   * References the court filter container, providing the positioning
   * anchor and interaction boundaries for its dropdown.
   */
  const courtAnchorRef = useRef<HTMLDivElement>(null);

  /**
   * References the date range filter container, providing the
   * positioning anchor and interaction boundaries for its calendar.
   */
  const dateRangeAnchorRef = useRef<HTMLDivElement>(null);

  /**
   * References the court filter trigger so keyboard dismissal
   * can restore focus to the control that opened the dropdown.
   */
  const courtTriggerRef = useRef<HTMLButtonElement>(null);

  /**
   * References the date range filter trigger so keyboard dismissal
   * can restore focus to the control that opened the calendar.
   */
  const dateRangeTriggerRef = useRef<HTMLButtonElement>(null);

  /**
   * Recalculates the active popup placement before painting and
   * whenever scrolling or resizing changes its available space.
   *
   * Keeps positioning updates independent of React rendering by
   * exposing the calculated dimensions through local CSS properties.
   */
  useLayoutEffect(() => {
    if (!activeFilter) {
      return;
    }

    const page = pageRef.current;
    const anchor = activeFilter === 'court'
      ? courtAnchorRef.current
      : dateRangeAnchorRef.current;

    const scrollArea = page?.parentElement;

    if (!page || !anchor || !scrollArea) {
      return;
    }

    /**
     * Tracks a scheduled positioning update to prevent multiple
     * measurements within the same animation frame.
     */
    let animationFrame: number | null = null;

    /**
     * Schedules a popup positioning update for the next animation
     * frame, consolidating consecutive scroll and resize notifications.
     */
    function schedulePopupPlacement(): void {
      if (animationFrame !== null) {
        return;
      }

      animationFrame = requestAnimationFrame(() => {
        animationFrame = null;
        updatePopupPlacement(anchor!, scrollArea!, activeFilter!);
      });
    }

    const observer = new ResizeObserver(schedulePopupPlacement);

    updatePopupPlacement(anchor, scrollArea, activeFilter);

    observer.observe(page);
    observer.observe(anchor);
    observer.observe(scrollArea);

    scrollArea.addEventListener('scroll', schedulePopupPlacement, {
      passive: true,
    });

    return () => {
      observer.disconnect();
      scrollArea.removeEventListener('scroll', schedulePopupPlacement);

      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
      }

      delete anchor.dataset.popupPlacement;
      anchor.style.removeProperty('--filter-popup-height');
      anchor.style.removeProperty('--filter-popup-gap');
    };
  }, [activeFilter]);

  /**
   * Registers dismissal listeners while a filter popup is open,
   * allowing external interactions to close it without modifying
   * the currently applied search criteria.
   */
  useEffect(() => {
    if (!activeFilter) {
      return;
    }

    const anchor = activeFilter === 'court'
      ? courtAnchorRef.current
      : dateRangeAnchorRef.current;

    const trigger = activeFilter === 'court'
      ? courtTriggerRef
      : dateRangeTriggerRef;

    /**
     * Dismisses the active popup when pointer interaction or keyboard
     * focus moves outside its associated filter container.
     *
     * Preserves a newly opened popup when the user switches filters.
     *
     * @param event Interaction used to identify the target element.
     */
    function handleOutsideInteraction(event: Event): void {
      if (!(event.target instanceof Node)) {
        return;
      }

      if (anchor?.contains(event.target)) {
        return;
      }

      setActiveFilter((current) =>
        current === activeFilter ? null : current,
      );
    }

    /**
     * Dismisses the active popup through keyboard interaction
     * and restores focus to its associated trigger.
     *
     * @param event Keyboard event used to identify the Escape key.
     */
    function handleEscape(event: KeyboardEvent): void {
      if (event.key !== 'Escape') {
        return;
      }

      setActiveFilter((current) =>
        current === activeFilter ? null : current,
      );

      trigger.current?.focus();
    }

    document.addEventListener('pointerdown', handleOutsideInteraction);
    document.addEventListener('focusin', handleOutsideInteraction);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handleOutsideInteraction);
      document.removeEventListener('focusin', handleOutsideInteraction);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [activeFilter]);

  /**
   * Coordinates popup visibility requests, closing the previously
   * active filter when another popup is opened and preventing
   * dismissal requests from closing an unrelated popup.
   *
   * @param filter Filter requesting a visibility change.
   * @param isOpen Whether the requested popup should be opened.
   */
  function handleOpenChange(filter: PopupFilter, isOpen: boolean): void {
    setActiveFilter((current) =>
      isOpen ? filter : current === filter ? null : current,
    );
  }

  return {
    activeFilter,
    pageRef,
    courtAnchorRef,
    dateRangeAnchorRef,
    courtTriggerRef,
    dateRangeTriggerRef,
    handleOpenChange,
  };
}
