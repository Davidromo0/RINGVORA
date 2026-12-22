import React from 'react';
import { ArrowLeftRight, UserCheck } from '../ui/icons';
import { BookingSlot, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { FighterRole, getOvrCrestStyle } from './carteleraHelpers';

interface FighterSlotCardProps {
  slot: BookingSlot;
  role: FighterRole;
  wrestler: Wrestler | undefined;
  emptyLabel: string;
  onPick: (slotIndex: number, role: FighterRole) => void;
  onOpenProfile: (wrestler: Wrestler) => void;
  extraClassName?: string;
}

export const FighterSlotCard: React.FC<FighterSlotCardProps> = React.memo(
  ({ slot, role, wrestler, emptyLabel, onPick, onOpenProfile, extraClassName = '' }) => {
    const ovrStyle = wrestler ? getOvrCrestStyle(wrestler.ovr) : null;

    return (
      <div
        style={
          wrestler
            ? {
                backgroundImage: `radial-gradient(circle at 0% 50%, ${wrestler.accentColor}1c 0%, transparent 58%)`,
              }
            : undefined
        }
        className={`relative rounded-xl border text-left transition-all duration-150 ${
          wrestler
            ? 'p-3.5 bg-[#0B0E14] border-white/15 hover:border-[#E5A93C]/70'
            : 'p-3.5 bg-[#0B0E14]/60 border-dashed border-white/20 hover:border-[#E5A93C]/70'
        } ${extraClassName}`}
      >
        {wrestler && ovrStyle ? (
          <div className="flex items-start gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onPick(slot.slotIndex, role);
              }}
              aria-label={`Cambiar a ${wrestler.name}`}
              title="Cambiar luchador"
              className="shrink-0 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] transition-transform duration-150 hover:scale-[1.03] cursor-pointer"
            >
              <WrestlerAvatar wrestler={wrestler} size="xl" />
            </button>

            <div className="min-w-0 flex-1 flex flex-col justify-between gap-2 overflow-hidden">
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-slate-400 truncate">
                    <span
                      className={
                        wrestler.alignment === 'Face'
                          ? 'text-sky-400 font-semibold'
                          : 'text-red-400 font-semibold'
                      }
                    >
                      {wrestler.alignment}
                    </span>
                    {' · '}
                    {wrestler.division === 'Crucero' ? 'Masculina' : wrestler.division}
                    {' · '}
                    {wrestler.style}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenProfile(wrestler);
                    }}
                    title="Ver perfil completo del luchador"
                    className="font-display text-xl sm:text-2xl font-bold text-white hover:text-[#E5A93C] truncate block text-left transition-colors cursor-pointer mt-0.5"
                  >
                    {wrestler.name}
                  </button>
                </div>

                <div
                  title={`Valoración Global: ${wrestler.ovr} (${ovrStyle.tierLabel})`}
                  className={`shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-xl border flex flex-col items-center justify-center ${ovrStyle.boxClass}`}
                >
                  <span className="text-xs font-bold tracking-wider text-slate-400 leading-none">
                    OVR
                  </span>
                  <span
                    className={`font-mono-tabular text-2xl sm:text-[28px] font-black leading-none mt-0.5 ${ovrStyle.numClass}`}
                  >
                    {wrestler.ovr}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-white/10">
                <div>
                  <div className="text-xs text-slate-400 leading-none">Lucha</div>
                  <div className="font-mono-tabular text-sm font-bold text-white mt-0.5">
                    {wrestler.skill}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400 leading-none">Mic</div>
                  <div className="font-mono-tabular text-sm font-bold text-white mt-0.5">
                    {wrestler.mic}
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 leading-none">
                    <span>Energía</span>
                    <span
                      className={`font-mono-tabular font-bold ${
                        wrestler.stamina < 45 ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {wrestler.stamina}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mt-1.5">
                    <div
                      className={`h-full rounded-full ${
                        wrestler.stamina < 45
                          ? 'bg-red-500'
                          : wrestler.stamina < 70
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      }`}
                      style={{ width: `${Math.max(8, Math.min(100, wrestler.stamina))}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onPick(slot.slotIndex, role);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#E5A93C] hover:text-[#FCD34D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  Cambiar luchador
                </button>
                <span className="text-xs text-slate-500 truncate hidden sm:inline">
                  Pop {wrestler.popularity}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onPick(slot.slotIndex, role);
            }}
            className="w-full py-7 flex flex-col items-center justify-center gap-2 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#E5A93C]/10 border border-[#E5A93C]/35 flex items-center justify-center">
              <UserCheck className="w-4 h-4 text-[#E5A93C]" />
            </div>
            <span>{emptyLabel}</span>
          </button>
        )}
      </div>
    );
  }
);

FighterSlotCard.displayName = 'FighterSlotCard';

interface SummaryFighterTileProps {
  wrestler: Wrestler;
  compact?: boolean;
  onOpenProfile: (wrestler: Wrestler) => void;
}

export const SummaryFighterTile: React.FC<SummaryFighterTileProps> = React.memo(
  ({ wrestler, compact = false, onOpenProfile }) => {
    const ovrStyle = getOvrCrestStyle(wrestler.ovr);
    return (
      <div
        style={{
          backgroundImage: `linear-gradient(120deg, ${wrestler.accentColor}1a 0%, rgba(11,14,20,0.92) 70%)`,
        }}
        className={`flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0B0E14]/90 ${
          compact ? 'p-2' : 'p-2.5 sm:p-3'
        } min-w-0`}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onOpenProfile(wrestler);
          }}
          title={`Ver perfil de ${wrestler.name}`}
          className="shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] transition-transform duration-150 hover:scale-105 cursor-pointer"
        >
          <WrestlerAvatar wrestler={wrestler} size={compact ? 'sm' : 'md'} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="text-xs text-slate-400 truncate">
            <span
              className={
                wrestler.alignment === 'Face'
                  ? 'text-sky-400 font-semibold'
                  : 'text-red-400 font-semibold'
              }
            >
              {wrestler.alignment}
            </span>
            {' · '}
            {wrestler.style}
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenProfile(wrestler);
            }}
            className={`font-display font-bold text-white hover:text-[#E5A93C] truncate block text-left transition-colors cursor-pointer ${
              compact ? 'text-base' : 'text-lg sm:text-xl'
            }`}
          >
            {wrestler.name}
          </button>
        </div>

        <div
          className={`shrink-0 rounded-lg border flex flex-col items-center justify-center ${
            compact ? 'w-11 h-11' : 'w-12 h-12 sm:w-14 sm:h-14'
          } ${ovrStyle.boxClass}`}
        >
          <span className="text-xs font-bold text-slate-400 leading-none">OVR</span>
          <span
            className={`font-mono-tabular font-black leading-none mt-0.5 ${
              compact ? 'text-lg' : 'text-xl sm:text-2xl'
            } ${ovrStyle.numClass}`}
          >
            {wrestler.ovr}
          </span>
        </div>
      </div>
    );
  }
);

SummaryFighterTile.displayName = 'SummaryFighterTile';
