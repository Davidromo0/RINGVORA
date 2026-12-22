import React, { useState } from 'react';
import {
  FolderOpen,
  Plus,
  Pencil,
  Copy,
  Trash2,
  Check,
  Save,
  Calendar,
  Users,
  Trophy,
  AlertTriangle,
  History,
  RotateCcw,
} from './ui/icons';
import { COUNTRIES } from '../data/brands';
import { useI18n } from '../i18n';
import { SaveSlotMeta } from '../types/game';
import { listSlotBackupsAsync, type SlotBackupMeta } from '../utils/saveManager';
import { CompanyLogo } from './CompanyLogo';
import { Drawer, type BreadcrumbItem } from './ui';
import { soundEngine } from '../utils/audio';

interface SavedGamesModalProps {
  slots: SaveSlotMeta[];
  activeSlotId: string | null;
  canSaveCurrent: boolean;
  currentBrandName?: string;
  currentWeek?: number;
  storageWarning?: string | null;
  onLoadSlot: (slotId: string) => void;
  onSaveAsNewSlot?: (slotName: string) => void;
  onOverwriteSlot?: (slotId: string) => void;
  onRenameSlot: (slotId: string, newName: string) => void;
  onDuplicateSlot: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onRestoreBackup?: (slotId: string, backupId: string) => void;
  onClose: () => void;
  onBack?: () => void;
  breadcrumbs?: BreadcrumbItem[];
}

