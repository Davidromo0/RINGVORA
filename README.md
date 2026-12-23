# RingVora GM — Wrestling Promotion Simulator
**ROMVORA STUDIOS** · *Build your wrestling empire.*

Simulador estratégico de **General Manager de lucha libre profesional** pensado para jugar en escritorio y móvil, 100 % local y compatible con instalación offline como **PWA**.

- **Versión actual**: `1.0.0-beta.1`
- **Cambios recientes**: consulta [`CHANGELOG.md`](./CHANGELOG.md)
- **Lista de lanzamiento**: consulta [`RELEASE_CHECKLIST.md`](./RELEASE_CHECKLIST.md)

## Características principales

- **Marcador Broadcast TV**: barra superior fija con identidad de tu empresa, semana actual (con indicador de PPV cada 4 semanas), caja disponible, fans, prestigio y botón contextual siempre accesible (`Reservar` → `Emitir Show`).
- **Hub estilo Bandeja de Entrada**: decisión principal única, resumen semanal, bandeja filtrable por prioridad (`Alta`, `Media`, `Baja`), feudos destacados y objetivos de temporada con **Gala de Temporada**, **28 logros**, **Salón de la Fama** y tarjeta PNG `1200×630`.
- **Gestión de Plantilla y Mercado**: tarjetas compactas y tabla configurable (`Básico`, `Combate`, `Contrato`), lista de seguimiento (*shortlist*), comparador de 2 a 3 luchadores, perfil con 5 pestañas y negociación en formato diálogo.
- **Constructor Visual de Cartelera, Historias con Arco y Prensa PPV**: reordenación de segmentos, calidad esperada (★) en vivo, balance del techo de calidad (`★4.6–5.0` en PPV óptimo, auto-booking pasivo `≤ ★4.3`), 6 plantillas de **Historias con arco** (`Traición`, `Regreso`, `Redención`, `Invasión`, `Alianza rota`, `Duelo por el título`) con chips `Capítulo X/Y` y pago final con tope (`+0.30★`), **Conferencias de prensa PPV** de 3 opciones y emisión animada con **10 sonidos WebAudio**.
- **Bucle semanal rápido**: `Semana rápida`, `Simular N sem.` con paradas automáticas configurables y renovación de contratos por lotes.
- **Ecosistema Global, Prensa y Finanzas**: ranking mundial y nacional con movimiento semanal (`↑`/`↓`/`—`), redacción deportiva y resumen financiero ejecutivo (*Ingresos vs Gastos* y proyección de caja).
- **Accesibilidad y Respaldos**: tutorial interactivo de 5 pasos, pistas contextuales, tamaño de texto configurable, animaciones reducidas, respaldo `.json` (exportar/importar), registro local anónimo opcional (opt-in, sin red) y botón **Enviar comentarios** que copia un resumen al portapapeles.

## Privacidad y almacenamiento

Todas las partidas, historiales y preferencias se guardan **exclusivamente en tu navegador** mediante `IndexedDB` y `localStorage`. No existen cuentas ni envío de datos a servidores externos. El registro de eventos de embudo (`nueva_partida`, `primer_show`, `semana_5`, `semana_10`, `abandono`) es **100 % local, anónimo y desactivado por defecto** (opt-in desde **Ajustes**).

## Ejecución y verificación local

```bash
# Instalar dependencias
npm install

# Ejecutar entorno de desarrollo (puerto 3000)
npm run dev

# Verificación completa (TypeScript + reglas UI + cero-SVG + renders + 229 tests + build PWA)
npm run verify

# Comandos individuales
npm run lint                       # tsc --noEmit
node scripts/check-ui-rules.mjs    # 0 tokens < 12px y vistas <= 600 líneas
npm test                           # 229 tests unitarios y de simulación
npm run build                      # Compila dist/ + Service Worker PWA
npm run preview                    # Previsualiza el build de producción
```

- **APK (Android) e IPA (iOS) gratis y sin Mac:** consulta [`docs/APK_E_IPA_GRATIS.md`](./docs/APK_E_IPA_GRATIS.md) (workflows listos en `.github/workflows/build-android-apk.yml` y `.github/workflows/build-ios-ipa.yml`).
- **Detalles técnicos Android (Capacitor):** consulta [`docs/ANDROID_CAPACITOR.md`](./docs/ANDROID_CAPACITOR.md).

## Despliegue

### Publicación como PWA (Netlify, Vercel, Cloudflare Pages, GitHub Pages)
La aplicación está configurada en `vite.config.ts` con `base: './'`, `vite-plugin-pwa` (`registerType: 'autoUpdate'`), `manifest.webmanifest`, iconos `192/512/maskable` y precarga offline de fuentes y recursos.

1. Ejecuta `npm run verify` para generar la carpeta `dist/`.
2. Sube el contenido de `dist/` como sitio estático (requiere HTTPS en producción para activar la instalación PWA y el Service Worker).
3. No requiere variables de entorno ni backend.

### Empaquetado `.zip` para itch.io
Gracias a `base: './'`, el build funciona dentro de subrutas y del iframe de itch.io sin cambios adicionales.

```bash
# 1. Compilar versión de producción
npm run build

# 2. Comprimir el CONTENIDO de dist/ (index.html debe quedar en la raíz del zip)
cd dist && zip -r ../ringside-gm-1.0.0-beta.1.zip . && cd ..
```

En el panel de itch.io:
- **Kind of project**: `HTML`
- Sube `ringside-gm-1.0.0-beta.1.zip` y marca **"This file will be played in the browser"**.
- Recomendado: activar **Mobile friendly** y **Fullscreen button** (`1280×720` o responsivo).

## Estructura técnica

- `src/components/ui/`: Sistema de diseño compartido (`Card`, `Stat`, `Badge`, `Meter`, `Drawer`, `Tabs`, `ToastViewport`, `EmptyState`).
- `src/components/`: Vistas de pantalla, constructores de cartelera (`StoryArcAndPressPanel`), tablas, comparador, negociación, perfiles, Gala de Temporada, tutorial y ajustes.
- `src/engine/`: Motor determinista (`simulator.ts`, `showQualityBalance.ts`, `storyArcs.ts`, `metaGame.ts`, `weeklyOps.ts`, `ratingBreakdown.ts`, `showPresentation.ts`, `negotiations.ts`, `rivalAI.ts`, `gmSystem.ts`) y suites de tests (`*.test.ts`).
- `src/data/`: Ligas iniciales, cinturones, perfiles de GM, plantillas y generador de ecosistemas.
- `src/utils/`: Persistencia `IndexedDB`/`localStorage` (`saveManager.ts`), preferencias (`preferences.ts`), telemetría local opt-in (`telemetry.ts`), WebAudio (`audio.ts`), tarjetas PNG (`shareCard.ts`), PWA (`usePWAInstall.ts`) y rutas (`assets.ts`).

<!-- STATS:START -->
> **Estado real verificado:** 229/229 tests pasando · 11 promociones oficiales · 277 luchadores únicos en catálogo · 183/277 renders de cuerpo completo con identidad aprobada (13 rechazados en `_rejected/`).
<!-- STATS:END -->
