import { useEffect, useRef, useState } from 'react';
import {
  isPrimaryBackdrop,
  isTopOverlay,
  registerOverlay,
  subscribeOverlayStack,
  unregisterOverlay,
  updateOverlayClose,
  type OverlayOptions,
} from '../../utils/overlayStack';

export interface OverlayState {
  isPrimaryBackdrop: boolean;
  isTop: boolean;
}

/**
 * Registers a mounted overlay in the shared LIFO overlay stack.
 * Handles Escape (single global listener), Android hardware Back,
 * reference-counted html/body scroll lock, and single-backdrop blur coordination.
 */
export function useOverlay(
  open: boolean,
  onClose: () => void,
  options?: OverlayOptions
): OverlayState {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const lockScroll = options?.lockScroll ?? true;
  const dimBackdrop = options?.dimBackdrop ?? true;
  const closeOnEscape = options?.closeOnEscape ?? true;

  const idRef = useRef<number | null>(null);
  const [state, setState] = useState<OverlayState>({
    isPrimaryBackdrop: dimBackdrop,
    isTop: true,
  });

  useEffect(() => {
    if (!open) {
      idRef.current = null;
      return;
    }

    const id = registerOverlay(() => onCloseRef.current(), {
      lockScroll,
      dimBackdrop,
      closeOnEscape,
    });
    idRef.current = id;

    const sync = () => {
      setState((prev) => {
        const nextPrimary = dimBackdrop ? isPrimaryBackdrop(id) : false;
        const nextTop = isTopOverlay(id);
        if (prev.isPrimaryBackdrop === nextPrimary && prev.isTop === nextTop) {
          return prev;
        }
        return { isPrimaryBackdrop: nextPrimary, isTop: nextTop };
      });
    };

    sync();
    const unsubscribe = subscribeOverlayStack(sync);

    return () => {
      unsubscribe();
      unregisterOverlay(id);
      if (idRef.current === id) {
        idRef.current = null;
      }
    };
  }, [open, lockScroll, dimBackdrop, closeOnEscape]);

  useEffect(() => {
    if (idRef.current !== null) {
      updateOverlayClose(idRef.current, () => onCloseRef.current());
    }
  });

  return state;
}
