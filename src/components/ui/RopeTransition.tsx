import React from 'react';
import { AnimatePresence, motion } from 'motion/react';

export interface RopeTransitionProps {
  activeKey: string;
  enabled: boolean;
}

/**
 * Brief themed "cuerdas del ring" sweep across workspace tab changes.
 * Strictly transform + opacity, pointer-events-none so interaction is never blocked.
 */
export const RopeTransition: React.FC<RopeTransitionProps> = ({ activeKey, enabled }) => {
  if (!enabled) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={activeKey}
        aria-hidden="true"
        initial={{ opacity: 0.75, scaleX: 0 }}
        animate={{ opacity: 0, scaleX: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'left center' }}
        className="fixed inset-x-0 top-0 z-[55] pointer-events-none flex flex-col gap-[3px]"
      >
        <div className="h-[2px] w-full bg-gradient-to-r from-[#DC2626] via-[#E5A93C] to-transparent" />
        <div className="h-[1px] w-3/4 bg-gradient-to-r from-white/50 to-transparent" />
      </motion.div>
    </AnimatePresence>
  );
};
