# ROADMAP — Ronda 2 (Remix RingSide GM)

Estado inicial medido sobre `v1.0.0-beta.1` antes de aplicar cambios de la Ronda 2.

## A.0 Línea base medida

- Comando: `npm run verify` → **exit 0**
- `npm run lint` (`tsc --noEmit`): **0 errores**
- `node scripts/check-ui-rules.mjs`: `OK: 0 forbidden tiny text tokens across 137 files, and all primary views <= 600 lines.`
- Tests (`node scripts/check-test-count.mjs`): **82/82 aprobados** (mínimo configurado: 45)
- Tamaño total de `dist/`: **17M**
- JS inicial (`dist/assets/index-Bjq-fR0F.js`): **208.37 kB** (`gzip: 49.56 kB`)
- Otros chunks relevantes: `engine-sim-Ls9TqoJr.js` (327.15 kB), `vendor-react-DFkH2O37.js` (403.99 kB), `TitleScreen-B3rYOlPd.js` (197.63 kB), `CarteleraView-DCCa9-nO.js` (123.67 kB), precache PWA `116 entries, 5540.38 KiB`
- Archivos `> 600` líneas en `src/`: **35 archivos** (mayores: `simulator.ts` 7514, `ecosystemGenerator.ts` 2684, `rivalAI.ts` 1767, `wrestlers.ts` 1682, `gms.ts` 1317, `game.ts` 1282, `negotiations.ts` 1274, `gameLogic.test.ts` 1259, `wrestlerFactory.ts` 1196, `AppShell.tsx` 1196)

### Brechas detectadas de Ronda 1 (corregidas o documentadas)
- No existía la carpeta `tests/` (`tests/fixtures/` ni `tests/e2e/`) → se crea en Fase A (A.3 y A.6).
- CLI `lighthouse` no está instalado en el contenedor (`NO_LIGHTHOUSE`), por lo que la auditoría Lighthouse móvil real queda pendiente de entorno externo.
- Instalación física en dispositivo PWA y subida del zip a itch.io son pasos manuales externos.

---

## Checklist por fases (Ronda 2)

### Fase A — Cimientos
- [x] A.0 Verificación de línea base y creación de `ROADMAP_R2.md` (ver métricas arriba)
- [x] A.1 i18n (`src/i18n/es.ts`, `en.ts`, `index.ts`, `t()`, locale persistido, formato número/fecha, ajuste `Reglas: Simple / Estándar / Experto`, `SettingsDrawer` y `TutorialOverlay` migrados + 3 tests de paridad/formato)
- [x] A.2 Simulación multi-semana en Web Worker (`src/workers/sim.worker.ts` 354.24 kB, `simWorkerClient.ts`, barra cancelable en `SimWeeksModal`, fallback síncrono; medido en Playwright: `356 ms` total, **bloqueo máx. hilo principal `22.6 ms`** `< 50 ms`)
- [x] A.3 Guardado robusto (extendido `src/utils/saveManager.ts`: IndexedDB v2 + 3 copias automáticas rotativas por ranura, restauración en `SavedGamesModal`, esquema v2 con migraciones encadenadas, validación estricta en importación, fixtures en `tests/fixtures/`, test semana 104 ≤ 3 MB y 5 partidas)
- [x] A.4 Paleta de comandos (`CommandPaletteModal.tsx`, `Ctrl/Cmd+K` y lupa en cabecera, búsqueda de luchadores/títulos/ligas/noticias/acciones, navegación por teclado `↑↓/Enter/Esc`)
- [x] A.5 Virtualización sin dependencias (`VirtualList.tsx` + `computeVirtualWindow` para listas > 60 elementos en `WrestlerTable`, `NoticiasView` y `CommandPaletteModal` + 3 tests)
- [x] A.6 Test E2E Playwright (`tests/e2e/core-flow.mjs`) aprobado en `1440×900` y `390×844` (0 errores, 0 warnings, `overflowX: false`, persistencia tras recarga)

**Estado tras Fase A**: `93/93` tests aprobados (↑ desde `82/82`), `0` errores TS, `0` tokens `< 12px` en 144 archivos, `dist/` `17M`, JS inicial `index-CT1_eETY.js` `238.06 kB` (`gzip: 58.84 kB`), `35` archivos `> 600` líneas.

