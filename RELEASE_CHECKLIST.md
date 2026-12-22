# RELEASE CHECKLIST — RingSide GM `1.0.0-beta.1`

Fecha de verificación: `2026-12-18`

| # | Punto | Estado | Evidencia real |
|---|-------|--------|----------------|
| 1 | Versión `1.0.0-beta.1` unificada | [x] | `package.json` (`"version": "1.0.0-beta.1"`), `src/utils/telemetry.ts` (`APP_VERSION`), `SettingsDrawer.tsx` (`Versión 1.0.0-beta.1`, export JSON), `CHANGELOG.md`. |
| 2 | `CHANGELOG.md` creado | [x] | `/CHANGELOG.md` documenta cambios desde `v0.7` hasta `1.0.0-beta.1` (Fases 0–7). |
| 3 | `README.md` con ejecución, PWA e itch.io | [x] | `/README.md` incluye comandos `dev`/`verify`/`build`, despliegue PWA y empaquetado `.zip` compatible con `base: './'`. |
| 4 | TypeScript sin errores (`npm run lint`) | [x] | `tsc --noEmit` — código de salida `0`. |
| 5 | Reglas UI (`>= 12px` y vistas `<= 600` líneas) | [x] | `node scripts/check-ui-rules.mjs` — `OK: 0 forbidden tiny text tokens across 137 files, and all primary views <= 600 lines.` |
| 6 | Suite de tests y balance con semilla | [x] | `node scripts/check-test-count.mjs` — `OK: 82/82 tests passed (minimum required: 45).` |
| 7 | JS inicial `< 500 kB` | [x] | `dist/assets/index-Bjq-fR0F.js` = **`208.37 kB`** (`gzip: 49.56 kB`). |
| 8 | PWA y modo offline (`vite-plugin-pwa`) | [x] | `dist/sw.js` y `dist/workbox-7e5eb42b.js` generados (`precache 116 entries, 5540.38 KiB`). |
| 9 | Consola sin errores ni advertencias | [x] | Verificado en Playwright (`1440×900` y `390×844`): `Total messages: 3 (Errors: 0, Warnings: 0)`. |
| 10 | 0 imágenes rotas | [x] | Verificado en DOM Playwright sobre Cartelera: `totalImages: 4, brokenImagesCount: 0`. |
| 11 | Sin desbordamiento horizontal móvil (`390×844`) | [x] | `innerWidth: 390, scrollWidth: 390, overflowX: false`. |
| 12 | Registro local anónimo opt-in (sin red) | [x] | Toggle desactivado por defecto (`aria-checked="false"`), 5 eventos de embudo (`nueva_partida`, `primer_show`, `semana_5`, `semana_10`, `abandono`), tests en `src/engine/telemetry.test.ts`. |
| 13 | Botón `"Enviar comentarios"` (portapapeles) | [x] | Copia versión + resumen del estado + últimos 20 eventos con fallback `<textarea>` para iframes (`SettingsDrawer.tsx`). |
| 14 | Balance del techo de calidad (Fase 5) | [x] | Auto-booking pasivo `≤ 4.30★` en 104 semanas en las 11 empresas; PPV óptimo `4.93★`; 0 quiebras antes de S40; caja `2.32×–8.67×`. |
| 15 | Historias con arco y prensa PPV (Fase 6) | [x] | 6 plantillas de 4–6 capítulos, chip `Capítulo X/Y`, tope `+0.30★`, 3 guiones de rueda de prensa PPV, tests en `src/engine/storyArcs.test.ts` y UI verificada en Cartelera. |
| 16 | Informe Lighthouse móvil (meta `≥ 85`) | [ ] | **No ejecutado**: `lighthouse` CLI no está instalado en este contenedor (`NO_LIGHTHOUSE`). Ejecutar manualmente desde Chrome DevTools o `npx lighthouse` sobre `npm run preview` antes de publicar. |
| 17 | Prueba manual de instalación PWA en iOS/Android | [ ] | Pendiente en dispositivo físico con HTTPS tras el despliegue. |
| 18 | Prueba manual del paquete `.zip` en itch.io | [ ] | Pendiente de subir `ringside-gm-1.0.0-beta.1.zip` al panel de itch.io. |
| 19 | Identidad y retratos `fa_x1`–`fa_x8` (2.0) | [x] | `node scripts/audit-identity.mjs` — `277` identidades auditadas, **0 rutas de retrato vacías**, `0` inexistentes, `69/277` renders cuerpo completo aprobados (sin auto-aprobación), `8/8` retratos `fa_x*.webp` verificados en navegador (`256×256`). |
| 20 | 8/8 premios anuales y simulación 20 temporadas (2.0) | [x] | `167/167` tests pasando (`src/engine/v2Evolution.test.ts`); `npm run sim:long` (3 semillas × 20 temporadas / 960 semanas): `ALL ACCEPTANCE THRESHOLDS PASSED` (partidas `1.09–1.14 MB`). |
| 21 | Móvil retrato/paisaje y tablet `768×1024` (2.0) | [x] | Sin `orientation: 'landscape'` en `vite.config.ts`, sin banner de girar pantalla, botones de esquina `44×44px`, sin recorte en cabecera tablet (`ctaRight: 748 <= 768`), sin desbordamiento en `360×800`, `390×844`, `430×932`, `768×1024`, `1440×900`, `0` errores consola. |
| 22 | Capacitor Android (2.0) | [x] | **Listo para compilar en CI/local**: `capacitor.config.ts`, `src/utils/nativeShell.ts`, scripts `cap:sync`/`cap:open`/`cap:run`, `docs/ANDROID_CAPACITOR.md` y workflow `.github/workflows/build-android-apk.yml` (Node 24, JDK 21, `compileSdk 37`, `minSdk 26`). El `.apk` binario no se genera en este contenedor por `Node v22.24.0 < 24`, sin JDK y sin Android SDK. |
| 23 | Branding de eventos, Cumbre Eterna y suite completa | [x] | 6 logos emblema generados en `dist/src/assets/images/event_*.jpg`, animaciones y overlay `Ver intro`, `src/data/*.test.ts` añadido a `npm test`, bug de fichaje de agentes libres retirados corregido (`rivalAI.ts`), balance de semana 48 (`Cumbre Eterna`) alineado: `205/205` tests pasando. |
| 24 | Empaquetado gratis APK (Android) e IPA (iOS) sin Mac | [x] | `@capacitor/android` y `@capacitor/ios` `^9.2.0` configurados; carpetas `android/` e `ios/` generadas con `scripts/sync-native-icons.mjs` (5 densidades Android + `AppIcon-512@2x.png` 1024×1024 opaco iOS + splash `#0B0E14`); `Info.plist` y `LaunchScreen.storyboard` ajustados; workflows `.github/workflows/build-android-apk.yml` y `.github/workflows/build-ios-ipa.yml` (IPA sin firma para Sideloadly/AltStore/TrollStore); `dist/assets/aistudio` excluido del build (`40.61 MB → 35.22 MB`); guía en [`docs/APK_E_IPA_GRATIS.md`](./docs/APK_E_IPA_GRATIS.md). |

