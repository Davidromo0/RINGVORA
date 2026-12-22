import { BrandFocus, RivalPromotion } from '../../types/game';

export const MOTTO_SUGGESTIONS: Record<BrandFocus, string[]> = {
  tecnica: [
    'Honor, técnica y respeto sobre la lona',
    'Donde cada llave cuenta una historia',
    'Excelencia deportiva sin concesiones',
  ],
  espectaculo: [
    'Más grande que la vida cada semana',
    'Luces, rivalidades y gloria estelar',
    'El espectáculo que enciende el estadio',
  ],
  caos: [
    'Sin excusas, sin límites y sin piedad',
    'Nacidos en la calle, probados en acero',
    'El caos gobierna el cuadrilátero',
  ],
};

export function getRankBadgeStyle(rank: number): string {
  if (rank === 1) return 'bg-[#E5A93C] text-[#0B0E14] border-[#FDE68A]';
  if (rank === 2) return 'bg-slate-200 text-[#0B0E14] border-white';
  if (rank === 3) return 'bg-amber-700 text-amber-50 border-amber-500';
  return 'bg-[#0B0E14] text-slate-300 border-white/15';
}

export interface OfficialCompanyStats {
  avgOvr: number;
  masc: number;
  fem: number;
  topStars: RivalPromotion['roster'];
}

export function computeOfficialCompanyStats(
  company: RivalPromotion | undefined
): OfficialCompanyStats | null {
  if (!company) return null;
  const roster = company.roster;
  const avgOvr =
    roster.length > 0
      ? Math.round(roster.reduce((sum, w) => sum + (w.ovr ?? 75), 0) / roster.length)
      : 75;
  const masc = roster.filter(
    (w) => w.gender === 'M' || w.division === 'Masculina' || w.division === 'Crucero'
  ).length;
  const fem = roster.filter((w) => w.gender === 'F' || w.division === 'Femenina').length;
  const topStars = [...roster].sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70)).slice(0, 4);
  return { avgOvr, masc, fem, topStars };
}
