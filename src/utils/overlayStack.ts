/**
 * Shared LIFO overlay stack manager for drawers, modals, tutorials, stingers, and menus.
 *
 * Solves three Android WebView / stacked-modal bugs centrally:
 * 1) A single Escape key listener closes ONLY the topmost overlay (sibling window listeners
 *    all fire on the same KeyboardEvent even when stopPropagation() is called).
 * 2) Android hardware Back button closes the exact topmost mounted overlay — including
 *    local view drawers (NegotiationDrawer, WrestlerPickerModal, LegacyGalaModal, etc.).
 * 3) Shared scroll lock tracks both `<html>` and `<body>` overflow with reference counting,
 *    and `isPrimaryBackdrop` prevents stacking multiple `backdrop-blur` layers on Android GPUs.
 */

export interface OverlayOptions {
  /** Whether this overlay locks background document scrolling (default: true). */
  lockScroll?: boolean;
  /** Whether this overlay draws a dimmed/blurred backdrop (default: true). */
  dimBackdrop?: boolean;
  /** Whether Escape should close this overlay (default: true). */
  closeOnEscape?: boolean;
}

export interface OverlayEntry {
  id: number;
  close: () => void;
  lockScroll: boolean;
  dimBackdrop: boolean;
  closeOnEscape: boolean;
}

export interface OverlayStackController {
  register: (close: () => void, options?: OverlayOptions) => number;
  updateClose: (id: number, close: () => void) => void;
  unregister: (id: number) => void;
  getCount: () => number;
  isTop: (id: number) => boolean;
  isPrimaryBackdrop: (id: number) => boolean;
  closeTop: () => boolean;
  handleEscapeKey: () => boolean;
  getScrollLockCount: () => number;
  subscribe: (listener: () => void) => () => void;
}

export function createOverlayStack(): OverlayStackController {
  let nextId = 1;
  const entries: OverlayEntry[] = [];
  const listeners = new Set<() => void>();

  const notify = () => {
    listeners.forEach((fn) => fn());
  };

  const getScrollLockCount = () => entries.filter((e) => e.lockScroll).length;

  const controller: OverlayStackController = {
    register(close, options = {}) {
      const id = nextId++;
      entries.push({
        id,
        close,
        lockScroll: options.lockScroll ?? true,
        dimBackdrop: options.dimBackdrop ?? true,
        closeOnEscape: options.closeOnEscape ?? true,
      });
      notify();
      return id;
    },

    updateClose(id, close) {
      const entry = entries.find((e) => e.id === id);
      if (entry) {
        entry.close = close;
      }
    },

    unregister(id) {
      const idx = entries.findIndex((e) => e.id === id);
      if (idx === -1) return;
      entries.splice(idx, 1);
      notify();
    },

    getCount() {
      return entries.length;
    },

    isTop(id) {
      return entries.length > 0 && entries[entries.length - 1].id === id;
    },

    isPrimaryBackdrop(id) {
      const firstBackdrop = entries.find((e) => e.dimBackdrop);
      return firstBackdrop?.id === id;
    },

    closeTop() {
      if (entries.length === 0) return false;
      const top = entries[entries.length - 1];
      top.close();
      return true;
    },

    handleEscapeKey() {
      if (entries.length === 0) return false;
      const top = entries[entries.length - 1];
      if (!top.closeOnEscape) return false;
      top.close();
      return true;
    },

    getScrollLockCount,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  return controller;
}

const singleton = createOverlayStack();

let prevBodyOverflow = '';
let prevHtmlOverflow = '';
let scrollLockedByStack = false;
let escapeListenerAttached = false;

function syncDomSideEffects() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // Scroll lock on both <html> and <body> (Android WebView rubber-banding safety)
  const shouldLock = singleton.getScrollLockCount() > 0;
  if (shouldLock && !scrollLockedByStack) {
    prevBodyOverflow = document.body.style.overflow;
    prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    scrollLockedByStack = true;
  } else if (!shouldLock && scrollLockedByStack) {
    document.body.style.overflow = prevBodyOverflow;
    document.documentElement.style.overflow = prevHtmlOverflow;
    scrollLockedByStack = false;
  }

  // Single global Escape listener (guaranteed LIFO, no sibling window listener races)
  const hasAny = singleton.getCount() > 0;
  if (hasAny && !escapeListenerAttached) {
    window.addEventListener('keydown', onGlobalKeyDown, true);
    escapeListenerAttached = true;
  } else if (!hasAny && escapeListenerAttached) {
    window.removeEventListener('keydown', onGlobalKeyDown, true);
    escapeListenerAttached = false;
  }
}

function onGlobalKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return;
  if (singleton.handleEscapeKey()) {
    e.preventDefault();
    e.stopPropagation();
  }
}

singleton.subscribe(syncDomSideEffects);

export const registerOverlay = (close: () => void, options?: OverlayOptions): number =>
  singleton.register(close, options);

export const updateOverlayClose = (id: number, close: () => void): void =>
  singleton.updateClose(id, close);

export const unregisterOverlay = (id: number): void => singleton.unregister(id);

export const getOverlayCount = (): number => singleton.getCount();

export const isTopOverlay = (id: number): boolean => singleton.isTop(id);

export const isPrimaryBackdrop = (id: number): boolean => singleton.isPrimaryBackdrop(id);

export const closeTopOverlay = (): boolean => singleton.closeTop();

export const subscribeOverlayStack = (listener: () => void): (() => void) =>
  singleton.subscribe(listener);