### Fase B — Profundidad de gestión
- [x] B.1 Personalidad, moral y vestuario (`evaluateLockerRoom`, química/cohesión/egos/camarillas, acción `Convocar reunión` con coste `$18,000` y cooldown `4 sem.`)
- [x] B.2 Fatiga localizada y lesiones con recuperación (`neck`/`back`/`knees`/`shoulder` por estilo y estipulación, lesiones localizadas deterministas, planes `reposo`/`terapia`/`acelerado`)
- [x] B.3 Staff y dirección creativa (`creative_director`, `head_medic`, `head_trainer` Nv. 1–4, directiva creativa `equilibrada`/`lucha_pura`/`drama_tv`/`proteger_cuerpo`, modificadores con tope `[-0.20★, +0.18★]` en `ratingBreakdown`)

**Estado tras Fase B**: `99/99` tests aprobados (↑ desde `93/93`, incluye paridad bit-a-bit con `managementDepthEnabled: false`), `0` errores TS, `0` tokens `< 12px` en 146 archivos, `dist/` `17M`, JS inicial `index-*.js` `245.51 kB` (`gzip: 60.90 kB`), chunk lazy `ManagementDepthPanel` `15.68 kB` (`gzip: 3.44 kB`), `36` archivos `> 600` líneas. E2E `core-flow.mjs` + verificación visual desktop/móvil aprobados (`0` errores, `0` warnings, `overflowX: false`, oculto en `Reglas: Simple`).

### Fase C — Economía y contratos
- [x] C.1 Negociaciones y cláusulas avanzadas (`Cláusula de Liberación`, `Opción del Club (+1 año)`, `Bono de Merchandising`, `computeBuyoutFee`, `exerciseClubOption`, `attachAdvancedClause`, puntuación en `evaluateNegotiationOffer`)
- [x] C.2 Patrocinadores y acuerdos de TV (objetivos por ciclo con bono tope `≤ $10,000`/patrocinador, perfiles TV `conservador`/`estandar`/`ambicioso`, renovación anticipada en ventana `≤ 8 sem.`, paridad exacta con `economyDepthEnabled: false`)

**Estado tras Fase C**: `103/103` tests aprobados (↑ desde `99/99`), `0` errores TS, `0` tokens `< 12px` en 148 archivos, `dist/` `17M`, JS inicial `index-nuux5dgw.js` `251.36 kB` (`gzip: 62.54 kB`), chunk lazy `EconomyDepthDrawer` `10.19 kB` (`gzip: 2.63 kB`), `36` archivos `> 600` líneas. Verificación Playwright desktop/móvil aprobada (`0` errores, `0` warnings, `overflowX: false`, `clips: false`, oculto en `Reglas: Simple`).

### Fase D — Universo vivo
- [x] D.1 Rivalidades dinámicas e historias emergentes (`src/engine/livingUniverse.ts` con topes duros `+16` calor, `+2.500` fans, `+1` prestigio, `6` pendientes máx. / `12` almacenadas; 5 tipos: `invasion_threat`, `locker_feud`, `rising_prospect`, `legend_challenge`, `media_scoop`; `rollEmergentStoryEvent` no consume RNG con `livingUniverseEnabled: false`; `resolveEmergentStoryEvent` capitaliza/ignora con `worldNews` y `adjustGmLeagueRelation`; `computeUniversePulseSummary`; `LivingUniverseDrawer.tsx` con `t()` y `44 px`; oculto en `Reglas: Simple`; 4 tests con semilla en `livingUniverse.test.ts`)

**Estado tras Fase D**: `107/107` tests aprobados (↑ desde `103/103`), `0` errores TS, `0` tokens `< 12px` en `150` archivos, `dist/` `17M`, JS inicial `index-C-0egw_l.js` `257.38 kB` (`gzip: 64.21 kB`), chunk lazy `LivingUniverseDrawer-BUw-F0C0.js` `10.63 kB` (`gzip: 2.24 kB`), `36` archivos `> 600` líneas. Verificación Playwright en `1440×900` y `390×844` aprobada (`btnH: 44`, `emergentOk: true`, `pulseOk: true`, `clips: false`, `desktopOverflow: false`, `mobileOverflow: false`, `Errors: 0, Warnings: 0`).

