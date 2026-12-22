# ROADMAP MAESTRO — Remix RingSide GM (Parte 1: Fases 1, 2, 3 + Pista R)

Última actualización: 2026-12-19

## Decisiones tomadas sin pausa
1. **Imágenes adjuntas en `.tempmediaStorage/`**: Las 4 imágenes son planchas de los 13 renders de cuerpo completo existentes, **no** una referencia visual de `ShowResultsModal`. Por ello la Fase 2.4 se implementa siguiendo la especificación textual cinemática y se documenta explícitamente como **"sin referencia visual"**.
2. **Identidad de los 13 renders existentes**: Tras generar `docs/visual/renders/audit_13_existing.png` e inspeccionar cara a cara retrato vs cuerpo completo, **13/13** presentan discrepancias evidentes (tono de piel, pelo, edad, color/diseño de máscara o atuendo). Todos se marcaron `mismatch` en `docs/render-factory/identity-decisions.json` y se preservaron (no borrados) en `src/assets/renders/_rejected/{full,thumb}/`.
3. **Determinismo y tests heredados**: `withSeededEngineRandom` soporta `{ preserveInjected: true }` para que la producción use siempre `campaignSeed` persistente (derivado por semana y subsistema) sin sobrescribir la semilla inyectada por tests unitarios existentes (`withSeed(...)`).
4. **Flujo de Nueva Partida**: Al pulsar "Nueva Partida" en el menú principal, se inicia en `'universo'` (paso 1) -> `'empresas'` -> `'perfil'` -> `'intro'` (o asistente/GM) -> partida.
5. **Clave de API para renders**: `scripts/render-factory/generate.mjs` es un script standalone para que el usuario ejecute con su propia variable de entorno (`GEMINI_API_KEY`). No se guarda ni pide ninguna clave dentro de la app ni del repositorio.

---

## FASE 1 — Fundaciones, Auditoría y Determinismo [COMPLETADA]
- [x] Copia de seguridad `backups/v1.1/` (sin imágenes pesadas).
- [x] Auditoría de identidad (`scripts/audit-identity.mjs`): 277 fichas en `docs/render-factory/identity/<id>.json`, plancha `docs/visual/renders/audit_13_existing.png`, `docs/render-factory/review.md`. Resultado: `approved=0, mismatch=13, pending=264, dupes=40, missing=0, genderDiff=0, maskDiff=0`.
- [x] 13 renders `mismatch` movidos a `src/assets/renders/_rejected/{full,thumb}/`.
- [x] `docs/render-factory/coverage.config.json` + `scripts/build-asset-manifest.mjs` solo indexa archivos reales aprobados/activos (`315 images, 0 active full-body renders, 13 rejected, 120 icons, 10.97 MB`).
- [x] `scripts/check-render-coverage.mjs` con `--release` + script `verify:release` (falla honestamente con 0.00% vs 100% requerido).
- [x] `src/data/renderLibrary.ts` como fuente única de verdad (`getWrestlerVisuals`, `isKnownManifestAsset`, `resolveVisualFallbackStep`). `WrestlerFigure.tsx` y `WrestlerAvatar.tsx` solo usan cuerpo completo si `identityStatus === 'approved'`.
- [x] `campaignSeed` persistente en `CareerState`, migrado en `hydrateCareerState` y aplicado en `simulateWeekShow`.
- [x] Cambios titulares atómicos (individuales y en parejas) con `partnerId`, `defeatedId`, `defeatedName`, `lostToId`, `lostToName` en `reignHistory`.
- [x] Fix de input de edad de GM en `GmAvatarCreator.tsx` y `WizardGmStep.tsx` (rango 22–74, error inline `role="alert"`, bloquea guardado/continuar cuando inválido).
- [x] Fixture `tests/fixtures/legacy_v11_save.json` y suite `src/engine/phase1Foundations.test.ts` (4 tests nuevos).
- [x] `MIN_TESTS` subido de `138` a `142`.
- [x] `scripts/update-docs-stats.mjs` ejecutado (`README.md` y `ROADMAP_VISUAL.md` actualizados con cifras reales).
- [x] Verificación: `npm run verify` **EXIT=0** (`142/142` tests, lint 0, zero-SVG OK, ui-rules OK, build OK — 115 precached entries, 3966.86 KiB).
- [x] Checkpoint creado en `backups/checkpoint_fase1/`.

---