export const SavedGamesModal: React.FC<SavedGamesModalProps> = ({
  slots,
  activeSlotId,
  canSaveCurrent,
  currentBrandName,
  currentWeek,
  storageWarning,
  onLoadSlot,
  onSaveAsNewSlot,
  onOverwriteSlot,
  onRenameSlot,
  onDuplicateSlot,
  onDeleteSlot,
  onRestoreBackup,
  onClose,
  onBack,
  breadcrumbs,
}) => {
  const { t, formatDate, formatCurrency } = useI18n();
  const [newSlotName, setNewSlotName] = useState(
    currentBrandName ? `${currentBrandName} · Sem. ${currentWeek ?? 1}` : ''
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [expandedBackupsId, setExpandedBackupsId] = useState<string | null>(null);
  const [backupsBySlot, setBackupsBySlot] = useState<Record<string, SlotBackupMeta[]>>({});

  const toggleBackups = async (slotId: string) => {
    soundEngine.playClick();
    if (expandedBackupsId === slotId) {
      setExpandedBackupsId(null);
      return;
    }
    setExpandedBackupsId(slotId);
    const list = await listSlotBackupsAsync(slotId);
    setBackupsBySlot((prev) => ({ ...prev, [slotId]: list }));
  };

  const handleCreateNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveAsNewSlot) return;
    soundEngine.playSignContract();
    onSaveAsNewSlot(newSlotName.trim() || `${currentBrandName ?? 'Carrera'} · Sem. ${currentWeek ?? 1}`);
    setNewSlotName('');
  };

  const commitRename = (slotId: string) => {
    if (editingName.trim()) {
      soundEngine.playClick();
      onRenameSlot(slotId, editingName.trim());
    }
    setEditingId(null);
    setEditingName('');
  };

  return (
    <Drawer
      onClose={onClose}
      onBack={onBack}
      breadcrumbs={breadcrumbs}
      size="lg"
      zIndexClass="z-[70]"
      title={
        <span className="flex items-center gap-2.5">
          <FolderOpen className="w-5 h-5 text-[#E5A93C]" />
          <span>Gestor de Partidas ({slots.length})</span>
        </span>
      }
      subtitle="Carga, guarda copias, renombra o administra tus carreras activas"
    >
      <div className="space-y-4">
        {canSaveCurrent && onSaveAsNewSlot && (
          <form
            onSubmit={handleCreateNew}
            className="px-6 py-4 border-b border-white/10 bg-[#0B0E14]/45 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
          >
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-medium text-[#E5A93C] mb-1">
                Guardar partida actual en un nuevo espacio
              </label>
              <input
                type="text"
                value={newSlotName}
                onChange={(e) => setNewSlotName(e.target.value)}
                placeholder={`${currentBrandName ?? 'Mi Promoción'} · Sem. ${currentWeek ?? 1}`}
                maxLength={54}
                className="w-full px-3 py-2 rounded-lg bg-[#141923] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#E5A93C]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 min-h-[38px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Guardar Como Nueva
            </button>
          </form>
        )}

        {/* Storage Warning Banner */}
        {storageWarning && (
          <div
            role="alert"
            className="mx-5 sm:mx-6 mt-4 p-3.5 rounded-xl bg-red-500/15 border border-red-500/45 flex items-start gap-3 text-xs text-red-100"
          >
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-red-200">{storageWarning}</div>
              <p className="text-xs text-red-200/85">
                Usa el botón de papelera junto a una partida antigua para liberar espacio y vuelve a guardar.
              </p>
            </div>
          </div>
        )}

        {/* Slots List */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-3">
          {slots.length === 0 ? (
            <div className="py-12 px-4 rounded-xl border border-dashed border-white/15 bg-[#0B0E14]/40 text-center space-y-2">
              <FolderOpen className="w-8 h-8 text-slate-500 mx-auto" />
              <div className="text-sm font-semibold text-white">
                Todavía no hay partidas guardadas
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Inicia una nueva promoción desde el menú principal y tu progreso se guardará automáticamente aquí.
              </p>
            </div>
          ) : (
            slots.map((slot) => {
              const isActive = slot.id === activeSlotId;
              const isEditing = editingId === slot.id;
              const isConfirmDelete = deleteConfirmId === slot.id;
              const countryInfo = COUNTRIES[slot.country];
              const savedDateLabel = new Date(slot.updatedAt).toLocaleString('es-ES', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={slot.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    isActive
                      ? 'bg-[#1B2230]/85 border-[#E5A93C]/55'
                      : 'bg-[#0B0E14]/85 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Left: Brand crest + Save metadata */}
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div
                        className="p-1 rounded-xl bg-[#141923] border shrink-0"
                        style={{ borderColor: `${slot.primaryColor}66` }}
                      >
                        <CompanyLogo
                          companyId={slot.managedCompanyId}
                          shortCode={slot.shortCode}
                          accentColor={slot.primaryColor}
                          name={slot.brandName}
                          size="md"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-2 mb-1">
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(slot.id);
                                if (e.key === 'Escape') {
                                  setEditingId(null);
                                  setEditingName('');
                                }
                              }}
                              autoFocus
                              maxLength={54}
                              className="flex-1 min-w-0 px-2.5 py-1 rounded-md bg-[#141923] border border-[#E5A93C] text-xs text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(slot.id)}
                              aria-label="Confirmar nombre"
                              title="Confirmar nombre"
                              className="p-1.5 rounded-md bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-display text-lg font-bold text-white truncate">
                              {slot.name}
                            </span>
                            {isActive && (
                              <span className="text-xs font-semibold text-[#E5A93C]">
                                · Partida Actual
                              </span>
                            )}
                            {slot.gameOverReason && (
                              <span className="text-xs font-semibold text-red-400">
                                · Finalizada
                              </span>
                            )}
                          </div>
                        )}

                        <div className="text-xs text-slate-300 truncate">
                          {slot.brandName} · {countryInfo?.flagLabel ?? slot.country} · Guardada {savedDateLabel}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-400 font-mono-tabular">
                          <span className="inline-flex items-center gap-1 text-white">
                            <Calendar className="w-3 h-3 text-[#E5A93C]" />
                            Sem. {slot.week}
                          </span>
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            ${slot.budget.toLocaleString('es-ES')}
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-200">
                            <Users className="w-3 h-3 text-sky-400" />
                            {slot.fans.toLocaleString('es-ES')} fans · {slot.rosterCount} luch.
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#E5A93C]">
                            <Trophy className="w-3 h-3" />
                            Prest. {slot.prestige}/100
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onLoadSlot(slot.id);
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {isActive && canSaveCurrent ? 'Recargar' : 'Cargar'}
                      </button>

                      {canSaveCurrent && onOverwriteSlot && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playSignContract();
                            onOverwriteSlot(slot.id);
                          }}
                          aria-label={`Sobrescribir ${slot.name}`}
                          title="Sobrescribir este espacio con tu partida actual"
                          className="p-2 rounded-lg bg-[#141923] border border-white/10 text-emerald-400 hover:border-emerald-400/50 transition-colors cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setEditingId(slot.id);
                          setEditingName(slot.name);
                        }}
                        aria-label={`Renombrar ${slot.name}`}
                        title="Renombrar partida"
                        className="p-2 rounded-lg bg-[#141923] border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onDuplicateSlot(slot.id);
                        }}
                        aria-label={`Duplicar ${slot.name}`}
                        title="Duplicar partida"
                        className="p-2 rounded-lg bg-[#141923] border border-white/10 text-slate-300 hover:text-sky-300 hover:border-sky-400/40 transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void toggleBackups(slot.id)}
                        data-testid={`save-backups-toggle-${slot.id}`}
                        aria-expanded={expandedBackupsId === slot.id}
                        className="min-h-[38px] px-2.5 rounded-lg bg-[#141923] border border-white/10 text-xs font-medium text-slate-300 hover:text-[#E5A93C] hover:border-[#E5A93C]/40 inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>{t('saves.backupsBtn', { count: (backupsBySlot[slot.id] ?? []).length })}</span>
                      </button>

                      {isConfirmDelete ? (
                        <div className="flex items-center gap-1 ml-1">
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onDeleteSlot(slot.id);
                              setDeleteConfirmId(null);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#b91c1c] text-white text-xs font-bold cursor-pointer"
                          >
                            {t('common.confirm')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="px-2 py-1.5 rounded-lg bg-[#141923] border border-white/10 text-slate-300 text-xs cursor-pointer"
                          >
                            {t('common.no')}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setDeleteConfirmId(slot.id);
                          }}
                          aria-label={`Eliminar ${slot.name}`}
                          title="Eliminar partida"
                          className="p-2 rounded-lg bg-[#141923] border border-white/10 text-slate-400 hover:text-red-400 hover:border-red-500/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {expandedBackupsId === slot.id && (
                    <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
                      <div className="text-xs font-semibold text-slate-300">
                        {t('saves.backupsTitle')}
                      </div>
                      {(backupsBySlot[slot.id] ?? []).length === 0 ? (
                        <div className="text-xs text-slate-400">{t('saves.backupsEmpty')}</div>
                      ) : (
                        <div className="space-y-1.5">
                          {(backupsBySlot[slot.id] ?? []).map((bk) => (
                            <div
                              key={bk.backupId}
                              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141923] border border-white/10 text-xs"
                            >
                              <div className="font-mono-tabular text-slate-200">
                                {t('common.week', { week: bk.week })} · {formatCurrency(bk.budget)} ·{' '}
                                {formatDate(bk.savedAt)}
                              </div>
                              {onRestoreBackup && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    onRestoreBackup(slot.id, bk.backupId);
                                  }}
                                  className="min-h-[36px] px-3 rounded-lg bg-[#E5A93C]/15 hover:bg-[#E5A93C]/25 border border-[#E5A93C]/45 text-[#F5C663] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  {t('saves.restoreBackup')}
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </Drawer>
  );
};
