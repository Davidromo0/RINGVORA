# ROADMAP VISUAL — Remix RingSide GM (v1.0.0-beta.1)

Estado actualizado tras completar las **4 Fases de la Ronda Visual** (incluyendo **Fase 4 — Motor de Audio WebAudio v2 Completo**).

---

## Estado Global

| Fase | Estado | Resumen |
| :--- | :--- | :--- |
| **Fase 1** | `[x] Completada` | Base de arquitectura visual, monitor adaptativo de calidad, buses de audio, **cero SVG** verificado en código/assets/dist/DOM, sistema de movimiento y pulido shell. |
| **Fase 2** | `[x] Infraestructura + 11/11 logos + piloto` | **11/11 logos oficiales IA WebP (100%)**, fábrica de renders (`docs/render-factory/`: `queue.json` con `277` luchadores únicos + `10` arquetipos, `STYLE_GUIDE.md`, `BATCHES.md`, `process-render.mjs`), `WrestlerFigure` integrado en `WrestlerProfileModal`, piloto IA cuerpo completo `cal_1` (`75.9 KB` / `14.9 KB` thumb). Producción masiva de los `276` restantes lista en cola (límite `generate_image`: 6/turno). |
| **Fase 3** | `[x] Completada` | Motor determinista `choreography.ts` (`visualRng`), escenario 2.5D `MatchArenaStage` en `ShowResultsModal` (entradas, careo, intercambios, remate, cuenta 1-2-3, confetti/sparks/smoke en `EffectsCanvas`, siempre saltable con botón/"Escape"), y **11/11 logos IA en la tabla Mundial**. |
| **Fase 4** | `[x] Completada` | Motor de audio **WebAudio v2** completo (`music`, `sfx`, `crowd`, `ui` → `master` → limitador `DynamicsCompressorNode`), música procedural por modo (`menu`/`office`/`show`/`ppv`), ambiente de público filtrado con LFO, nuevos SFX de ring/coreografía (`playEntranceWhoosh`, `playMatSlam`, `playFinisherImpact`, `playRefCount`, `playMusicPreview`), puente con `visualEvents`, y botones de prueba por bus en `SettingsDrawer`. |

---

## Línea Base vs Post-Fase 1

| Métrica | Línea Base (pre-Fase 1) | Post-Fase 1 | Presupuesto |
| :--- | :--- | :--- | :--- |
| Tests unitarios | `116 / 116` (`MIN_TESTS=45`) | `124 / 124` (`MIN_TESTS=124`) | Sin recortes, creciente |
| SVG en `public/` y assets | `2` archivos `.svg` (`favicon.svg`, `icon.svg`) | **`0`** archivos `.svg` | `0` |
| SVG en `src/` (`lucide-react` / inline) | `86` archivos con `lucide-react` (120 iconos) + `74` hits inline en `WrestlerAvatar`, `CompanyLogo`, `MainMenuHub` | **`0`** (`check-no-svg.mjs` OK) | `0` |
| `<svg>` en DOM (Playwright) | No medido | **`0`** en 18/18 capturas (8 vistas × desktop/mobile + Settings + 360px) | `0` |
| Entry JS (`index-*.js`) | `216.51 kB` (`50.79 kB gz`) | `170.28 kB` (`44.92 kB gz`) | `<= 600 kB` |
| Chunk iconos (`vendor-icons-*.js`) | `49.93 kB` (`17.20 kB gz`, SVG JS) | `215.62 kB` (`138.65 kB gz`, PNG masks inlined) | Incluido en presupuesto inicial |
| Entry + Iconos (sin vendors compartidos) | `266.44 kB` | `385.90 kB` | `<= 600 kB` |
| `dist/` total | `17 MB` | `18 MB` (`557` archivos) | `<= 600 MB` / `< 1.000` archivos |
| `src/assets/` | `300` `.webp` (`10.00 MB`) | `435` archivos (`11 MB`: 300 retratos busto, 120 iconos PNG, 11 logos WebP, 2 siluetas PNG, 1 grain PNG, 1 brand_mark PNG) | `<= 600 MB` |
| Precache PWA | `126` entradas (`6096.73 KiB`) | `114` entradas (`3922.31 KiB`) | Sin renders ni SVG |
| Caché runtime assets | Ninguna | `StaleWhileRevalidate` LRU (`ringside-runtime-assets-v1`, máx. `900` entradas) | `<= 900` entradas / `400 MB` |
| Overflow horizontal (`360px`, `390px`, `1440px`) | Sin verificación automática en `360px` | **`0`** fallos (verificado en Playwright) | `0` |
| Errores consola E2E | `0` | `0` errores, `0` avisos | `0` |

