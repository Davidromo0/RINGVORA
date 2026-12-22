# Changelog — RingSide GM

Todos los cambios relevantes entre la línea base `v0.7` y la beta pública `1.0.0-beta.1`.

## [2.0.0-alpha.1] — 2026-12-20

### Añadido
- **8/8 premios anuales completos**: `UniverseSeasonRecord`, `buildSeasonEndSnapshot()` y `UniverseHistoryPanel` incluyen ahora **Luchadora del Año**, **Pareja del Año**, **Revelación del Año** (≤ 26 años) y **GM del Año**, manteniendo compatibilidad retroactiva con partidas guardadas previas.
- **8 retratos de estudio nuevos (`fa_x1`–`fa_x8`)**: generados y convertidos a WebP `256×256` en `src/assets/images/roster_portraits/`, eliminando por completo las rutas de retrato vacías (`0/277`).
- **Preparación Android con Capacitor (`Configurado`)**: añadidos `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/app`, `@capacitor/status-bar`, `capacitor.config.ts`, bridge seguro `src/utils/nativeShell.ts` (barra oscura `#0B0E14` y prioridad de botón atrás físico: **cerrar overlay → ir a `Inicio` → salir**), scripts `cap:sync`/`cap:open`/`cap:run` y guía `docs/ANDROID_CAPACITOR.md`. (No se genera `android/` ni APK en este entorno por Node `v22.24.0 < 24` y ausencia de JDK/Android SDK.)
- **Tests de evolución (`src/engine/v2Evolution.test.ts`)**: cobertura de los 8 premios anuales, existencia y carga de retratos `fa_x1`–`fa_x8`, manifiesto sin orientación forzada y resolución del botón Atrás de Android (`167/167` tests pasando).

### Cambiado
- **Experiencia móvil retrato/paisaje**: eliminada la restricción `orientation: 'landscape'` del manifiesto PWA (`vite.config.ts`) y retirado el aviso intrusivo de girar pantalla en `AppShell.tsx`.
- **Controles táctiles ≥ 44px**: botones de sonido y ajustes del menú principal (`MainMenuHub.tsx`) ampliados a `44×44px` en todos los tamaños de pantalla.

### Corregido
- **Cabecera en tablet retrato (`768×1024`)**: corregido el recorte derecho del botón principal (`Reservar`) manteniendo etiqueta compacta bajo `lg` y botón de oficina compacto.

## [1.0.0-beta.1] — 2026-12-18

### Añadido
- **Historias con arco (Fase 6)**: 6 plantillas narrativas (`Traición`, `Regreso`, `Redención`, `Invasión`, `Alianza rota`, `Duelo por el título`) de 4–6 capítulos en `src/engine/storyArcs.ts` y `StoryArcAndPressPanel.tsx`. Cada capítulo pide un combate o segmento concreto, ofrece 2 decisiones, se muestra como chip `Capítulo X/Y` en los espacios compatibles de Cartelera, se enlaza con rivalidades/facciones y limita el pago final a `+0.30★`.
- **Conferencias de prensa PPV (Fase 6)**: en semanas de PPV (`semana % 4 === 0`), 3 guiones variados con 3 tonos (`respetuoso`, `provocador`, `corporativo`) que afectan fans, relación con GM rivales y calor del feudo principal.
- **Registro local anónimo opt-in y comentarios (Fase 7)**: módulo `src/utils/telemetry.ts` (desactivado por defecto, cero red) para registrar eventos de embudo (`nueva_partida`, `primer_show`, `semana_5`, `semana_10`, `abandono`), contador/limpieza en `SettingsDrawer.tsx` y botón **Enviar comentarios** que copia al portapapeles versión, resumen del estado y últimos 20 eventos.
- **Meta-juego: temporadas, final y legado (Fase 4)**: 3 escenarios de inicio, 28 logros en 5 categorías, puntuación de Legado de 7 ejes, Salón de la Fama, Gala de Temporada (`LegacyGalaModal`) y exportador de tarjeta editorial PNG `1200×630` sin dependencias (`src/utils/shareCard.ts`).
- **Bucle semanal eficaz (Fase 2)**: `Semana rápida`, `Simular N sem.` (`SimWeeksModal`) con paradas automáticas configurables, renovación de contratos por lotes (`BatchRenewalsPanel`), desglose estructurado del rating (`ratingBreakdown.ts`) y triaje de prioridad en la Bandeja del Hub.
- **Documentación de lanzamiento (Fase 7)**: `CHANGELOG.md`, `README.md` ampliado con despliegue PWA y empaquetado `.zip` para itch.io, y `RELEASE_CHECKLIST.md`.

### Cambiado
- **Balance del techo de calidad (Fase 5)**: nuevo motor puro `src/engine/showQualityBalance.ts` con tope de rivalidad por segmento (`0.50★`), curva de rendimientos decrecientes desde `3.60★` y 4 bonificaciones de oficio con tope individual y combinado (`+0.68★` PPV / `+0.22★` TV). El auto-booking pasivo nunca supera `4.30★` en 104 semanas en ninguna de las 11 empresas, mientras que un PPV óptimo alcanza `4.93★`.
- **Momentos y sensación de juego (Fase 3)**: WebAudio ampliado de 4 a 10 sonidos sintetizados con botones de prueba en Ajustes, presentación animada de shows con pausa/reanudar/saltar y celebración de cambios titulares (`ChampionCelebrationBanner`) respetando `reduce-motion`.
- **UI limpia y modular (Fase 1)**: escala tipográfica mínima `12px` validada automáticamente (`scripts/check-ui-rules.mjs`) y las 6 vistas principales por debajo de 600 líneas.
- **Versión visible unificada**: `SettingsDrawer.tsx` y exportaciones `.json` muestran ahora `1.0.0-beta.1` (antes `2.0.0`).

### Corregido
- **Higiene de assets (Fase 0)**: 50 imágenes convertidas a WebP con `sharp` y migración automática de rutas heredadas `.jpg/.png → .webp` en `upgradeLegacyAssetUrl`; eliminadas 12 entradas rotas `acad_*`.
- **Bug #7 (cambios titulares en emisión)**: titulares formateados limpiamente mediante `src/engine/showPresentation.ts`.
- **Compatibilidad retroactiva v0.7**: `hydrateCareerState` migra y rellena valores por defecto para `lastCelebratedSeason`, `storyArcs`, `activePressConference` y `pressConferenceResolvedWeeks`.
- **Toasts y formato numérico**: `ToastViewport` reubicado en escritorio (`md:top-[76px]`) y agrupación numérica explícita `es-ES`.