## FASE 2 — Menú, Navegación Responsiva, Resultados Cinemáticos e Historial [COMPLETADA]
- [x] `src/utils/useLayoutClass.ts` (`phone-portrait`, `phone-landscape` con `height <= 500`, `tablet-portrait`, `desktop`).
- [x] `MainMenuHub.tsx` limpio con exactamente 3 acciones (`Continuar` si existe guardado, `Nueva Partida`, `Cargar Partida`), iconos discretos de Audio y Ajustes (≥44px).
- [x] `LoadCareerScreen.tsx` con acceso a `Archivo de carreras`, botón de duplicar ranura y todos los controles ≥44px.
- [x] `TitleScreen.tsx`: `onNewCareer` y atajo Enter -> `'universo'` (paso 1) + propagación de `onDuplicateSlot` a `LoadCareerScreen.tsx`.
- [x] `AppShell.tsx`: conectado `useLayoutClass()` (rail lateral de 56px en `phone-landscape`, header compacto `h-11` sin recorte a `844×390` — `maxBtnRight: 824 <= 844`, barra inferior safe-area en `phone-portrait`, barra/toggle en `tablet-portrait`, sidebar colapsable en `desktop`).
- [x] Fix de bucle infinito (`Maximum update depth exceeded`) en `TutorialOverlay.tsx` (ref para `onNavigateTab`) y guarda de no-op en `store.tsx` (`SET_TAB`). Verificado: **0 errores de consola** en Playwright.
- [x] `ShowResultsModal.tsx` + `src/engine/showPresentation.ts` (**sin referencia visual**): generador puro de narrativa no repetitiva y etiquetas con umbrales documentados (`Evento estelar`, `Combate titular`, `Clásico instantáneo`, `Rivalidad histórica`, `Sorpresa de la noche`, `Combate destacado`), tarjetas VS con ambos retratos/trofeo ganador, resumen de estrellas, botón `"Repetir"` en solo lectura sin re-simular ni mutar estado.
- [x] `getWrestlerChampionshipHistory` en `src/engine/careerHistory.ts` (selector puro derivado) conectado a `WrestlerProfileTabs.tsx` / `WrestlerProfileModal.tsx`.
- [x] Keys i18n en `es.ts` y `en.ts` con paridad total.
- [x] `src/engine/phase2Experience.test.ts` (6 tests nuevos) + `MIN_TESTS` subido de `142` a `148`.
- [x] Verificación: `npm run verify` **EXIT=0** (`148/148` tests, 0 tiny text tokens en 182 archivos, zero-SVG OK, build OK — 114 entries, 3983.36 KiB).
- [x] Playwright CLI: 7 viewports sin overflow ni `<svg>` (`360×800`, `390×844`, `844×390`, `768×1024`, `820×1180`, `1024×768`, `1440×900`), `844×390` con `headerH: 45`, `maxBtnRight: 824`, `clipped: false`, `totalErrors: 0`. Service Worker registrado (`hasSW: true, controllers: true`); recarga offline completa no verificada en dev server (limitación honesta: el dev server sirve módulos HMR/no empaquetados; probar sobre `vite preview` o build publicado).
- [x] Checkpoint creado en `backups/checkpoint_fase2/`.

---

## FASE 3 — Negociaciones Unificadas y Memoria de Mercado [COMPLETADA]
- [x] 3.1 Fórmula única `computeContractInterest()` (`0..100`, `components`, `motives[]`, `thresholds`) conectada a negociaciones, renovaciones, ofertas entrantes (`incomingOffers.ts`) y fichajes IA (`rivalAI.ts`).
- [x] 3.2 Renovaciones realistas (si cobra ≥90% del valor de mercado no pide >+30% sin motivo documentado en `renewalMotives[]`).
- [x] 3.3 Preferencias de duración (joven ambicioso 12m, veterano/leal 24m, estelar 18–24m) y reutilización de `ADVANCED_CLAUSES` (`Bono de Merchandising`, `Cláusula de Liberación`, `Opción del Club (+1 año)`) en `NegotiationDialogue.tsx` y `buildNegotiationProfile`.
- [x] 3.4 Respuestas de personalidad en 3 niveles (`thought`, `quote`, `decision`) con **8 variantes** por categoría × **8 categorías** = **192 claves** con paridad total en `es.ts` y `en.ts`, evitando repetición en las últimas 5 negociaciones (`recentVariantKeys`).
- [x] 3.5 Ofertas entrantes enriquecidas en `MarketIncomingOffersTab.tsx` (empresa interesada, motivo, rol, compensación, valoración de mercado, probabilidad de cierre, semana límite, interés real y contraoferta).
- [x] 3.6 Deseo de salida vinculado a `psychology` con recuperación automática (`wantsToLeave` y `refusesRenewal` se limpian al mejorar moral, confianza, booking y salario).
- [x] 3.7 Memoria persistente de mercado (`marketMemory`) en `CareerState` con expiración, cooldowns por par `(empresa, luchador)`, migración en `hydrateCareerState` y poda semanal en `simulateWeekShow`.
- [x] 3.8 Suite `src/engine/phase3Market.test.ts` (7 tests nuevos) + `MIN_TESTS` subido de `148` a `155`.
- [x] Verificación: `npm run verify` **EXIT=0** (`155/155` tests, lint 0, 0 tiny text tokens en 182 archivos, zero-SVG OK, build OK — 114 entries, 4045.07 KiB).
- [x] Checkpoint creado en `backups/checkpoint_fase3/` (sin imágenes pesadas).

---

## PISTA R — Fábrica de Renders (Parte 1) [COMPLETADA]
- [x] R.1 Fichas `docs/render-factory/identity/<id>.json` (277) y `docs/render-factory/queue.json` (277 en cola, 0 aprobados, 13 `mismatch` preservados en `_rejected/`).
- [x] R.2 Script standalone `scripts/render-factory/generate.mjs` (clave propia vía `GEMINI_API_KEY`, nunca almacenada en repo; retrato como referencia, reintentos con backoff, reanudación, chroma-key, validación ≥768×1152 ≤450 KB / thumb ≤90 KB) + guía en `docs/render-factory/BATCHES.md`.
- [x] R.3 Estado honesto: **0 / 277** renders aprobados (no se generó lote automático para no consumir cuota externa ni auto-aprobar sin revisión visual humana).
