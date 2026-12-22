# Arquitectura de Extensiones Futuras — RingSide GM

Este documento define los puntos de enganche limpios para futuras ampliaciones sin romper la estabilidad ni el formato de guardados de `RINGSIDE 1.3`.

> **Nota**: Draft, torneos y apariciones de estrellas invitadas **no** se documentan aquí como pendientes porque ya existen en `src/engine/careerEvents.ts` y `src/engine/tournaments.ts`.

---

## 1. Agentes y Representantes

- **Tipos sugeridos** (`src/types/game.ts`):
  - `WrestlerAgent`: `{ id, name, commissionPct, loyaltyBias, preferredRegions, styleFocus }`.
  - Campo opcional en `Wrestler`: `agentId?: string`.
- **Puntos de enganche**:
  - `src/engine/negotiations.ts` → `computeContractInterest(...)`: aplicar modificador de comisión y exigencias mínimas cuando `wrestler.agentId` esté presente.
  - `src/engine/incomingOffers.ts` → `generateWeeklyIncomingOffers(...)`: permitir que agentes ofrezcan talentos con contratos próximos a vencer (`contractWeeks <= 16`).
  - `src/engine/scoutingSystem.ts` → `evaluateProspectOffer(...)`: sumar `commissionPct` al costo salarial efectivo de prospectos representados.
- **Compatibilidad**: Al ser `agentId` opcional, los guardados antiguos se hidratan sin migración destructiva.

## 2. Contratos de Exclusividad y Cláusulas Avanzadas

- **Tipos existentes**: `WrestlerContract` (`src/types/game.ts`) ya almacena `clauses`, `winBonus`, `datesPerMonth`, `expiryWeek`.
- **Puntos de enganche**:
  - Añadir tipo opcional `exclusivity?: 'exclusivo' | 'abierto_indie' | 'solo_ppv'`.
  - `src/engine/rivalAI.ts` → `simulateRivalEcosystemWeek(...)`: excluir talentos `exclusivo` de apariciones cruzadas y permitir `abierto_indie` en alianzas (`allianceIds`).
  - `src/engine/simulator.ts` → cálculo de nómina semanal: aplicar descuento salarial a contratos `abierto_indie` y recargo por exclusividad.
  - `src/engine/careerHistory.ts` → `recordCompanyTransferStint(...)`: registrar salidas por cláusula de rescisión o expiración sin alterar `companyStints`.

## 3. Giras Internacionales y Territorios

- **Tipos sugeridos**:
  - `PromotionTour`: `{ id, region: CountryCode, startWeek, durationWeeks, ticketMultiplier, fatigueMultiplier, travelCost }`.
  - Campo opcional en `CareerState`: `activeTour?: PromotionTour`.
- **Puntos de enganche**:
  - `src/engine/simulator.ts` → `simulateWeekShow(...)`: ajustar ingresos de taquilla, fatiga/lesiones y ganancia de fans en la región visitada.
  - `src/engine/rivalAI.ts` → sección de alianzas (`allianceIds`): permitir co-promociones y fechas compartidas con descuento de viaje cuando la liga anfitriona sea aliada.
  - `src/engine/careerHistory.ts` → `buildSeasonEndSnapshot(...)`: añadir hitos de giras en `majorEvents`.

## 4. Cambios de Propietario y Reestructuraciones

- **Tipos sugeridos**:
  - `OwnershipChangeEvent`: `{ id, promotionId, week, previousPersonality, nextPersonality, budgetInjection, reason }`.
  - Campo opcional en `RivalPromotion`: `ownershipHistory?: OwnershipChangeEvent[]`.
- **Puntos de enganche**:
  - `src/engine/rivalAI.ts` → `BUSINESS_PERSONALITY_PROFILES` y `resolvePromotionBusinessPersonality(...)`: ya están desacoplados por datos; un cambio de propietario solo actualiza `businessPersonality`, `financialStrategy` y registra el evento en `decisionMemory` y `worldNews`.
  - `src/engine/livingUniverse.ts` → `rollEmergentStoryEvent(...)`: añadir evento `'ownership_change'` cuando una promoción acumule crisis prolongada (`budget < softFloor * 1.15`).
  - **Invariante de seguridad**: Ninguna compra o fusión debe reducir `roster.length` por debajo de `14` ni eliminar campeonatos activos sin reasignar titulares.

## 5. Premios Anuales Extendidos

- **Estado actual**: `UniverseSeasonRecord` (`src/types/game.ts`) ya archiva `wrestlerOfTheYear`, `matchOfTheYear`, `promotionOfTheYear`, `rivalryOfTheYear`, `championsSnapshot`, `topTagTeams`, `topRivalries`, `transfersCount`, `retirementsCount` y `promotionEvolution`.
- **Puntos de enganche**:
  - `src/engine/careerHistory.ts` → `buildSeasonEndSnapshot(...)`: añadir `tagTeamOfTheYear` a partir de `allTagTeams[0]` y desempates por `winRate`, `starRating` promedio y defensas titulares.
  - `src/components/universe/UniverseHistoryPanel.tsx`: añadir tarjeta para `Pareja del Año` y filtro histórico comparando campeones por temporada.
  - `src/utils/saveManager.ts` → `compactCareerForStorage(...)`: preservar `universeHistory` completo (resúmenes permanentes) y recortar únicamente listas secundarias internas.

---

## Umbrales del Salón de la Fama Documentados

Definidos en `HALL_OF_FAME_THRESHOLDS` (`src/engine/careerHistory.ts`):

- **Puntaje compuesto mínimo**: `99 / 100` (combina OVR pico, reinados, defensas, victorias, longevidad, calidad de combate, popularidad pico, estelares y rivalidades memorables).
- **Longevidad mínima**: `>= 290` combates y `>= 160` victorias.
- **Picos mínimos**: `peakOvr >= 93`, `peakPopularity >= 96` y `bestStarRating >= 4.82★`.
- **Legado titular**: `>= 8` reinados **o** (`>= 2` reinados con `>= 50` defensas).
- **Objetivo de selectividad**: **<= ~8%** de los luchadores retirados (sin atajos `OR` laxos).
