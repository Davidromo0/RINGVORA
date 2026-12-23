import { formatGroupedInt, formatTitleChangeHeadline } from '../engine/showPresentation';
import type { SeasonGalaReport } from '../engine/metaGame';
import type { CareerState } from '../types/game';

/**
 * Renders a 1200x630 editorial Legacy & Season card to an HTML5 canvas and
 * triggers a client-side PNG download with zero external dependencies.
 */
export function downloadLegacyShareCardPng(state: CareerState, report: SeasonGalaReport): boolean {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 1200, 630);
  bg.addColorStop(0, '#0B0E14');
  bg.addColorStop(0.55, '#141923');
  bg.addColorStop(1, '#1D1810');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle gold frame
  ctx.strokeStyle = 'rgba(229, 169, 60, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 1144, 574);

  // Top accent bar
  ctx.fillStyle = '#E5A93C';
  ctx.fillRect(60, 64, 110, 6);

  // Eyebrow
  ctx.fillStyle = '#E5A93C';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(
    `TARJETA DE LEGADO · TEMPORADA ${report.season} · SEMANA ${state.week}`,
    60,
    108
  );

  // Brand name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText(state.brand.name.slice(0, 28), 60, 174);

  // GM & Rank
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 24px system-ui, sans-serif';
  const gmName = state.gm?.name ?? 'General Manager';
  ctx.fillText(`GM: ${gmName} · Rango: ${report.legacy.rankLabel}`, 60, 214);

  // Legacy score badge right
  ctx.fillStyle = 'rgba(229, 169, 60, 0.14)';
  ctx.fillRect(880, 80, 250, 140);
  ctx.strokeStyle = '#E5A93C';
  ctx.lineWidth = 2;
  ctx.strokeRect(880, 80, 250, 140);
  ctx.fillStyle = '#E5A93C';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LEGADO TOTAL', 1005, 118);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText(`${formatGroupedInt(report.legacy.totalPoints)}`, 1005, 180);
  ctx.fillStyle = '#FCD34D';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('puntos', 1005, 206);
  ctx.textAlign = 'left';

  // Stat cards row
  const stats = [
    { label: 'PRESTIGIO', value: `${state.prestige}/100` },
    { label: 'FANS TOTALES', value: formatGroupedInt(state.fans) },
    { label: 'MEJOR SHOW', value: `${report.bestRatingEver.toFixed(2)}★` },
    { label: 'LOGROS', value: `${report.achievementsUnlocked}/${report.achievementsTotal}` },
  ];
  stats.forEach((item, idx) => {
    const x = 60 + idx * 272;
    const y = 266;
    ctx.fillStyle = 'rgba(11, 14, 20, 0.85)';
    ctx.fillRect(x, y, 252, 128);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, 252, 128);
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(item.label, x + 22, y + 40);
    ctx.fillStyle = idx === 2 ? '#E5A93C' : '#FFFFFF';
    ctx.font = '800 36px system-ui, sans-serif';
    ctx.fillText(item.value, x + 22, y + 96);
  });

  // Awards strip
  ctx.fillStyle = 'rgba(229, 169, 60, 0.08)';
  ctx.fillRect(60, 428, 1070, 118);
  ctx.strokeStyle = 'rgba(229, 169, 60, 0.35)';
  ctx.strokeRect(60, 428, 1070, 118);

  ctx.fillStyle = '#E5A93C';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('PREMIOS DE TEMPORADA', 86, 464);

  ctx.fillStyle = '#F1F5F9';
  ctx.font = '600 22px system-ui, sans-serif';
  const mvpText = `MVP: ${report.snapshot.wrestlerOfTheYear.name} (${report.snapshot.wrestlerOfTheYear.promotionName})`;
  ctx.fillText(mvpText.slice(0, 62), 86, 498);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 18px system-ui, sans-serif';
  const matchText = `Lucha del Año: ${formatTitleChangeHeadline(report.snapshot.matchOfTheYear.title)} (${report.snapshot.matchOfTheYear.rating.toFixed(2)}★)`;
  ctx.fillText(matchText.slice(0, 82), 86, 528);

  // Footer
  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText('RINGVORA GM — Crónica de Carrera', 60, 582);

  const link = document.createElement('a');
  const safeCode = (state.brand.shortCode || 'rsgm').toLowerCase().replace(/[^a-z0-9]/g, '');
  link.download = `legado-${safeCode}-s${state.week}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}
