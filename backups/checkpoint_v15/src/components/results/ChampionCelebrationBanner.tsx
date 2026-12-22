import React from 'react';
import { Sparkles, Trophy } from '../ui/icons';
import { motion } from 'motion/react';
import { formatCombinedTitleChanges } from '../../engine/showPresentation';
import type { Championship, SegmentOutcome } from '../../types/game';
import { soundEngine } from '../../utils/audio';

interface ChampionCelebrationBannerProps {
  titleChanges: SegmentOutcome[];
  championships: Championship[];
  reduceAnim: boolean;
  onOpenChampionship?: (championshipId: string) => void;
}

const CONFETTI_PIECES = [
  { left: '8%', delay: '0s', duration: '2.1s', color: '#FCD34D', rotate: '18deg' },
  { left: '19%', delay: '0.25s', duration: '2.4s', color: '#E5A93C', rotate: '-24deg' },
  { left: '31%', delay: '0.1s', duration: '1.9s', color: '#FEF08A', rotate: '32deg' },
  { left: '44%', delay: '0.4s', duration: '2.5s', color: '#E5A93C', rotate: '-15deg' },
  { left: '57%', delay: '0.18s', duration: '2.2s', color: '#FDE68A', rotate: '26deg' },
  { left: '69%', delay: '0.32s', duration: '2.0s', color: '#F59E0B', rotate: '-28deg' },
  { left: '82%', delay: '0.12s', duration: '2.35s', color: '#FEF08A', rotate: '14deg' },
  { left: '92%', delay: '0.28s', duration: '2.15s', color: '#E5A93C', rotate: '-20deg' },
];

export const ChampionCelebrationBanner: React.FC<ChampionCelebrationBannerProps> = ({
  titleChanges,
  championships,
  reduceAnim,
  onOpenChampionship,
}) => {
  if (titleChanges.length === 0) return null;

  const combinedHeadline = formatCombinedTitleChanges(titleChanges);
  const matchedBelt = onOpenChampionship
    ? championships.find((c) => titleChanges.some((s) => s.titleChanged?.includes(c.name)))
    : undefined;

  return (
    <motion.div
      data-testid="champion-celebration-banner"
      initial={reduceAnim ? false : { opacity: 0, scale: 0.96, y: -8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#E5A93C]/25 via-[#1B2230] to-[#E5A93C]/15 border-2 border-[#E5A93C]/70 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-[0_0_32px_-8px_rgba(229,169,60,0.45)]"
    >
      {!reduceAnim && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className="animate-confetti absolute -top-3 w-2 h-3 rounded-[2px] opacity-85"
              style={{
                left: piece.left,
                backgroundColor: piece.color,
                animationDelay: piece.delay,
                animationDuration: piece.duration,
                transform: `rotate(${piece.rotate})`,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative flex items-center gap-3.5 min-w-0">
        <div className="w-12 h-12 rounded-xl bg-[#E5A93C] text-[#0B0E14] flex items-center justify-center shrink-0 shadow-lg">
          <Trophy className="w-6 h-6" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-[#FCD34D] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {titleChanges.length > 1
              ? `¡${titleChanges.length} Cambios Titulares Históricos!`
              : '¡Cambio Titular Histórico!'}
          </div>
          <div
            data-testid="champion-celebration-headline"
            className="font-display text-xl sm:text-2xl font-extrabold text-white break-words"
          >
            {combinedHeadline}
          </div>
        </div>
      </div>

      {matchedBelt && onOpenChampionship && (
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onOpenChampionship(matchedBelt.id);
          }}
          className="relative px-4 min-h-[44px] rounded-xl bg-[#0B0E14]/90 border border-[#E5A93C]/60 text-xs font-bold text-[#E5A93C] hover:bg-[#0B0E14] cursor-pointer shrink-0"
        >
          Ver Linaje del Título
        </button>
      )}
    </motion.div>
  );
};
