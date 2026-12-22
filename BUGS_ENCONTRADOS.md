# Bugs Encontrados (Remix RingSide GM)

Registro de fallos preexistentes detectados durante la auditoría y el rediseño UI/UX. No se alteran fórmulas de simulación ni economía.

## 1. Rutas de imágenes `.webp` inexistentes en la raíz de `/src/assets/images/`
- **Descripción**: Los archivos directamente bajo `src/assets/images/` (`arena_hero_banner_*.jpg`, `belt_*.jpg`, `gm_*.jpg`, `extra_*.jpg`, `legend_*.jpg`, `luchadora_phoenix_portrait_*.jpg`, etc.) existen en disco en formato `.jpg`, mientras que las subcarpetas `portraits/` y `roster_portraits/` usan `.webp`. Múltiples módulos (`src/data/portraits.ts`, `src/data/gms.ts`, `src/data/wrestlers.ts`, `src/data/wrestlerFactory.ts`, `src/engine/simulator.ts` y componentes) referenciaban `.webp` para los archivos de la raíz, causando imágenes rotas y fallo en los tests 25 y 33.
- **Impacto**: Retratos de GMs, leyendas, cinturones y banners no cargaban en tiempo de ejecución ni pasaban `gameLogic.test.ts`.
- **Estado**: Corregido alineando las rutas con los archivos reales `.jpg` en disco e invirtiendo la regla errónea en `upgradeLegacyAssetUrl`.

## 2. Inversión incorrecta en `upgradeLegacyAssetUrl` (`src/engine/simulator.ts`)
- **Descripción**: La función convertía indiscriminadamente cualquier ruta de la raíz `/src/assets/images/*.jpg` a `.webp`, rompiendo partidas guardadas válidas.
- **Estado**: Corregido mapeando extensiones heredadas únicamente hacia los archivos reales en disco.

## 3. Errores de tipo en `src/engine/gameLogic.test.ts` (Test 37)
- **Descripción**: El test de fuente única de verdad de moral usaba `category: 'backstage'` (no válido en `DynamicEvent['category']`), campos obsoletos `optionA`/`optionB` (en lugar de `options`) y `matchType: '1 vs 1'` (en lugar de `'Normal 1v1'`), rompiendo `npm run lint` (`tsc --noEmit`).
- **Estado**: Corregido en el archivo de tests sin tocar la lógica del simulador.

## 4. Agotamiento intermitente de sub-pool de retratos en `generateFreshFreeAgents` (Test 8)
- **Descripción**: En `src/engine/gameLogic.test.ts` (Test 8), `generateFreshFreeAgents(5, trimmedState)` depende de `Math.random()` para elegir género y nacionalidad. Ocasionalmente, cuando se generan múltiples agentes femeninas de una misma región con pocos retratos libres tras recortar `freeAgents`, el sub-pool regional femenino puede agotarse y devolver `portraitUrl: ''`, disparando un fallo intermitente de aserción aunque en la mayoría de ejecuciones pasa (`39/39`).
- **Estado**: Documentado (sin alterar fórmulas de generación ni datos de luchadores).

## 5. 12 retratos `acad_*` inexistentes en disco referenciados por `src/data/portraits.ts`
- **Descripción**: `PORTRAIT_LIBRARY` incluía `acad_m_00..07.webp` y `acad_f_00..03.webp` bajo `/src/assets/images/roster_portraits/`, pero ninguno de esos 12 archivos existe en disco. Quedan 268 retratos reales en disco frente a 267 luchadores iniciales del universo (1 retrato masculino libre, 0 femeninos).
- **Impacto**: Los prospectos de academia podían recibir URLs rotas en lugar de usar el avatar SVG determinista de respaldo (`WrestlerAvatar.tsx`).
- **Estado**: Corregido en Fase 0 eliminando las 12 entradas inexistentes de `src/data/portraits.ts` y verificándolo automáticamente con el test 06. Queda anotado como mejora opcional generar esos 12 retratos reales en WebP.

## 6. Desincronización post-traspaso/ruptura en `rivalAI.ts` y orden de `titlesHeld` en `simulator.ts`
- **Descripción**: Tras los traspasos (paso 7) y rupturas (paso 8) de `simulateRivalEcosystemWeek`, no se recalculaban `weeklyPayroll` ni `contenderIds` en las ligas rivales afectadas. Además, los regresos especiales de leyendas (`specialReturnWeeks`) no llevaban el flag explícito `activeLegend: true`.
- **Estado**: Corregido en Fase 0 (tests 38, 39 y 40 con simulación determinista de 104 semanas).

## 7. Texto duplicado en el banner de cambio titular (`ShowResultsModal`)
- **Descripción**: Durante la captura Playwright de `resultados-desktop.png` y `resultados-mobile.png`, el banner de cambio titular mostró `"Llama Carmesí conquista ¡NUEVO CAMPEÓN: Llama Carmesí conquista el Campeonato Nacional Semicompleto!"` (prefijo duplicado en la cadena mostrada).
- **Estado**: Corregido en Fase 3 mediante `formatTitleChangeHeadline` / `formatCombinedTitleChanges` en `src/engine/showPresentation.ts`, `ChampionCelebrationBanner.tsx` y `SimWeeksModal.tsx` (sin alterar la cadena del motor ni el simulador; cubierto por `src/engine/showPresentation.test.ts` y verificado en Playwright).
