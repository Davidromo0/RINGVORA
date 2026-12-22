import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';

export type BackButtonAction = 'close_overlay' | 'navigate_hub' | 'exit_app';

export interface BackButtonSnapshot {
  hasOpenOverlay: boolean;
  isOnTitleOrShowResults: boolean;
  activeTab: string;
}

/**
 * Pure resolution rule for Android hardware back button presses.
 * 1) Always close an open modal, drawer, palette, or sidebar first.
 * 2) If inside the workspace on a non-hub tab, navigate back to `hub`.
 * 3) Only exit/minimize when at the root (`hub`, title screen, or show results with no overlays).
 */
export function resolveBackButtonAction(snapshot: BackButtonSnapshot): BackButtonAction {
  if (snapshot.hasOpenOverlay) return 'close_overlay';
  if (!snapshot.isOnTitleOrShowResults && snapshot.activeTab !== 'hub') return 'navigate_hub';
  return 'exit_app';
}

export interface NativeShellCallbacks {
  getSnapshot: () => BackButtonSnapshot;
  onCloseTopOverlay: () => void;
  onNavigateHub: () => void;
}

/**
 * Initializes Capacitor native shell integrations (dark status bar + Android back button).
 * Safe no-op on web browsers and SSR/Node environments.
 */
export function initNativeShell(callbacks: NativeShellCallbacks): () => void {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
    return () => {};
  }

  // Configure dark status bar matching the #0B0E14 studio palette
  void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  void StatusBar.setBackgroundColor({ color: '#0B0E14' }).catch(() => {});
  void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});

  let disposed = false;
  let removeHandle: (() => Promise<void>) | null = null;

  void CapApp.addListener('backButton', () => {
    const action = resolveBackButtonAction(callbacks.getSnapshot());
    if (action === 'close_overlay') {
      callbacks.onCloseTopOverlay();
    } else if (action === 'navigate_hub') {
      callbacks.onNavigateHub();
    } else {
      void CapApp.exitApp().catch(() => {});
    }
  })
    .then((handle) => {
      if (disposed) {
        void handle.remove().catch(() => {});
      } else {
        removeHandle = () => handle.remove();
      }
    })
    .catch(() => {});

  return () => {
    disposed = true;
    if (removeHandle) {
      void removeHandle().catch(() => {});
      removeHandle = null;
    }
  };
}
