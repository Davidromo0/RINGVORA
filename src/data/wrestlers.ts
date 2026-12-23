/**
 * Public roster exports sourced strictly from the closed 183-character canonical catalog.
 * Zero unrendered ghosts, zero duplicate portraits, zero runtime identity patchwork.
 */
import { CountryCode, RosterQualityStart, Wrestler } from '../types/game';
import {
  getCanonicalFreeAgents,
  getCanonicalRetiredLegends,
  getCanonicalStarterRoster,
} from './characterCatalog';
import {
  calculateWrestlerOvr,
  calculateWrestlerPotential,
  deriveCardPosition,
} from './wrestlerFactory';

export const STARTER_ROSTER: Wrestler[] = getCanonicalStarterRoster();

export const FREE_AGENT_POOL: Wrestler[] = getCanonicalFreeAgents();

export const INITIAL_RETIRED_LEGENDS: Wrestler[] = getCanonicalRetiredLegends();

export function buildStarterRosterForConfig(
  quality: RosterQualityStart,
  country: CountryCode
): Wrestler[] {
  const base = getCanonicalStarterRoster();

  if (quality === 'novato') {
    return base.map((item, idx) => {
      const newTier = idx < 3 ? 'Media Cartelera' : 'Promesa';
      const newSkill = Math.max(54, item.skill - 11);
      const newPop = Math.max(38, item.popularity - 16);
      const newMic = Math.max(50, item.mic - 10);
      const newSal = Math.max(1500, Math.round(item.salary * 0.42));
      const momentum = Math.max(42, item.momentum - 14);
      const ovr = calculateWrestlerOvr({
        skill: newSkill,
        mic: newMic,
        popularity: newPop,
        momentum,
      });
      const potential = calculateWrestlerPotential({
        age: item.age,
        tier: newTier,
        ovr,
        id: item.id,
      });
      return {
        ...item,
        tier: newTier,
        cardPosition: deriveCardPosition(newTier, newPop, newSkill),
        skill: newSkill,
        mic: newMic,
        charisma: Math.max(52, item.charisma - 12),
        popularity: newPop,
        momentum,
        ovr,
        potential,
        salary: newSal,
        contract: { ...item.contract, salary: newSal },
        nationality: idx < 4 ? country : item.nationality,
      };
    });
  }

  if (quality === 'estelar') {
    return base.map((item, idx) => {
      const newTier = idx < 5 ? 'Estelar' : 'Media Cartelera';
      const newSkill = Math.min(93, item.skill + 5);
      const newPop = Math.min(91, item.popularity + 8);
      const newMic = Math.min(94, item.mic + 4);
      const newSal = Math.round(item.salary * 1.06);
      const momentum = Math.min(90, item.momentum + 10);
      const ovr = calculateWrestlerOvr({
        skill: newSkill,
        mic: newMic,
        popularity: newPop,
        momentum,
      });
      const potential = calculateWrestlerPotential({
        age: item.age,
        tier: newTier,
        ovr,
        id: item.id,
      });
      return {
        ...item,
        tier: newTier,
        cardPosition: deriveCardPosition(newTier, newPop, newSkill),
        skill: newSkill,
        mic: newMic,
        charisma: Math.min(94, item.charisma + 5),
        popularity: newPop,
        momentum,
        ovr,
        potential,
        salary: newSal,
        contract: { ...item.contract, salary: newSal },
        nationality: idx < 4 ? country : item.nationality,
      };
    });
  }

  return base.map((item) => {
    const ovr = calculateWrestlerOvr(item);
    const balancedSal = Math.max(1800, Math.round(item.salary * 0.46));
    return {
      ...item,
      salary: balancedSal,
      contract: { ...item.contract, salary: balancedSal },
      ovr,
      potential: Math.max(
        ovr,
        calculateWrestlerPotential({
          age: item.age,
          tier: item.tier,
          ovr,
          id: item.id,
        })
      ),
    };
  });
}
