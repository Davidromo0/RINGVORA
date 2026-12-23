# RingVora GM — Preparación Android e iOS con Capacitor (ROMVORA STUDIOS)

## Estado actual (honesto y verificado)

- **Estado:** `Proyectos android/ e ios/ generados + iconos/splash sincronizados` (listos para compilar en GitHub Actions; sin JDK/Android SDK/Xcode local).
- **Guía paso a paso gratis (sin Mac):** consulta [`APK_E_IPA_GRATIS.md`](./APK_E_IPA_GRATIS.md).
- **Dependencias instaladas:**
  - `@capacitor/core`: `^9.2.0`
  - `@capacitor/cli`: `^9.2.0`
  - `@capacitor/android`: `^9.2.0`
  - `@capacitor/ios`: `^9.2.0`
  - `@capacitor/app`: `^9.0.2`
  - `@capacitor/status-bar`: `^9.0.2`
- **Archivos de integración:**
  - `capacitor.config.ts` (`appId: com.ringsidegm.app`, `appName: RingVora GM`, `webDir: dist`, fondo/barra `#0B0E14`, `allowMixedContent: false`, `ios.contentInset: 'never'`, sin bloqueo de orientación).
  - `src/utils/nativeShell.ts` (barra de estado oscura `#0B0E14`, botón atrás físico de Android con prioridad **cerrar overlay/modal/drawer → volver a `hub` → salir en raíz**, no-op seguro en navegador web y Node/SSR).
  - `scripts/sync-native-icons.mjs` (genera iconos RingVora GM en 5 densidades Android, `AppIcon-512@2x.png` 1024×1024 opaco para iOS y splash screens `#0B0E14`).
  - `.github/workflows/build-android-apk.yml` y `.github/workflows/build-ios-ipa.yml` (compilación gratuita en la nube).
  - `src/app/AppShell.tsx` (conectado a `initNativeShell`).
  - `vite.config.ts` (manifiesto PWA sin `orientation: 'landscape'` forzado y exclusión de `dist/assets/aistudio`).
- **Scripts en `package.json`:**
  - `npm run cap:sync` → compila, sincroniza Android/iOS y actualiza iconos nativos
  - `npm run cap:sync:android` → solo Android
  - `npm run cap:sync:ios` → solo iOS
  - `npm run cap:icons` → regenera iconos y splash screens nativos
  - `npm run cap:open` → abre `android/` en Android Studio
  - `npm run cap:open:ios` → abre `ios/` en Xcode
  - `npm run cap:run` → ejecuta en Android

## Limitaciones del entorno de desarrollo

En este contenedor no se pudo generar la carpeta `android/` ni compilar APK/AAB por tres motivos verificados:

1. **Node.js:** versión actual `v22.24.0`; `@capacitor/cli@9.2.0` requiere `Node.js >= 24.0.0`.
2. **Java / JDK:** no instalado (`NO_JAVA`).
3. **Android SDK:** no configurado (`ANDROID_HOME` sin definir).

## Generar el APK automáticamente con GitHub Actions (sin instalar Android Studio)

El proyecto incluye el workflow `.github/workflows/build-android-apk.yml`, listo para compilar el `.apk` en la nube usando **Node.js 24**, **JDK 21** y **Android SDK (`compileSdk 37`, `minSdk 26`)**:

1. Sube este proyecto a un repositorio de GitHub.
2. Ve a la pestaña **Actions → Build Android APK → Run workflow**.
3. Elige `debug` (APK listo para instalar directamente en Android) o `release`.
4. Al terminar, descarga el archivo desde la sección **Artifacts** (`ringside-gm-debug-apk` o `ringside-gm-android-release`).
   - Para firma `release` / `.aab` de Google Play, añade estos *Repository Secrets*: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Si no existen, el workflow genera automáticamente el APK instalable `debug`.

## Pasos para generar APK Debug y AAB Release en tu equipo

### Requisitos previos
- **Node.js 24 LTS** (o superior).
- **Android Studio** reciente con Android SDK (`compileSdk 37`, `minSdk 26`) y **JDK 21** (incluido en Android Studio).
- Emulador Android o dispositivo físico con depuración USB activada.

### 1. Generar la plataforma Android y sincronizar la build web
```bash
npm install
npm run verify
npx cap add android
npm run cap:sync
```

### 2. Abrir en Android Studio
```bash
npm run cap:open
```

### 3. Compilar APK Debug
- Desde Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
- O por terminal dentro de `android/`:
```bash
./gradlew assembleDebug
```
El archivo generado queda en `android/app/build/outputs/apk/debug/app-debug.apk`.

### 4. Compilar AAB Release (Google Play)
1. Genera tu keystore **fuera del repositorio** (nunca lo subas ni guardes contraseñas en git):
   - En Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle (AAB)**.
2. Selecciona o crea tu `.jks`, firma la compilación `release` y guarda el keystore en un lugar seguro.
3. El paquete final queda en `android/app/build/outputs/bundle/release/app-release.aab`.

## Checklist de QA móvil antes de publicar
- [ ] Probar retrato (`360×800`, `390×844`, `430×932`) y paisaje (`844×390`, `915×412`).
- [ ] Probar botón Atrás de Android: cierra modal/drawer → vuelve a `Inicio` → minimiza/sale solo en `Inicio` o menú principal.
- [ ] Comprobar barra de estado `#0B0E14` e íconos legibles.
- [ ] Comprobar persistencia IndexedDB v2 al cerrar y reabrir la app en modo avión (100% offline).
- [ ] Confirmar ausencia de claves, keystores o secretos en el repositorio.