### Fase E — Torneos y temporadas
- [x] E.1 Torneos eliminatorios y liga round-robin (`src/engine/tournaments.ts`: eliminatorias de `4`/`8` con avance automático y liga Round-Robin de `4` con tabla ordenada por puntos/victorias; máx. `2` activos / `8` guardados, premios con tope `+2` prestigio, `+$28k`, `+2.400` fans, `+6` momentum y `worldNews`; `TournamentsDrawer.tsx` con `t()` y `44 px`; oculto en `Reglas: Simple`; `CarteleraView.tsx` en `582` líneas `<= 600`; 3 tests con semilla en `tournaments.test.ts`)

**Estado tras Fase E**: `114/114` tests aprobados (↑ desde `111/111`), `0` errores TS, `0` tokens `< 12px` en `154` archivos, `dist/` `17M`, JS inicial `index-D-fO4b4w.js` `265.47 kB` (`gzip: 66.04 kB`), chunk lazy `TournamentsDrawer-8Vbi_PjD.js` `10.86 kB` (`gzip: 2.55 kB`), `36` archivos `> 600` líneas. Verificación Playwright en `1440×900` y `390×844` aprobada (`btnH: 44`, `hasStandings: true`, `completedCount: 1`, `clips: false`, `desktopOverflow: false`, `mobileOverflow: false`, `Errors: 0, Warnings: 0`).

### Fase F — Eventos y carrera
- [x] F.1 Draft y estrellas invitadas (`src/engine/careerEvents.ts` con clase de `6` prospectos cada `12` sem., `2` turnos/temporada, coste `$12k–$32k`, creación con `createCompleteWrestler` + `worldNews`; `3` estrellas invitadas con bono con tope `+0.14★` máx. y `+1.800` fans, coste `$18k–$42k`, `tickCareerEventsWeekly` con RNG local sin alterar `engineRandom` ni paridad; `CareerEventsDrawer.tsx` con `t()` y `44 px`; oculto en `Reglas: Simple`; 4 tests con semilla en `careerEvents.test.ts`)

**Estado tras Fase F**: `111/111` tests aprobados (↑ desde `107/107`), `0` errores TS, `0` tokens `< 12px` en `152` archivos, `dist/` `17M`, JS inicial `index-DLbRbXkt.js` `261.39 kB` (`gzip: 65.16 kB`), chunk lazy `CareerEventsDrawer-CjuUQoq7.js` `9.02 kB` (`gzip: 2.10 kB`), `36` archivos `> 600` líneas. Verificación Playwright en `1440×900` y `390×844` aprobada (`btnH: 44`, `draftOk: true`, `draftCards: 6`, `guestsOk: true`, `clips: false`, `desktopOverflow: false`, `mobileOverflow: false`, `Errors: 0, Warnings: 0`).

### Fase G — UX y accesibilidad
- [x] G.1 Pulido de flujo móvil y escritorio (enlace `skip-to-main`, `id="main-content"` en `<main>`, captura y restauración de foco en `Drawer`, navegación por flechas/`Home`/`End` en `Tabs`, `min-h-[44px]` en pestañas segmentadas, `Caja`/`Todos`/`Tarjetas`/`Tabla` `≥ 40 px` en `360 px`, accesos rápidos de Fase B y C en Paleta de Comandos ocultos en `Reglas: Simple`)

**Estado tras Fase G**: `103/103` tests aprobados, `0` errores TS, `0` tokens `< 12px` en 148 archivos, `dist/` `17M`, JS inicial `index-CLQt2WQT.js` `252.98 kB` (`gzip: 63.11 kB`). Verificación Playwright en `1440×900` y `360×844` aprobada (`skipLink: true`, `focusInsideDrawer: true`, `ArrowRight` en `Tabs`, foco restaurado a `header-depth-panel-btn`, `cajaHeight: 40`, `todosH: 40`, `cardsH: 40`, `overflowX: false`, `0` errores, `0` warnings).

