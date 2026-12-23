import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  Copy,
  Download,
  Globe,
  Info,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
  VolumeX,
  WifiOff,
} from './ui/icons';
import { useI18n } from '../i18n';
import { CareerState } from '../types/game';
import { soundEngine } from '../utils/audio';
import { DEFAULT_PREFS, type RulesComplexity, type UiPreferences } from '../utils/preferences';
import {
  clearAllLocalDataAsync,
  loadLatestSavedCareerAsync,
  parseImportedCareerJson,
  saveCareerToSlotAsync,
} from '../utils/saveManager';
import {
  APP_VERSION,
  buildFeedbackReport,
  clearLocalEvents,
  loadLocalEvents,
} from '../utils/telemetry';
import { useOnlineStatus, usePWAInstall } from '../utils/usePWAInstall';
import { Badge, Card, CardBody, Drawer } from './ui';

interface SettingsDrawerProps {
  open: boolean;
  prefs: UiPreferences;
  soundEnabled: boolean;
  career: CareerState | null;
  onClose: () => void;
  onChangePrefs: (updater: (prev: UiPreferences) => UiPreferences) => void;
  onToggleSoundEnabled: (next: boolean) => void;
  onReplayTutorial?: () => void;
  onImportedCareer: (career: CareerState, slotId: string) => void;
  onClearedAllData: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  prefs,
  soundEnabled,
  career,
  onClose,
  onChangePrefs,
  onToggleSoundEnabled,
  onReplayTutorial,
  onImportedCareer,
  onClearedAllData,
  onNotify,
}) => {
  const { t, setLocale } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [eventsCount, setEventsCount] = useState(() => loadLocalEvents().length);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  if (!open) return null;

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback for sandboxed iframes
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'true');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyFeedback = async () => {
    soundEngine.playClick();
    const report = buildFeedbackReport(career);
    const ok = await copyTextToClipboard(report);
    if (ok) {
      onNotify(t('settings.about.feedbackCopied'), 'success');
    } else {
      onNotify(t('settings.about.feedbackCopyError'), 'warning');
    }
  };

  const handleClearLocalEvents = () => {
    soundEngine.playClick();
    clearLocalEvents();
    setEventsCount(0);
    onNotify(t('settings.about.logCleared'), 'info');
  };

  const handleExportJson = async () => {
    setBusyAction(true);
    try {
      let targetCareer = career;
      if (!targetCareer) {
        const latest = await loadLatestSavedCareerAsync();
        targetCareer = latest?.career ?? null;
      }
      if (!targetCareer) {
        onNotify(t('settings.backup.msgNoCareer'), 'warning');
        return;
      }

      const payload = {
        app: 'RINGVORA GM',
        version: APP_VERSION,
        exportedAt: new Date().toISOString(),
        career: targetCareer,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = targetCareer.brand.shortCode.toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'gm';
      a.href = url;
      a.download = `ringvora-gm-${slug}-semana-${targetCareer.week}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify(
        t('settings.backup.msgExported', {
          brand: targetCareer.brand.name,
          week: targetCareer.week,
        }),
        'success'
      );
    } catch {
      onNotify(t('settings.backup.msgExportError'), 'warning');
    } finally {
      setBusyAction(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusyAction(true);
    try {
      const text = await file.text();
      const parsed = parseImportedCareerJson(text);
      if (!parsed.ok || !parsed.career) {
        onNotify(parsed.error ?? t('settings.backup.msgInvalidImport'), 'warning');
        return;
      }

      const saved = await saveCareerToSlotAsync(parsed.career, {
        slotId: null,
        slotName: `${parsed.career.brand.name} (Importada)`,
      });

      if (!saved.ok || !saved.slotId) {
        onNotify(saved.errorMessage ?? t('settings.backup.msgSaveImportError'), 'warning');
        return;
      }

      onImportedCareer(parsed.career, saved.slotId);
      onNotify(
        t('settings.backup.msgImported', {
          brand: parsed.career.brand.name,
          week: parsed.career.week,
        }),
        'success'
      );
      onClose();
    } catch {
      onNotify(t('settings.backup.msgReadError'), 'warning');
    } finally {
      setBusyAction(false);
    }
  };

  const handleWipeAllData = async () => {
    setBusyAction(true);
    try {
      await clearAllLocalDataAsync();
      clearLocalEvents();
      setEventsCount(0);
      setLocale(DEFAULT_PREFS.locale);
      onChangePrefs(() => ({ ...DEFAULT_PREFS }));
      setConfirmResetStep(false);
      onClearedAllData();
      onNotify(t('settings.backup.msgWiped'), 'info');
      onClose();
    } finally {
      setBusyAction(false);
    }
  };

  const rulesHintKey =
    prefs.rulesComplexity === 'simple'
      ? 'settings.rules.hint.simple'
      : prefs.rulesComplexity === 'expert'
      ? 'settings.rules.hint.expert'
      : 'settings.rules.hint.standard';

  return (
    <Drawer
      onClose={onClose}
      size="lg"
      title={t('settings.title')}
      subtitle={t('settings.subtitle')}
    >
      <div className="space-y-4">
        {/* Language & Rules Complexity */}
        <Card>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Globe className="w-5 h-5 text-[#E5A93C] shrink-0" />
                <div>
                  <div className="text-sm font-bold text-white">{t('settings.lang.title')}</div>
                  <div className="text-xs text-slate-400">{t('settings.lang.desc')}</div>
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-[#0B0E14] border border-white/10 p-1">
                {(['es', 'en'] as const).map((loc) => {
                  const active = prefs.locale === loc;
                  return (
                    <button
                      key={loc}
                      type="button"
                      data-testid={`settings-lang-${loc}`}
                      onClick={() => {
                        soundEngine.playClick();
                        setLocale(loc);
                        onChangePrefs((prev) => ({ ...prev, locale: loc }));
                      }}
                      className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#E5A93C] text-[#0B0E14]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {t(loc === 'es' ? 'settings.lang.es' : 'settings.lang.en')}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Sliders className="w-5 h-5 text-sky-400 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-white">{t('settings.rules.title')}</div>
                    <div className="text-xs text-slate-400">{t('settings.rules.desc')}</div>
                  </div>
                </div>
                <div className="inline-flex rounded-xl bg-[#0B0E14] border border-white/10 p-1">
                  {(['simple', 'standard', 'expert'] as RulesComplexity[]).map((mode) => {
                    const active = prefs.rulesComplexity === mode;
                    const labelKey =
                      mode === 'simple'
                        ? 'settings.rules.simple'
                        : mode === 'expert'
                        ? 'settings.rules.expert'
                        : 'settings.rules.standard';
                    return (
                      <button
                        key={mode}
                        type="button"
                        data-testid={`settings-rules-${mode}`}
                        onClick={() => {
                          soundEngine.playClick();
                          onChangePrefs((prev) => ({ ...prev, rulesComplexity: mode }));
                        }}
                        className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'bg-sky-400 text-[#0B0E14]'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {t(labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-xs text-slate-400">{t(rulesHintKey)}</p>
            </div>
          </CardBody>
        </Card>

        {/* Audio Section */}
        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {soundEnabled && prefs.soundVolume > 0 ? (
                  <Volume2 className="w-5 h-5 text-[#E5A93C]" />
                ) : (
                  <VolumeX className="w-5 h-5 text-slate-400" />
                )}
                <div>
                  <div className="text-sm font-bold text-white">{t('settings.audio.title')}</div>
                  <div className="text-xs text-slate-400">{t('settings.audio.desc')}</div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={soundEnabled}
                onClick={() => {
                  const next = !soundEnabled;
                  onToggleSoundEnabled(next);
                  if (next) soundEngine.playClick();
                }}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  soundEnabled
                    ? 'bg-[#E5A93C] text-[#0B0E14] border-[#E5A93C]'
                    : 'bg-[#0B0E14] text-slate-300 border-white/15'
                }`}
              >
                {soundEnabled ? t('settings.audio.on') : t('settings.audio.off')}
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="settings-volume-slider" className="text-slate-300 font-medium">
                  {t('settings.audio.volume')}
                </label>
                <span className="font-mono-tabular font-bold text-[#E5A93C]">
                  {prefs.soundVolume}%
                </span>
              </div>
              <input
                id="settings-volume-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={prefs.audioVolumes.master}
                onChange={(e) => {
                  const nextVol = Number(e.target.value);
                  soundEngine.setBusVolume('master', nextVol);
                  onChangePrefs((prev) => ({
                    ...prev,
                    soundVolume: nextVol,
                    audioVolumes: { ...prev.audioVolumes, master: nextVol },
                  }));
                }}
                className="w-full accent-[#E5A93C] cursor-pointer h-2"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                {([
                  ['music', 'settings.audio.bus.music'],
                  ['sfx', 'settings.audio.bus.sfx'],
                  ['crowd', 'settings.audio.bus.crowd'],
                  ['ui', 'settings.audio.bus.ui'],
                ] as const).map(([bus, labelKey]) => {
                  const val = prefs.audioVolumes[bus];
                  return (
                    <div key={bus} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor={`settings-bus-${bus}`} className="text-slate-400">
                          {t(labelKey)}
                        </label>
                        <span className="font-mono-tabular text-slate-200">{val}%</span>
                      </div>
                      <input
                        id={`settings-bus-${bus}`}
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={val}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          soundEngine.setBusVolume(bus, next);
                          onChangePrefs((prev) => ({
                            ...prev,
                            audioVolumes: { ...prev.audioVolumes, [bus]: next },
                          }));
                        }}
                        className="w-full accent-[#E5A93C] cursor-pointer h-1.5"
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="text-xs text-slate-400 mr-1">{t('settings.audio.testLabel')}</span>
                <button
                  type="button"
                  data-testid="settings-test-music"
                  onClick={() => soundEngine.playMusicPreview()}
                  className="min-h-[44px] px-3 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  {t('settings.audio.testMusic')}
                </button>
                <button
                  type="button"
                  data-testid="settings-test-bell"
                  onClick={() => soundEngine.playRingBell(true)}
                  className="min-h-[44px] px-3 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  {t('settings.audio.testBell')}
                </button>
                <button
                  type="button"
                  data-testid="settings-test-finisher"
                  onClick={() => soundEngine.playFinisherImpact(true)}
                  className="min-h-[44px] px-3 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  {t('settings.audio.testFinisher')}
                </button>
                <button
                  type="button"
                  data-testid="settings-test-crowd"
                  onClick={() => soundEngine.playCrowdPop('big')}
                  className="min-h-[44px] px-3 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  {t('settings.audio.testCrowd')}
                </button>
                <button
                  type="button"
                  data-testid="settings-test-ui"
                  onClick={() => soundEngine.playClick()}
                  className="min-h-[44px] px-3 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  {t('settings.audio.testUi')}
                </button>
                <button
                  type="button"
                  data-testid="settings-test-title"
                  onClick={() => soundEngine.playTitleChange()}
                  className="min-h-[44px] px-3 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-[#E5A93C]/40 text-xs font-semibold text-[#E5A93C] cursor-pointer"
                >
                  {t('settings.audio.testTitle')}
                </button>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Accessibility & Interface */}
        <Card>
          <CardBody className="space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-[#E5A93C] shrink-0" />
                <div>
                  <div className="text-sm font-bold text-white">{t('settings.visualQuality.title')}</div>
                  <div className="text-xs text-slate-400">{t('settings.visualQuality.desc')}</div>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#0B0E14] border border-white/10 p-1">
                {(['auto', 'high', 'medium', 'low', 'minimal'] as const).map((q) => {
                  const active = prefs.visualQuality === q;
                  return (
                    <button
                      key={q}
                      type="button"
                      data-testid={`settings-quality-${q}`}
                      onClick={() => {
                        soundEngine.playClick();
                        onChangePrefs((prev) => ({ ...prev, visualQuality: q }));
                      }}
                      className={`min-h-[40px] px-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#E5A93C] text-[#0B0E14]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {t(`settings.visualQuality.${q}`)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div className="flex items-center gap-2.5">
                <Type className="w-5 h-5 text-sky-400" />
                <div>
                  <div className="text-sm font-bold text-white">{t('settings.textSize.title')}</div>
                  <div className="text-xs text-slate-400">{t('settings.textSize.desc')}</div>
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-[#0B0E14] border border-white/10 p-1">
                {(['normal', 'large'] as const).map((mode) => {
                  const active = prefs.textSize === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangePrefs((prev) => ({ ...prev, textSize: mode }));
                      }}
                      className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#E5A93C] text-[#0B0E14]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {t(mode === 'normal' ? 'settings.textSize.normal' : 'settings.textSize.large')}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <div>
                  <div className="text-sm font-bold text-white">{t('settings.motion.title')}</div>
                  <div className="text-xs text-slate-400">{t('settings.motion.desc')}</div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.reduceMotion}
                onClick={() => {
                  soundEngine.playClick();
                  onChangePrefs((prev) => ({ ...prev, reduceMotion: !prev.reduceMotion }));
                }}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  prefs.reduceMotion
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                    : 'bg-[#0B0E14] text-slate-300 border-white/15'
                }`}
              >
                {prefs.reduceMotion ? t('settings.motion.reduced') : t('settings.motion.standard')}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
                <div>
                  <div className="text-sm font-bold text-white">{t('settings.flashes.title')}</div>
                  <div className="text-xs text-slate-400">{t('settings.flashes.desc')}</div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                data-testid="settings-reduce-flashes"
                aria-checked={prefs.reduceFlashes}
                onClick={() => {
                  soundEngine.playClick();
                  onChangePrefs((prev) => ({ ...prev, reduceFlashes: !prev.reduceFlashes }));
                }}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  prefs.reduceFlashes
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                    : 'bg-[#0B0E14] text-slate-300 border-white/15'
                }`}
              >
                {prefs.reduceFlashes ? t('settings.flashes.on') : t('settings.flashes.off')}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div className="flex items-center gap-2.5">
                <Lightbulb className="w-5 h-5 text-[#E5A93C]" />
                <div>
                  <div className="text-sm font-bold text-white">{t('settings.hints.title')}</div>
                  <div className="text-xs text-slate-400">{t('settings.hints.desc')}</div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.hintsEnabled}
                onClick={() => {
                  soundEngine.playClick();
                  onChangePrefs((prev) => ({ ...prev, hintsEnabled: !prev.hintsEnabled }));
                }}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  prefs.hintsEnabled
                    ? 'bg-[#E5A93C]/20 text-[#F5C663] border-[#E5A93C]/50'
                    : 'bg-[#0B0E14] text-slate-300 border-white/15'
                }`}
              >
                {prefs.hintsEnabled ? t('settings.hints.visible') : t('settings.hints.hidden')}
              </button>
            </div>

            {onReplayTutorial && (
              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-300">{t('settings.tutorial.prompt')}</div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                    onReplayTutorial();
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-[#E5A93C]/45 text-xs font-bold text-[#E5A93C] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Compass className="w-4 h-4" />
                  {t('settings.tutorial.replay')}
                </button>
              </div>
            )}
          </CardBody>
        </Card>

        {/* PWA & Offline */}
        <Card>
          <CardBody className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-[#E5A93C]" />
                <div>
                  <div className="text-sm font-bold text-white">{t('settings.pwa.title')}</div>
                  <div className="text-xs text-slate-400">{t('settings.pwa.desc')}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!isOnline && (
                  <Badge tone="amber" icon={<WifiOff className="w-3 h-3" />}>
                    {t('settings.pwa.offline')}
                  </Badge>
                )}
                {isInstalled ? (
                  <Badge tone="emerald">{t('settings.pwa.installed')}</Badge>
                ) : isInstallable ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      void install();
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    {t('settings.pwa.install')}
                  </button>
                ) : isIOS ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setShowIOSGuide((v) => !v);
                    }}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#0B0E14] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    {t('settings.pwa.installIos')}
                  </button>
                ) : (
                  <Badge tone="sky">{t('settings.pwa.ready')}</Badge>
                )}
              </div>
            </div>

            {showIOSGuide && (
              <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 text-xs text-slate-300 space-y-1">
                <div>{t('settings.pwa.iosStep1')}</div>
                <div>{t('settings.pwa.iosStep2')}</div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Export / Import / Reset Data */}
        <Card>
          <CardBody className="space-y-4">
            <div>
              <div className="text-sm font-bold text-white">{t('settings.backup.title')}</div>
              <div className="text-xs text-slate-400">{t('settings.backup.desc')}</div>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busyAction}
                onClick={() => {
                  soundEngine.playClick();
                  void handleExportJson();
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4 text-[#E5A93C]" />
                {t('settings.backup.export')}
              </button>

              <button
                type="button"
                disabled={busyAction}
                onClick={() => {
                  soundEngine.playClick();
                  fileInputRef.current?.click();
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 hover:border-sky-400/50 text-xs font-bold text-sky-300 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                {t('settings.backup.import')}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="sr-only"
                aria-label={t('settings.backup.fileLabel')}
              />
            </div>

            {/* 2-step Destructive Data Clear */}
            <div className="pt-3 border-t border-white/10">
              {!confirmResetStep ? (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => {
                    soundEngine.playClick();
                    setConfirmResetStep(true);
                  }}
                  className="min-h-[44px] w-full px-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/35 text-xs font-bold text-red-300 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  {t('settings.backup.wipe')}
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/50 space-y-3">
                  <div className="flex items-start gap-2.5 text-xs text-red-100">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <strong>{t('settings.backup.wipeConfirmTitle')}</strong>{' '}
                      {t('settings.backup.wipeConfirmBody')}
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setConfirmResetStep(false);
                      }}
                      className="min-h-[44px] px-3.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      {t('common.cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => {
                        soundEngine.playClick();
                        void handleWipeAllData();
                      }}
                      className="min-h-[44px] px-4 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {t('settings.backup.wipeConfirmBtn')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Credits, Version, Opt-in Local Log & Feedback */}
        <Card>
          <CardBody className="space-y-3 text-xs text-slate-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Info className="w-4 h-4 text-[#E5A93C]" />
                <span>RINGVORA GM</span>
              </div>
              <Badge tone="gold">{t('settings.about.version', { version: APP_VERSION })}</Badge>
            </div>

            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-white">
                    {t('settings.about.telemetryTitle')}
                  </div>
                  <div className="text-xs text-slate-400">
                    {t('settings.about.telemetryDesc', { count: eventsCount })}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  data-testid="settings-telemetry-toggle"
                  aria-checked={prefs.localAnalyticsOptIn}
                  onClick={() => {
                    soundEngine.playClick();
                    onChangePrefs((prev) => ({
                      ...prev,
                      localAnalyticsOptIn: !prev.localAnalyticsOptIn,
                    }));
                    setEventsCount(loadLocalEvents().length);
                  }}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors shrink-0 cursor-pointer ${
                    prefs.localAnalyticsOptIn
                      ? 'bg-[#E5A93C] text-[#0B0E14] border-[#E5A93C]'
                      : 'bg-[#141923] text-slate-300 border-white/15'
                  }`}
                >
                  {prefs.localAnalyticsOptIn ? t('common.active') : t('common.disabled')}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  data-testid="settings-send-feedback"
                  onClick={() => void handleCopyFeedback()}
                  className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C]/15 hover:bg-[#E5A93C]/25 border border-[#E5A93C]/45 text-xs font-bold text-[#F5C663] inline-flex items-center gap-2 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <Copy className="w-3.5 h-3.5" />
                  {t('settings.about.sendFeedback')}
                </button>
                {eventsCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClearLocalEvents}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-300 cursor-pointer"
                  >
                    {t('settings.about.clearLog')}
                  </button>
                )}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-semibold text-emerald-300">
                  {t('settings.about.privacyTitle')}
                </div>
                <p className="text-slate-400 leading-relaxed">
                  {t('settings.about.privacyBody', { stores: 'IndexedDB / localStorage' })}
                </p>
              </div>
            </div>

            <div className="text-xs text-slate-400 leading-relaxed">
              <strong>{t('settings.about.creditsLabel')}</strong> {t('settings.about.creditsBody')}
            </div>
          </CardBody>
        </Card>
      </div>
    </Drawer>
  );
};