> **Nota sobre chunks JS de vendors en primera carga:** `vendor-react` (`398.62 kB`) y `vendor-motion` (`132.39 kB`) son chunks separados heredados. Si se suma `index` + `vendor-icons` + `vendor-react` + `vendor-motion` en crudo excede 600 kB sin gzip (~`278 kB` gzip total). Se recomienda mantener vigilancia y lazy-load adicional en Fase 2/3 si crece la app.

---

## Matriz de Niveles de Calidad Visual

Implementada en `src/visual/quality.ts` y expuesta en `Ajustes → Calidad visual`. El modo `Auto` observa FPS mediante `stepAdaptiveQuality` y baja de nivel automáticamente si el rendimiento cae de forma sostenida.

| Característica | Auto (adaptativo) | Alta (`high`) | Media (`medium`) | Baja (`low`) | Mínima (`minimal`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Partículas Canvas 2D (`EffectsCanvas`) | Dinámico (según tier activo) | Sí (completo) | Sí (reducidas) | No | No |
| Luz volumétrica / focos de arena (`.rs-arena-lights`) | Dinámico | Sí | Sí | No | No |
| Grano fílmico PNG raster (`.rs-grain-overlay`) | Dinámico | Sí | No | No | No |
| Inclinación 3D al hover (`TiltCard`, solo desktop) | Dinámico | Sí | No | No | No |
| Brillo metálico en cinturones (`.rs-belt-shimmer`) | Dinámico | Sí | Sí | No | No |
| Contadores animados (`AnimatedCounter`) | Dinámico | Sí | Sí | Sí | No (valor instantáneo) |
| Transición de cuerdas (`RopeTransition`) | Dinámico | Sí | Sí | Fundido corto | No |
| Shakes / flashes (limitados a ≤ 3 Hz) | Dinámico | Sí | Sí | No | No |
| Respeto a `prefers-reduced-motion` / "Reducir animaciones" | Siempre | Siempre | Siempre | Siempre | Siempre |
| Respeto a "Reducir destellos" | Siempre | Siempre | Siempre | Siempre | Siempre |

---

## Checklist Fase 1

### 1.A Base y Medición
- [x] Medición inicial (`npm run verify`, `dist/`, `src/assets/`, precache PWA).
- [x] Estructura modular: `src/visual/`, `src/audio/`, `src/components/figure/`, `src/components/ui/icons/`.
- [x] Monitor de calidad adaptable (`Auto`/`Alta`/`Media`/`Baja`/`Mínima`) y `src/visual/visual.test.ts` (8 tests).
- [x] Buses de volumen de audio (`master`, `music`, `sfx`, `crowd`, `ui`) en `src/audio/buses.ts` y `SettingsDrawer`.
- [x] Ajustes "Reducir animaciones" y "Reducir destellos" en `SettingsDrawer` + `es.ts` / `en.ts`.
- [x] Manifiesto generado `src/visual/assetManifest.ts` (`scripts/build-asset-manifest.mjs`).
- [x] Caché en runtime LRU / `StaleWhileRevalidate` (máx. 900 entradas) en `vite.config.ts` y `src/visual/assetCache.ts`.

### 1.B Cero SVG
- [x] 120 iconos de `lucide-static` (devDependency) rasterizados a PNG 96×96 (`mask-image` + `currentColor`) en `src/assets/icons/` y `src/components/ui/icons.tsx`.
- [x] 86 archivos migrados de `lucide-react` a `src/components/ui/icons`; `lucide-react` eliminado de `package.json`.
- [x] 6 logos oficiales generados por IA con chroma-key edge flood-fill (`us_apex`, `mx_consejo`, `jp_nippon`, `uk_britannia`, `ca_maple`, `mx_vertigo`).
- [x] 5 logos oficiales restantes rasterizados a WebP 512×512 transparente desde fuente vector de compilación (cola IA para Fase 2): `us_pacific`, `us_ironclad`, `us_lonestar`, `mx_furia`, `jp_osaka`.
- [x] Marcas personalizadas de jugadores rasterizadas en Canvas 2D con caché PNG data URL (`src/components/CompanyLogo.tsx`).
- [x] `WrestlerAvatar.tsx` convertido a cero SVG (usa retratos WebP existentes + `WrestlerFigurePlaceholder` PNG neutro como respaldo).
- [x] `MainMenuHub.tsx` convertido a `brand_mark.png`.
- [x] Eliminados `public/favicon.svg` y `public/icon.svg`; creado `public/favicon.png`; eliminado `svg` de PWA `globPatterns`.
- [x] `scripts/check-no-svg.mjs` enlazado en `npm run verify` y pasando sobre `src/`, `index.html`, `vite.config.ts`, `package.json`, `public/`, `src/assets/` y `dist/`.
- [x] Comprobación Playwright `document.querySelectorAll('svg').length === 0` en E2E y en 18/18 capturas de pantallas principales.

### 1.C Sistema de Movimiento y Pulido
- [x] Presets centralizados en `src/visual/motionPresets.ts` (`pop`, `slideUp`, `fade`, `stagger` tope 12, `tick`, `shake`, `pulse`, `flash`, `shimmer`).
- [x] Componentes implementados y conectados en `AppShell` y vistas core: `RopeTransition`, `EffectsCanvas`, `AnimatedCounter`, `TiltCard`, `Skeleton`/`ViewSkeleton`, `.rs-belt-shimmer`, `.rs-arena-lights`, `.rs-grain-overlay`.
- [x] Fix visual detectado en inspección Playwright: corregido solapamiento del logo de empresa sobre `S1` en cabecera móvil (`360px` y `390px`).
- [x] 18 capturas guardadas en `docs/visual/ui/` (8 pantallas × desktop 1440×900 y mobile 390×844 + `settings-desktop.png` + `hub-360.png`).

---

## Cola Pendiente / Notas para Fase 2

1. **Logos IA pendientes (5/11):** `us_pacific`, `us_ironclad`, `us_lonestar`, `mx_furia`, `jp_osaka` (se pospusieron porque el límite de la plataforma es 6 llamadas paralelas a `generate_image` por turno).
2. **Ilustraciones IA de estados vacíos:** pendientes de generar en la siguiente ventana de cuota de `generate_image`.
3. **Renders de cuerpo completo de luchadores (0% completado en Fase 1):** Fase 2 construirá la cola y producción completa en `docs/render-factory/`. Actualmente los luchadores muestran los 300 retratos busto WebP heredados y siluetas PNG neutras (`silhouette_m.png`, `silhouette_f.png`) donde antes había el respaldo SVG `UniqueAvatarArt`.
4. **Long tasks (> 50 ms) en Chromium headless (software):** durante cambios rápidos de pestaña con carga diferida inicial se midieron `28` tareas (`63–206 ms`) en desktop y `23` (`54–133 ms`) en mobile. La prueba de Web Worker sí quedó bajo 50 ms (`43.5 ms` bloqueo máx. en 466 ms). Evaluar precarga selectiva/memoización en Fase 3.
5. **Detalle menor en `RivalesView` desktop (1440px):** corregido en Fase 2/3.

---

## Resumen Post-Fase 4 (Cierre de Ronda Visual)

| Métrica | Post-Fase 1 | Post-Fase 4 (Final) | Presupuesto / Estado |
| :--- | :--- | :--- | :--- |
| Tests unitarios | `124 / 124` (`MIN_TESTS=124`) | **`138 / 138` (`MIN_TESTS=138`)** | `+14` tests nuevos (`src/audio/audio.test.ts` + coreografía) |
| Reglas UI (`check-ui-rules.mjs`) | OK | **`0`** tokens `< 12px` en `180` archivos | OK |
| Cero SVG (`check-no-svg.mjs`) | `0` | **`0`** en código, assets, `dist/` y DOM | OK |
| Logos oficiales IA | `6 / 11` | **`11 / 11` (100% WebP)** | Completo |
| Renders cuerpo completo IA | `0 / 277` | **`19 / 277` (`cal_1–3`, `aww_1–4`, `bcw_1–2`, `ca_maple_r_1–2`, `ff_1`, `isw_1–2`, `jp_nippon_r_1–2`, `jp_osaka_r_1–2`, `leg_1`, `1522.9 KB` total, máx. `98.4 KB` / `17.6 KB` thumb)** | `258` restantes en cola (`docs/render-factory/queue.json`, límite 6/turno `generate_image`) |
| Entry JS (`index-*.js`) | `170.28 kB` (`44.92 kB gz`) | `183.78 kB` (`48.36 kB gz`) | `<= 600 kB` |
| Chunk iconos (`vendor-icons-*.js`) | `215.62 kB` (`138.65 kB gz`) | `215.62 kB` (`138.65 kB gz`) | `<= 600 kB` junto con entry |
| `dist/` total | `18 MB` (`557` archivos) | **`19 MB` (`597` archivos)** | `<= 600 MB` / `< 1.000` archivos |
| Precache PWA | `114` entradas (`3922.31 KiB`) | `116` entradas (`3959.85 KiB`) | Sin renders ni SVG |
| E2E Playwright (`1440`/`390`/`360`) | PASSED | **PASSED (`0` SVG, `0` overflow, `0` errores/avisos)** | OK |
| Web Worker perf | `466 ms` (`43.5 ms` máx.) | `466 ms` (`65.1 ms` máx. en carga headless) | OK |

### Checklist Fase 4 — Motor de Audio WebAudio v2
- [x] Grafo real de buses WebAudio: `{ music, sfx, crowd, ui } → master → DynamicsCompressorNode → destination` (`src/utils/audio.ts`).
- [x] Cero archivos externos ni dependencias nuevas: síntesis procedural 100% offline/PWA (sin riesgo de copyright).
- [x] Módulos puros y testeados: `src/audio/routing.ts`, `src/audio/musicEngine.ts`, `src/audio/audio.test.ts` (`7` tests nuevos).
- [x] Música procedural dinámica por modo (`menu`, `office`, `show`, `ppv`, `off`) conectada en `src/app/AppShell.tsx`.
- [x] Cama continua de ambiente de público (ruido rosa filtrado + LFO) reactiva a ovaciones (`swellCrowd`).
- [x] Nuevos SFX de ring/coreografía (`playEntranceWhoosh`, `playMatSlam`, `playFinisherImpact`, `playRefCount`, `playMusicPreview`) enlazados vía `bindVisualEvents()` con cooldown anti-spam.
- [x] Sliders en vivo sincronizados con `soundEngine.setBusVolume` / `setBusVolumes` (`src/app/store.tsx` y `SettingsDrawer.tsx`).
- [x] 6 botones de prueba en `SettingsDrawer.tsx` (`Música`, `Campana`, `Remate`, `Ovación`, `Clic UI`, `Nuevo campeón`) localizados en `es.ts` y `en.ts`.
- [x] Capturas verificadas en Playwright (`docs/visual/ui/p4-settings-audio-desktop.png` y `p4-settings-audio-mobile.png`, `0` SVG, `0` overflow, `0` errores).

<!-- STATS:START -->
> **Estado real verificado:** 229/229 tests pasando · 11 promociones oficiales · 277 luchadores únicos en catálogo · 180/277 renders de cuerpo completo con identidad aprobada (13 rechazados en `_rejected/`).
<!-- STATS:END -->