### Fase H — Audio y presentación
- [x] H.1 Mejora de feedback y transiciones (`src/utils/audio.ts`: `playTabSwitch`, `playDraftPick`, `playTournamentWin`, `playErrorTone`, `triggerHaptic` + `getHapticPattern` seguros sin red/SSR; `src/index.css`: `rsViewEnter` / `.animate-view-enter` GPU-only desactivado con `html.reduce-motion` y `prefers-reduced-motion`; `AppShell.tsx`: transición keyed por `activeTab` y cue automático al cambiar de vista; `useCareerActions.ts`: cues dedicados en Draft y Torneos; 2 tests en `src/utils/audio.test.ts`)

**Estado tras Fase H**: `116/116` tests aprobados (↑ desde `114/114`), `0` errores TS, `0` tokens `< 12px` en `154` archivos, `dist/` `17M`, JS inicial `index-Cscl0rxv.js` `267.85 kB` (`gzip: 66.46 kB`), `36` archivos `> 600` líneas. Verificación Playwright aprobada (`hasViewEnter: true`, `normalAnim: "rsViewEnter"`, `reducedAnim: "none"`, `overflowX: false`, `Errors: 0, Warnings: 0`).

### Fase I — Migración i18n de shell y vistas principales
- [x] I.1 Migrar cromo principal (`AppShell.tsx`), navegación, barra superior, sidebar, aviso offline y cabeceras/KPIs principales de `FinanzasView`, `RivalesView` y `MercadoView` a `t()` con paridad estricta en `src/i18n/es.ts` y `src/i18n/en.ts` (448 líneas cada uno; +63 líneas por idioma). Sub-modales profundos, paneles secundarios, textos narrativos de los motores (`simulator.ts`, `livingUniverse.ts`, `careerEvents.ts`, `tournaments.ts`) y catálogos estáticos permanecen en español para no disparar el riesgo de regresiones ni el tamaño del bundle.

**Estado tras Fase I**: `116/116` tests aprobados (incluidos los 3 tests de `i18n`: paridad exacta `es`/`en`, interpolación y formato regional), `0` errores TS, `0` tokens `< 12px` en `154` archivos, `dist/` `18M`, JS inicial `index-BohRV-rm.js` `273.12 kB` (`gzip: 67.86 kB`), `36` archivos `> 600` líneas. Verificación Playwright en `1440×900` y `390×844` aprobada (`esNav`: `Inicio`/`Cartelera`/`Finanzas`; `enNav`: `Home`/`Show Card`/`Finances`; `enFinancesDesktop.hasTitle: true`, `enFinancesMobile.hasTitle: true`, `overflowX: false`, `Errors: 0, Warnings: 0`).

### Fase J — Rendimiento y cierre beta 2
- [x] J.1 Optimización de bundles y refactor de archivos grandes (`vite.config.ts`: chunks separados `i18n-dicts` `42.38 kB`, `save-manager` `15.15 kB`, `engine-depth` `115.27 kB`; `src/app/SecondaryDrawersHost.tsx` `231` líneas extraído de `AppShell.tsx` `1402 → 1249`; `src/app/handlers/titleAndTeamHandlers.ts` `344` líneas extraído de `bookingAndRosterHandlers.ts` `617 → 291`; `src/engine/factionsEvolution.ts` `223` líneas extraído de `factionsSystem.ts` `607 → 402`).

**Estado final Ronda 2 (Beta 2)**:
- `index-*.js`: **`216.51 kB`** (`gzip: 50.79 kB`) ↓ desde `273.12 kB` (`-56.61 kB` / `-20.7%`)
- `engine-sim-*.js`: **`255.97 kB`** (`gzip: 79.54 kB`) ↓ desde `370.51 kB` (`-114.54 kB` / `-30.9%`)
- `dist/`: **`17M`** ↓ desde `18M`; PWA precache `126 entries (6096.73 KiB)`
- Archivos `> 600` líneas: **`34`** ↓ desde `36` (`0` vistas primarias `> 600` líneas)
- Tests: **`116/116`** aprobados (↑ desde `82/82` en línea base), `0` errores TS, `0` tokens `< 12px` en `157` archivos
- E2E Playwright (`tests/e2e/core-flow.mjs`): **PASSED** en `1440×900` y `390×844` (`overflowX: false`, Worker `339 ms` / bloqueo máx. `31.2 ms`, `Errors: 0, Warnings: 0`)
